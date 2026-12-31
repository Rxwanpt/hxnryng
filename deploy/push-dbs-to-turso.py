#!/usr/bin/env python3
"""
Auto Đông Nam — Công cụ đẩy toàn bộ dữ liệu SQLite cục bộ lên Turso Cloud (HTTP /v2/pipeline)
Không cần cài Turso CLI hay thư viện ngoài — chỉ dùng Python chuẩn có sẵn trên macOS!

Cách dùng nhanh:
  1) Chế độ hỏi đáp từng bước (khuyên dùng):
     python3 deploy/push-dbs-to-turso.py

  2) Đẩy 1 phân hệ cụ thể:
     python3 deploy/push-dbs-to-turso.py --app crm --url "libsql://..." --token "..."

  3) Kiểm tra trước (không gửi lên mạng):
     python3 deploy/push-dbs-to-turso.py --dry-run
"""

from __future__ import annotations

import argparse
import base64
import http.client
import json
import os
import sqlite3
import ssl
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple


def build_ssl_context() -> ssl.SSLContext:
    try:
        import certifi  # type: ignore
        return ssl.create_default_context(cafile=certifi.where())
    except Exception:
        pass
    for cafile in (
        os.environ.get("SSL_CERT_FILE", "").strip(),
        "/etc/ssl/cert.pem",
        "/etc/ssl/certs/ca-certificates.crt",
        "/usr/local/etc/openssl/cert.pem",
    ):
        if cafile and os.path.isfile(cafile):
            return ssl.create_default_context(cafile=cafile)
    return ssl.create_default_context()


SSL_CONTEXT = build_ssl_context()

ROOT_DIR = Path(__file__).resolve().parent.parent

APPS: Dict[str, Dict[str, Any]] = {
    "crm": {
        "label": "CRM & Hotline (5.901 khách hàng)",
        "db": ROOT_DIR / "hotline-crm/prisma/dev.db",
    },
    "xuong": {
        "label": "Xưởng Dịch vụ & Tay nghề",
        "db": ROOT_DIR / "xuong-dich-vu/data/xuong_dich_vu.db",
    },
    "nhansu": {
        "label": "Nhân sự, KPI & Tuyển dụng",
        "db": ROOT_DIR / "nhan-su-kpi/data/hr_kpi.db",
    },
    "kho": {
        "label": "Quản lý Kho — Nhập · Xuất · Tồn",
        "db": ROOT_DIR / "quan-ly-kho/data/kho.db",
    },
}


def to_http_pipeline_url(turso_url: str) -> str:
    u = turso_url.strip().rstrip("/")
    if u.startswith("libsql://"):
        u = "https://" + u[len("libsql://"):]
    elif not u.startswith(("http://", "https://")):
        u = "https://" + u
    return u + "/v2/pipeline"


def encode_arg(val: Any) -> Dict[str, Any]:
    if val is None:
        return {"type": "null"}
    if isinstance(val, bool):
        return {"type": "integer", "value": "1" if val else "0"}
    if isinstance(val, int):
        return {"type": "integer", "value": str(val)}
    if isinstance(val, float):
        return {"type": "float", "value": val}
    if isinstance(val, (bytes, bytearray)):
        return {"type": "blob", "base64": base64.b64encode(bytes(val)).decode("ascii")}
    return {"type": "text", "value": str(val)}


class TursoClient:
    """Keep-alive HTTPS client for Turso /v2/pipeline."""

    def __init__(self, http_url: str, token: str):
        parsed = urllib.parse.urlparse(http_url)
        self.host = parsed.hostname or ""
        self.port = parsed.port or (443 if parsed.scheme == "https" else 80)
        self.path = parsed.path or "/v2/pipeline"
        self.scheme = parsed.scheme
        self.token = token.strip()
        self._conn: Optional[http.client.HTTPConnection] = None

    def _connect(self) -> http.client.HTTPConnection:
        if self._conn is None:
            if self.scheme == "https":
                self._conn = http.client.HTTPSConnection(
                    self.host, self.port, timeout=90, context=SSL_CONTEXT
                )
            else:
                self._conn = http.client.HTTPConnection(self.host, self.port, timeout=90)
        return self._conn

    def close(self) -> None:
        if self._conn is not None:
            try:
                self._conn.close()
            except Exception:
                pass
            self._conn = None

    def exec_pipeline(self, statements: List[Tuple[str, List[Any]]]) -> None:
        requests_payload = []
        for sql, args in statements:
            stmt: Dict[str, Any] = {"sql": sql}
            if args:
                stmt["args"] = [encode_arg(a) for a in args]
            requests_payload.append({"type": "execute", "stmt": stmt})
        requests_payload.append({"type": "close"})

        data = json.dumps({"requests": requests_payload}).encode("utf-8")
        headers = {
            "Authorization": f"Bearer {self.token}",
            "Content-Type": "application/json",
            "Connection": "keep-alive",
        }

        last_err: Optional[Exception] = None
        for attempt in range(3):
            try:
                conn = self._connect()
                conn.request("POST", self.path, body=data, headers=headers)
                resp = conn.getresponse()
                raw = resp.read().decode("utf-8", errors="ignore")
                if resp.status >= 400:
                    raise RuntimeError(f"Turso HTTP {resp.status}: {raw[:500]}")
                body = json.loads(raw)
                break
            except (http.client.HTTPException, OSError) as exc:
                last_err = exc
                self.close()
                if attempt == 2:
                    raise
        else:
            if last_err:
                raise last_err
            body = {}

        for i, res in enumerate(body.get("results", [])):
            if res.get("type") == "error":
                err = res.get("error", {})
                sql_preview = statements[i][0][:120] if i < len(statements) else ""
                raise RuntimeError(f"Turso SQL lỗi ({err.get('message')}): {sql_preview}")


def make_idempotent_ddl(sql: str) -> str:
    s = sql.strip()
    upper = s.upper()
    if upper.startswith("CREATE TABLE ") and "IF NOT EXISTS" not in upper[:40]:
        return "CREATE TABLE IF NOT EXISTS " + s[len("CREATE TABLE "):]
    if upper.startswith("CREATE UNIQUE INDEX ") and "IF NOT EXISTS" not in upper[:50]:
        return "CREATE UNIQUE INDEX IF NOT EXISTS " + s[len("CREATE UNIQUE INDEX "):]
    if upper.startswith("CREATE INDEX ") and "IF NOT EXISTS" not in upper[:40]:
        return "CREATE INDEX IF NOT EXISTS " + s[len("CREATE INDEX "):]
    return s


def push_sqlite_to_turso(app_key: str, turso_url: str, token: str, dry_run: bool = False) -> None:
    info = APPS[app_key]
    db_path: Path = info["db"]
    if not db_path.exists():
        print(f"  [BỎ QUA] Không tìm thấy file DB: {db_path}")
        return

    conn = sqlite3.connect(str(db_path), timeout=15)
    try:
        tables = conn.execute(
            "SELECT name, sql FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND sql IS NOT NULL ORDER BY name"
        ).fetchall()
        indexes = conn.execute(
            "SELECT name, sql FROM sqlite_master WHERE type='index' AND name NOT LIKE 'sqlite_%' AND sql IS NOT NULL ORDER BY name"
        ).fetchall()

        total_rows = 0
        table_data = []
        for tname, tsql in tables:
            cols = [r[1] for r in conn.execute(f'PRAGMA table_info("{tname}")').fetchall()]
            rows = conn.execute(f'SELECT * FROM "{tname}"').fetchall()
            total_rows += len(rows)
            table_data.append((tname, make_idempotent_ddl(tsql), cols, rows))

        seq_rows = []
        has_seq = conn.execute(
            "SELECT 1 FROM sqlite_master WHERE type='table' AND name='sqlite_sequence'"
        ).fetchone()
        if has_seq:
            seq_rows = conn.execute("SELECT name, seq FROM sqlite_sequence").fetchall()
    finally:
        conn.close()

    print(f"\n==> [{app_key}] {info['label']}")
    print(f"    DB nguồn : {db_path.name} ({len(table_data)} bảng, {len(indexes)} chỉ mục, {total_rows:,} dòng dữ liệu)")

    if dry_run:
        for tname, _, cols, rows in table_data:
            if rows:
                print(f"      - {tname}: {len(rows):,} dòng ({len(cols)} cột)")
        return

    http_url = to_http_pipeline_url(turso_url)
    client = TursoClient(http_url, token)

    try:
        # 1. Tạo bảng
        ddl_stmts: List[Tuple[str, List[Any]]] = [("PRAGMA foreign_keys = OFF", [])]
        for _, ddl, _, _ in table_data:
            ddl_stmts.append((ddl, []))
        for _, idx_sql in indexes:
            ddl_stmts.append((make_idempotent_ddl(idx_sql), []))
        client.exec_pipeline(ddl_stmts)
        print(f"    [1/3] Đã tạo/xác minh {len(table_data)} bảng & {len(indexes)} chỉ mục.", flush=True)

        # 2. Đẩy dữ liệu từng lô 250 dòng (dùng keep-alive + hiện tiến độ trực tiếp)
        pushed = 0
        BATCH_SIZE = 250
        for tname, _, cols, rows in table_data:
            if not rows:
                continue
            col_list = ", ".join(f'"{c}"' for c in cols)
            placeholders = ", ".join("?" for _ in cols)
            insert_sql = f'INSERT OR REPLACE INTO "{tname}" ({col_list}) VALUES ({placeholders})'

            total_t = len(rows)
            done_t = 0
            for start in range(0, total_t, BATCH_SIZE):
                chunk = rows[start : start + BATCH_SIZE]
                stmts: List[Tuple[str, List[Any]]] = [("PRAGMA foreign_keys = OFF", [])]
                for row in chunk:
                    stmts.append((insert_sql, list(row)))
                client.exec_pipeline(stmts)
                done_t += len(chunk)
                pushed += len(chunk)
                if total_t > BATCH_SIZE:
                    print(f"\r      ... {tname}: {done_t:,}/{total_t:,} dòng", end="", flush=True)
            if total_t > BATCH_SIZE:
                print(f"\r      + {tname}: đã đẩy {total_t:,} dòng        ", flush=True)
            else:
                print(f"      + {tname}: đã đẩy {total_t:,} dòng", flush=True)

        # 3. Đồng bộ sqlite_sequence nếu có
        if seq_rows:
            seq_stmts: List[Tuple[str, List[Any]]] = []
            for sname, sval in seq_rows:
                seq_stmts.append(("DELETE FROM sqlite_sequence WHERE name = ?", [sname]))
                seq_stmts.append(("INSERT INTO sqlite_sequence (name, seq) VALUES (?, ?)", [sname, sval]))
            try:
                client.exec_pipeline(seq_stmts)
            except Exception:
                pass
    finally:
        client.close()

    print(f"    [HOÀN TẤT] Đã đồng bộ xong {pushed:,} dòng lên Turso Cloud!", flush=True)


def main() -> None:
    parser = argparse.ArgumentParser(description="Đẩy 4 database SQLite lên Turso Cloud")
    parser.add_argument("--app", choices=list(APPS.keys()), help="Chọn 1 phân hệ cụ thể (crm/xuong/nhansu/kho)")
    parser.add_argument("--url", help="TURSO_DATABASE_URL (libsql://...)")
    parser.add_argument("--token", help="TURSO_AUTH_TOKEN")
    parser.add_argument("--dry-run", action="store_true", help="Chỉ thống kê bảng & số dòng, không đẩy lên mạng")
    args = parser.parse_args()

    if args.dry_run:
        targets = [args.app] if args.app else list(APPS.keys())
        for k in targets:
            push_sqlite_to_turso(k, "", "", dry_run=True)
        print("\n[DRY-RUN OK] Tất cả database sẵn sàng đẩy lên Turso Cloud.")
        return

    if args.app:
        if not args.url or not args.token:
            print("Lỗi: Khi dùng --app cần truyền kèm --url và --token.")
            sys.exit(1)
        push_sqlite_to_turso(args.app, args.url, args.token)
        return

    print("==============================================================")
    print("  HỆ THỐNG QUẢN TRỊ — ĐẨY DỮ LIỆU LÊN TURSO CLOUD (0đ)")
    print("  (Nhấn Enter để bỏ qua phân hệ chưa muốn đẩy)")
    print("==============================================================")
    for key, info in APPS.items():
        print(f"\n--- {info['label']} ({key}) ---")
        url = input("  Dán TURSO_DATABASE_URL (libsql://...): ").strip()
        if not url:
            print("  -> Bỏ qua.")
            continue
        token = input("  Dán TURSO_AUTH_TOKEN: ").strip()
        if not token:
            print("  -> Thiếu token, bỏ qua.")
            continue
        push_sqlite_to_turso(key, url, token)

    print("\nHoàn tất toàn bộ quá trình đồng bộ lên Turso Cloud!")


if __name__ == "__main__":
    main()
