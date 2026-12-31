"""
FastAPI + SQLite / Turso backend cho Hệ thống Quản Lý Kho:
- Mặc định cục bộ: file SQLite data/kho.db (WAL mode, synchronous=FULL) + sao lưu data/backups/
- Khi có TURSO_DATABASE_URL & TURSO_AUTH_TOKEN: lưu trực tiếp lên Turso Cloud SQLite qua HTTP /v2/pipeline
- Phục vụ bản build production đã đóng gói tại thư mục dist/
"""

from __future__ import annotations

import json
import os
import re
import sqlite3
import sys
from contextlib import asynccontextmanager, contextmanager
from datetime import datetime
from pathlib import Path
from typing import Any, Sequence
from urllib.parse import quote

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse, JSONResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles

from turso_http import TursoConnection

BASE_DIR = Path(__file__).resolve().parent
SHARED_DIR = BASE_DIR.parent / "shared"
if str(SHARED_DIR) not in sys.path:
    sys.path.insert(0, str(SHARED_DIR))
import suite_auth  # noqa: E402
DIST_DIR = BASE_DIR / "dist"
PUBLIC_DIR = BASE_DIR / "public"
DATA_DIR = BASE_DIR / "data"
BACKUP_DIR = DATA_DIR / "backups"
DEFAULT_DB_PATH = DATA_DIR / "kho.db"

SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS app_meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS warehouses (
    id TEXT PRIMARY KEY,
    sort_order INTEGER NOT NULL DEFAULT 0,
    code TEXT NOT NULL,
    name TEXT NOT NULL,
    address TEXT NOT NULL DEFAULT '',
    manager TEXT NOT NULL DEFAULT '',
    note TEXT NOT NULL DEFAULT '',
    active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    sort_order INTEGER NOT NULL DEFAULT 0,
    sku TEXT NOT NULL,
    name TEXT NOT NULL,
    alt_name TEXT NOT NULL DEFAULT '',
    unit TEXT NOT NULL DEFAULT 'Cái',
    custom_threshold INTEGER NOT NULL DEFAULT 0,
    min_stock REAL NOT NULL DEFAULT 3,
    warning_stock REAL NOT NULL DEFAULT 2,
    critical_stock REAL NOT NULL DEFAULT 1,
    default_warehouse_id TEXT NOT NULL DEFAULT '',
    location_shelf TEXT NOT NULL DEFAULT '',
    location_box TEXT NOT NULL DEFAULT '',
    location_note TEXT NOT NULL DEFAULT '',
    ref_import_price REAL NOT NULL DEFAULT 0,
    note TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS partners (
    id TEXT PRIMARY KEY,
    sort_order INTEGER NOT NULL DEFAULT 0,
    code TEXT NOT NULL,
    name TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'SUPPLIER',
    phone TEXT NOT NULL DEFAULT '',
    department_or_address TEXT NOT NULL DEFAULT '',
    contact_person TEXT NOT NULL DEFAULT '',
    note TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS documents (
    id TEXT PRIMARY KEY,
    sort_order INTEGER NOT NULL DEFAULT 0,
    type TEXT NOT NULL,
    doc_no TEXT NOT NULL,
    doc_date TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'DRAFT',
    warehouse_id TEXT NOT NULL DEFAULT '',
    from_warehouse_id TEXT NOT NULL DEFAULT '',
    to_warehouse_id TEXT NOT NULL DEFAULT '',
    supplier_id TEXT NOT NULL DEFAULT '',
    receiver_id TEXT NOT NULL DEFAULT '',
    reason TEXT NOT NULL DEFAULT '',
    auditor TEXT NOT NULL DEFAULT '',
    adjustment_doc_no TEXT NOT NULL DEFAULT '',
    note TEXT NOT NULL DEFAULT '',
    created_by TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT '',
    approved_at TEXT NOT NULL DEFAULT '',
    cancelled_at TEXT NOT NULL DEFAULT '',
    cancelled_by TEXT NOT NULL DEFAULT '',
    cancel_reason TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS document_lines (
    id TEXT PRIMARY KEY,
    document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    line_order INTEGER NOT NULL DEFAULT 0,
    product_id TEXT NOT NULL DEFAULT '',
    sku TEXT NOT NULL DEFAULT '',
    name TEXT NOT NULL DEFAULT '',
    alt_name TEXT NOT NULL DEFAULT '',
    unit TEXT NOT NULL DEFAULT '',
    qty REAL NOT NULL DEFAULT 0,
    unit_price REAL NOT NULL DEFAULT 0,
    cost_basis_price REAL,
    manual_price INTEGER NOT NULL DEFAULT 0,
    total REAL NOT NULL DEFAULT 0,
    system_qty REAL,
    actual_qty REAL,
    diff_qty REAL,
    diff_value REAL,
    warehouse_id TEXT NOT NULL DEFAULT '',
    location_text TEXT NOT NULL DEFAULT '',
    to_location_text TEXT NOT NULL DEFAULT '',
    note TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    sort_order INTEGER NOT NULL DEFAULT 0,
    timestamp TEXT NOT NULL,
    actor TEXT NOT NULL DEFAULT '',
    action TEXT NOT NULL DEFAULT '',
    entity_type TEXT NOT NULL DEFAULT '',
    entity_code TEXT NOT NULL DEFAULT '',
    summary TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_doc_lines_doc ON document_lines(document_id, line_order);
"""


def get_db_path() -> Path:
    env_path = os.environ.get("KHO_DB_PATH")
    return Path(env_path) if env_path else DEFAULT_DB_PATH


_TURSO_DISABLED = False
_TURSO_ERROR = ""


def _clean_turso_val(raw: str, prefix: str) -> str:
    val = re.sub(rf"^{prefix}\s*[:=]\s*", "", (raw or "").strip(), flags=re.IGNORECASE)
    return re.sub(r"[\s\"']+", "", val)


def get_turso_config() -> tuple[str, str]:
    url = _clean_turso_val(os.environ.get("TURSO_DATABASE_URL") or "", "TURSO_DATABASE_URL")
    token = _clean_turso_val(os.environ.get("TURSO_AUTH_TOKEN") or "", "TURSO_AUTH_TOKEN")
    return url, token


def use_turso(db_path: Path | None = None) -> bool:
    if db_path is not None or _TURSO_DISABLED:
        return False
    url, token = get_turso_config()
    return bool(url and token)


@contextmanager
def get_conn(db_path: Path | None = None):
    if use_turso(db_path):
        url, token = get_turso_config()
        conn = TursoConnection(url, token)
        try:
            yield conn
        finally:
            conn.close()
        return

    target = db_path or get_db_path()
    target.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(target), timeout=15.0, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA busy_timeout = 5000;")
    conn.execute("PRAGMA synchronous = FULL;")
    try:
        yield conn
    finally:
        conn.close()


def run_batch(conn: Any, statements: Sequence[tuple[str, Sequence[Any]]]) -> list[Any]:
    if hasattr(conn, "execute_batch"):
        return conn.execute_batch(statements)
    return [conn.execute(sql, tuple(params)) for sql, params in statements]


def ensure_column(conn: Any, table: str, column: str, col_def: str) -> None:
    cols = {r["name"] for r in conn.execute(f"PRAGMA table_info({table})").fetchall()}
    if column not in cols:
        conn.execute(f"ALTER TABLE {table} ADD COLUMN {column} {col_def}")


def init_db(db_path: Path | None = None) -> None:
    is_remote = use_turso(db_path)
    with get_conn(db_path) as conn:
        if not is_remote:
            conn.execute("PRAGMA journal_mode = WAL;")
        conn.executescript(SCHEMA_SQL)
        ensure_column(conn, "products", "alt_name", "TEXT NOT NULL DEFAULT ''")
        ensure_column(conn, "document_lines", "alt_name", "TEXT NOT NULL DEFAULT ''")
        run_batch(
            conn,
            [
                ("INSERT OR IGNORE INTO app_meta (key, value) VALUES ('initialized', '0')", ()),
                ("INSERT OR IGNORE INTO app_meta (key, value) VALUES ('schema_version', '2')", ()),
            ],
        )
        conn.commit()


def create_db_backup(prefix: str = "auto", db_path: Path | None = None) -> str:
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    if use_turso(db_path):
        if prefix == "boot":
            return ""
        BACKUP_DIR.mkdir(parents=True, exist_ok=True)
        dest = BACKUP_DIR / f"kho_{prefix}_{stamp}.json"
        snapshot = read_state(db_path)
        dest.write_text(json.dumps(snapshot, ensure_ascii=False), encoding="utf-8")
        return dest.name

    target = db_path or get_db_path()
    if not target.exists():
        return ""
    BACKUP_DIR.mkdir(parents=True, exist_ok=True)
    dest = BACKUP_DIR / f"kho_{prefix}_{stamp}.db"
    with get_conn(target) as src:
        src.execute("PRAGMA wal_checkpoint(PASSIVE);")
        dst = sqlite3.connect(str(dest))
        try:
            src.backup(dst)
        finally:
            dst.close()
    # Giữ tối đa 20 bản sao lưu gần nhất
    backups = sorted(BACKUP_DIR.glob("kho_*.db"), key=lambda p: p.stat().st_mtime, reverse=True)
    for old in backups[20:]:
        try:
            old.unlink()
        except OSError:
            pass
    return dest.name


def read_state(db_path: Path | None = None) -> dict[str, Any]:
    with get_conn(db_path) as conn:
        cursors = run_batch(
            conn,
            [
                ("SELECT key, value FROM app_meta", ()),
                ("SELECT * FROM warehouses ORDER BY sort_order ASC", ()),
                ("SELECT * FROM products ORDER BY sort_order ASC", ()),
                ("SELECT * FROM partners ORDER BY sort_order ASC", ()),
                ("SELECT * FROM document_lines ORDER BY line_order ASC", ()),
                ("SELECT * FROM documents ORDER BY sort_order ASC", ()),
                ("SELECT * FROM audit_logs ORDER BY sort_order ASC", ()),
            ],
        )
        meta_rows = {r["key"]: r["value"] for r in cursors[0].fetchall()}
        initialized = meta_rows.get("initialized") == "1"
        if not initialized:
            return {"initialized": False, "state": None}

        settings = json.loads(meta_rows.get("settings_json", "{}"))
        warehouses = [
            {
                "id": r["id"],
                "code": r["code"],
                "name": r["name"],
                "address": r["address"],
                "manager": r["manager"],
                "note": r["note"],
                "active": bool(r["active"]),
            }
            for r in cursors[1].fetchall()
        ]
        products = [
            {
                "id": r["id"],
                "sku": r["sku"],
                "name": r["name"],
                "altName": r["alt_name"] if "alt_name" in r.keys() else "",
                "unit": r["unit"],
                "customThreshold": bool(r["custom_threshold"]),
                "minStock": r["min_stock"],
                "warningStock": r["warning_stock"],
                "criticalStock": r["critical_stock"],
                "defaultWarehouseId": r["default_warehouse_id"],
                "locationShelf": r["location_shelf"],
                "locationBox": r["location_box"],
                "locationNote": r["location_note"],
                "refImportPrice": r["ref_import_price"],
                "note": r["note"],
            }
            for r in cursors[2].fetchall()
        ]
        partners = [
            {
                "id": r["id"],
                "code": r["code"],
                "name": r["name"],
                "type": r["type"],
                "phone": r["phone"],
                "departmentOrAddress": r["department_or_address"],
                "contactPerson": r["contact_person"],
                "note": r["note"],
            }
            for r in cursors[3].fetchall()
        ]
        lines_by_doc: dict[str, list[dict[str, Any]]] = {}
        for lr in cursors[4].fetchall():
            line_obj: dict[str, Any] = {
                "id": lr["id"],
                "productId": lr["product_id"],
                "sku": lr["sku"],
                "name": lr["name"],
                "altName": lr["alt_name"] if "alt_name" in lr.keys() else "",
                "unit": lr["unit"],
                "qty": lr["qty"],
                "unitPrice": lr["unit_price"],
                "manualPrice": bool(lr["manual_price"]),
                "total": lr["total"],
                "warehouseId": lr["warehouse_id"],
                "locationText": lr["location_text"],
                "toLocationText": lr["to_location_text"],
                "note": lr["note"],
            }
            if lr["cost_basis_price"] is not None:
                line_obj["costBasisPrice"] = lr["cost_basis_price"]
            if lr["system_qty"] is not None:
                line_obj["systemQty"] = lr["system_qty"]
            if lr["actual_qty"] is not None:
                line_obj["actualQty"] = lr["actual_qty"]
            if lr["diff_qty"] is not None:
                line_obj["diffQty"] = lr["diff_qty"]
            if lr["diff_value"] is not None:
                line_obj["diffValue"] = lr["diff_value"]
            lines_by_doc.setdefault(lr["document_id"], []).append(line_obj)

        documents = []
        for dr in cursors[5].fetchall():
            doc_obj: dict[str, Any] = {
                "id": dr["id"],
                "type": dr["type"],
                "docNo": dr["doc_no"],
                "docDate": dr["doc_date"],
                "status": dr["status"],
                "warehouseId": dr["warehouse_id"],
                "fromWarehouseId": dr["from_warehouse_id"],
                "toWarehouseId": dr["to_warehouse_id"],
                "supplierId": dr["supplier_id"],
                "receiverId": dr["receiver_id"],
                "reason": dr["reason"],
                "auditor": dr["auditor"],
                "note": dr["note"],
                "createdBy": dr["created_by"],
                "createdAt": dr["created_at"],
                "lines": lines_by_doc.get(dr["id"], []),
            }
            if dr["adjustment_doc_no"]:
                doc_obj["adjustmentDocNo"] = dr["adjustment_doc_no"]
            if dr["approved_at"]:
                doc_obj["approvedAt"] = dr["approved_at"]
            if dr["cancelled_at"]:
                doc_obj["cancelledAt"] = dr["cancelled_at"]
            if dr["cancelled_by"]:
                doc_obj["cancelledBy"] = dr["cancelled_by"]
            if dr["cancel_reason"]:
                doc_obj["cancelReason"] = dr["cancel_reason"]
            documents.append(doc_obj)

        audit_logs = [
            {
                "id": ar["id"],
                "timestamp": ar["timestamp"],
                "actor": ar["actor"],
                "action": ar["action"],
                "entityType": ar["entity_type"],
                "entityCode": ar["entity_code"],
                "summary": ar["summary"],
            }
            for ar in cursors[6].fetchall()
        ]

        return {
            "initialized": True,
            "state": {
                "schemaVersion": int(meta_rows.get("schema_version", "2")),
                "updatedAt": meta_rows.get("updated_at", ""),
                "settings": settings,
                "warehouses": warehouses,
                "products": products,
                "partners": partners,
                "documents": documents,
                "auditLogs": audit_logs,
            },
        }


def write_state(payload: dict[str, Any], db_path: Path | None = None) -> str:
    updated_at = str(payload.get("updatedAt") or datetime.utcnow().isoformat() + "Z")
    schema_ver = str(payload.get("schemaVersion") or 2)
    settings_json = json.dumps(payload.get("settings") or {}, ensure_ascii=False)

    stmts: list[tuple[str, tuple[Any, ...]]] = [
        ("DELETE FROM document_lines", ()),
        ("DELETE FROM documents", ()),
        ("DELETE FROM products", ()),
        ("DELETE FROM partners", ()),
        ("DELETE FROM warehouses", ()),
        ("DELETE FROM audit_logs", ()),
    ]

    for idx, w in enumerate(payload.get("warehouses") or []):
        stmts.append((
            """
            INSERT INTO warehouses (id, sort_order, code, name, address, manager, note, active)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                str(w.get("id") or ""),
                idx,
                str(w.get("code") or ""),
                str(w.get("name") or ""),
                str(w.get("address") or ""),
                str(w.get("manager") or ""),
                str(w.get("note") or ""),
                1 if w.get("active", True) else 0,
            ),
        ))

    for idx, p in enumerate(payload.get("products") or []):
        stmts.append((
            """
            INSERT INTO products (
                id, sort_order, sku, name, alt_name, unit, custom_threshold,
                min_stock, warning_stock, critical_stock,
                default_warehouse_id, location_shelf, location_box, location_note,
                ref_import_price, note
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                str(p.get("id") or ""),
                idx,
                str(p.get("sku") or ""),
                str(p.get("name") or ""),
                str(p.get("altName") or ""),
                str(p.get("unit") or ""),
                1 if p.get("customThreshold") else 0,
                float(p.get("minStock") if p.get("minStock") is not None else 3),
                float(p.get("warningStock") if p.get("warningStock") is not None else 2),
                float(p.get("criticalStock") if p.get("criticalStock") is not None else 1),
                str(p.get("defaultWarehouseId") or ""),
                str(p.get("locationShelf") or ""),
                str(p.get("locationBox") or ""),
                str(p.get("locationNote") or ""),
                float(p.get("refImportPrice") or 0),
                str(p.get("note") or ""),
            ),
        ))

    for idx, pt in enumerate(payload.get("partners") or []):
        stmts.append((
            """
            INSERT INTO partners (id, sort_order, code, name, type, phone, department_or_address, contact_person, note)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                str(pt.get("id") or ""),
                idx,
                str(pt.get("code") or ""),
                str(pt.get("name") or ""),
                str(pt.get("type") or "SUPPLIER"),
                str(pt.get("phone") or ""),
                str(pt.get("departmentOrAddress") or ""),
                str(pt.get("contactPerson") or ""),
                str(pt.get("note") or ""),
            ),
        ))

    for idx, d in enumerate(payload.get("documents") or []):
        doc_id = str(d.get("id") or "")
        stmts.append((
            """
            INSERT INTO documents (
                id, sort_order, type, doc_no, doc_date, status,
                warehouse_id, from_warehouse_id, to_warehouse_id,
                supplier_id, receiver_id, reason, auditor, adjustment_doc_no,
                note, created_by, created_at, approved_at, cancelled_at, cancelled_by, cancel_reason
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                doc_id,
                idx,
                str(d.get("type") or ""),
                str(d.get("docNo") or ""),
                str(d.get("docDate") or ""),
                str(d.get("status") or "DRAFT"),
                str(d.get("warehouseId") or ""),
                str(d.get("fromWarehouseId") or ""),
                str(d.get("toWarehouseId") or ""),
                str(d.get("supplierId") or ""),
                str(d.get("receiverId") or ""),
                str(d.get("reason") or ""),
                str(d.get("auditor") or ""),
                str(d.get("adjustmentDocNo") or ""),
                str(d.get("note") or ""),
                str(d.get("createdBy") or ""),
                str(d.get("createdAt") or ""),
                str(d.get("approvedAt") or ""),
                str(d.get("cancelledAt") or ""),
                str(d.get("cancelledBy") or ""),
                str(d.get("cancelReason") or ""),
            ),
        ))
        for l_idx, ln in enumerate(d.get("lines") or []):
            stmts.append((
                """
                INSERT INTO document_lines (
                    id, document_id, line_order, product_id, sku, name, alt_name, unit,
                    qty, unit_price, cost_basis_price, manual_price, total,
                    system_qty, actual_qty, diff_qty, diff_value,
                    warehouse_id, location_text, to_location_text, note
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    str(ln.get("id") or f"{doc_id}_ln_{l_idx}"),
                    doc_id,
                    l_idx,
                    str(ln.get("productId") or ""),
                    str(ln.get("sku") or ""),
                    str(ln.get("name") or ""),
                    str(ln.get("altName") or ""),
                    str(ln.get("unit") or ""),
                    float(ln.get("qty") or 0),
                    float(ln.get("unitPrice") or 0),
                    float(ln["costBasisPrice"]) if ln.get("costBasisPrice") is not None else None,
                    1 if ln.get("manualPrice") else 0,
                    float(ln.get("total") or 0),
                    float(ln["systemQty"]) if ln.get("systemQty") is not None else None,
                    float(ln["actualQty"]) if ln.get("actualQty") is not None else None,
                    float(ln["diffQty"]) if ln.get("diffQty") is not None else None,
                    float(ln["diffValue"]) if ln.get("diffValue") is not None else None,
                    str(ln.get("warehouseId") or ""),
                    str(ln.get("locationText") or ""),
                    str(ln.get("toLocationText") or ""),
                    str(ln.get("note") or ""),
                ),
            ))

    for idx, lg in enumerate(payload.get("auditLogs") or []):
        stmts.append((
            """
            INSERT INTO audit_logs (id, sort_order, timestamp, actor, action, entity_type, entity_code, summary)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                str(lg.get("id") or ""),
                idx,
                str(lg.get("timestamp") or ""),
                str(lg.get("actor") or ""),
                str(lg.get("action") or ""),
                str(lg.get("entityType") or ""),
                str(lg.get("entityCode") or ""),
                str(lg.get("summary") or ""),
            ),
        ))

    stmts.extend([
        ("INSERT OR REPLACE INTO app_meta (key, value) VALUES ('initialized', '1')", ()),
        ("INSERT OR REPLACE INTO app_meta (key, value) VALUES ('schema_version', ?)", (schema_ver,)),
        ("INSERT OR REPLACE INTO app_meta (key, value) VALUES ('updated_at', ?)", (updated_at,)),
        ("INSERT OR REPLACE INTO app_meta (key, value) VALUES ('settings_json', ?)", (settings_json,)),
    ])

    is_remote = use_turso(db_path)
    with get_conn(db_path) as conn:
        if is_remote:
            run_batch(conn, [("BEGIN", ())] + stmts + [("COMMIT", ())])
        else:
            try:
                conn.execute("BEGIN IMMEDIATE")
                run_batch(conn, stmts)
                conn.commit()
            except Exception:
                conn.rollback()
                raise
    return updated_at


@asynccontextmanager
async def lifespan(_app: FastAPI):
    global _TURSO_DISABLED, _TURSO_ERROR
    try:
        init_db()
    except Exception as exc:
        if use_turso():
            print(f"[KHO-INIT WARNING] Turso init failed ({exc}); falling back to local SQLite.", flush=True)
            _TURSO_DISABLED = True
            _TURSO_ERROR = str(exc)[:300]
            init_db()
        else:
            raise
    if not use_turso():
        create_db_backup("boot")
    yield
    if not use_turso():
        with get_conn() as conn:
            conn.execute("PRAGMA wal_checkpoint(TRUNCATE);")


app = FastAPI(title="Quản Lý Kho", lifespan=lifespan)
app.add_middleware(GZipMiddleware, minimum_size=1000)


KHO_COOKIE = "dn_kho_session"
KHO_PW_ENV = "KHO_ACCESS_PASSWORD"
KHO_PURPOSE = "dn-kho"
_kho_auth_cache: dict[str, Any] = {"ts": 0.0, "hash": None, "ver": "env"}


def _get_kho_auth_state(force_refresh: bool = False) -> tuple[str | None, str]:
    now = datetime.now().timestamp()
    if not force_refresh and (now - float(_kho_auth_cache["ts"])) < 4.0:
        return _kho_auth_cache["hash"], str(_kho_auth_cache["ver"])
    pw_hash: str | None = None
    pw_ver = "env"
    try:
        with get_conn() as conn:
            row_h = conn.execute("SELECT value FROM app_meta WHERE key = 'access_pw_hash'").fetchone()
            row_v = conn.execute("SELECT value FROM app_meta WHERE key = 'access_pw_ver'").fetchone()
            if row_h and row_h[0]:
                pw_hash = str(row_h[0])
            if row_v and row_v[0]:
                pw_ver = str(row_v[0])
    except Exception:
        pass
    _kho_auth_cache.update({"ts": now, "hash": pw_hash, "ver": pw_ver})
    return pw_hash, pw_ver


def _save_kho_password(new_password: str) -> str:
    pw_hash = suite_auth.hash_password_pbkdf2(new_password)
    pw_ver = suite_auth.generate_pw_version()
    with get_conn() as conn:
        conn.execute("INSERT OR REPLACE INTO app_meta (key, value) VALUES ('access_pw_hash', ?)", (pw_hash,))
        conn.execute("INSERT OR REPLACE INTO app_meta (key, value) VALUES ('access_pw_ver', ?)", (pw_ver,))
        if hasattr(conn, "commit"):
            conn.commit()
    _kho_auth_cache.update({"ts": datetime.now().timestamp(), "hash": pw_hash, "ver": pw_ver})
    return pw_ver


def _is_kho_lock_enabled() -> bool:
    pw_hash, _ = _get_kho_auth_state()
    return bool(pw_hash) or bool(suite_auth.get_access_password(KHO_PW_ENV))


def _is_kho_authenticated(request: Request) -> bool:
    if not _is_kho_lock_enabled():
        return True
    _, pw_ver = _get_kho_auth_state()
    return suite_auth.verify_session_token(
        request.cookies.get(KHO_COOKIE),
        expected_version=pw_ver,
        purpose=KHO_PURPOSE,
    )


@app.middleware("http")
async def suite_auth_middleware(request: Request, call_next):
    p = request.url.path
    if (
        p in ("/api/health", "/suite-login", "/favicon.svg", "/favicon.ico")
        or p.startswith("/api/suite-auth/")
    ):
        return await call_next(request)

    if not _is_kho_authenticated(request):
        if p.startswith("/api/"):
            return JSONResponse({"error": "Vui lòng đăng nhập để truy cập."}, status_code=401)
        nxt = quote(p + (f"?{request.url.query}" if request.url.query else ""), safe="/?=&")
        return RedirectResponse(url=f"/suite-login?next={nxt}", status_code=302)

    return await call_next(request)


@app.middleware("http")
async def static_cache_policy(request: Request, call_next):
    response = await call_next(request)
    p = request.url.path
    if p in ("/", "/index.html"):
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    elif p.startswith("/assets/"):
        response.headers["Cache-Control"] = "public, max-age=31536000, immutable"
    return response


@app.get("/suite-login")
def suite_login_page(request: Request, next: str = "/"):
    if _is_kho_authenticated(request):
        target = next if next.startswith("/") and not next.startswith("//") else "/"
        return RedirectResponse(url=target, status_code=302)
    return suite_auth.render_lock_page_html(
        module_name="Quản lý Kho",
        module_sub="Hệ thống Nhập · Xuất · Tồn",
        next_url=next,
    )


@app.post("/api/suite-auth/login")
async def suite_auth_login(request: Request):
    ip = suite_auth.get_client_ip(request)
    if not suite_auth.check_rate_limit(ip):
        return JSONResponse(
            {"ok": False, "error": "Nhập sai quá nhiều lần. Vui lòng thử lại sau 5 phút."},
            status_code=429,
        )
    try:
        body = await request.json()
    except Exception:
        body = {}
    password = str(body.get("password") or "")
    pw_hash, pw_ver = _get_kho_auth_state(force_refresh=True)
    if not suite_auth.verify_password_against(password, pw_hash, password_env_key=KHO_PW_ENV):
        suite_auth.record_failed_attempt(ip)
        return JSONResponse({"ok": False, "error": "Mật khẩu không đúng. Vui lòng thử lại."}, status_code=401)
    suite_auth.clear_failed_attempts(ip)
    token, ttl = suite_auth.create_session_token(pw_version=pw_ver, purpose=KHO_PURPOSE)
    resp = JSONResponse({"ok": True})
    suite_auth.apply_session_cookie(resp, request, token, ttl, cookie_name=KHO_COOKIE)
    return resp


@app.post("/api/suite-auth/change-password")
async def suite_auth_change_password(request: Request):
    if not _is_kho_authenticated(request):
        return JSONResponse({"ok": False, "error": "Phiên đăng nhập đã hết hạn."}, status_code=401)
    try:
        body = await request.json()
    except Exception:
        body = {}
    current_pw = str(body.get("currentPassword") or "")
    new_pw = str(body.get("newPassword") or "").strip()
    confirm_pw = str(body.get("confirmPassword") or "").strip()

    pw_hash, _ = _get_kho_auth_state(force_refresh=True)
    if not suite_auth.verify_password_against(current_pw, pw_hash, password_env_key=KHO_PW_ENV):
        return JSONResponse({"ok": False, "error": "Mật khẩu hiện tại không đúng."}, status_code=400)
    if len(new_pw) < 4:
        return JSONResponse({"ok": False, "error": "Mật khẩu mới cần tối thiểu 4 ký tự."}, status_code=400)
    if confirm_pw and new_pw != confirm_pw:
        return JSONResponse({"ok": False, "error": "Mật khẩu nhập lại chưa khớp."}, status_code=400)

    new_ver = _save_kho_password(new_pw)
    token, ttl = suite_auth.create_session_token(pw_version=new_ver, purpose=KHO_PURPOSE)
    resp = JSONResponse({"ok": True, "message": "Đã đổi mật khẩu Quản lý Kho thành công."})
    suite_auth.apply_session_cookie(resp, request, token, ttl, cookie_name=KHO_COOKIE)
    return resp


@app.post("/api/suite-auth/logout")
def suite_auth_logout(request: Request):
    resp = JSONResponse({"ok": True})
    suite_auth.clear_session_cookie(resp, request, cookie_name=KHO_COOKIE)
    return resp


@app.get("/api/suite-auth/me")
def suite_auth_me(request: Request):
    return JSONResponse({
        "authenticated": _is_kho_authenticated(request),
        "lockEnabled": _is_kho_lock_enabled(),
        "portalUrl": suite_auth.get_portal_public_url(),
    })


@app.api_route("/", methods=["GET", "HEAD"])
@app.api_route("/index.html", methods=["GET", "HEAD"])
def serve_index():
    index_file = DIST_DIR / "index.html"
    if not index_file.exists():
        raise HTTPException(
            status_code=503,
            detail="Chưa có bản build giao diện (dist/index.html). Vui lòng chạy: npm run build",
        )
    return FileResponse(str(index_file))


@app.api_route("/favicon.svg", methods=["GET", "HEAD"])
@app.api_route("/favicon.ico", methods=["GET", "HEAD"])
def serve_favicon():
    for candidate in (DIST_DIR / "favicon.svg", PUBLIC_DIR / "favicon.svg"):
        if candidate.exists():
            return FileResponse(str(candidate), media_type="image/svg+xml")
    raise HTTPException(status_code=404, detail="Not found")


app.mount("/assets", StaticFiles(directory=str(DIST_DIR / "assets"), check_dir=False), name="assets")


@app.api_route("/api/health", methods=["GET", "HEAD"])
def health():
    if use_turso():
        url, _ = get_turso_config()
        return {"status": "ok", "storage": "turso", "db": url}
    out: dict[str, Any] = {"status": "ok", "storage": "sqlite", "db": str(get_db_path())}
    if _TURSO_ERROR:
        out["turso_error"] = _TURSO_ERROR
    return out


@app.get("/api/state")
def api_get_state():
    return read_state()


@app.put("/api/state")
async def api_put_state(request: Request):
    try:
        payload = await request.json()
    except Exception as exc:
        raise HTTPException(status_code=400, detail="JSON không hợp lệ") from exc
    if not isinstance(payload, dict):
        raise HTTPException(status_code=400, detail="Dữ liệu không hợp lệ")
    if not (
        isinstance(payload.get("warehouses"), list)
        and isinstance(payload.get("products"), list)
        and isinstance(payload.get("documents"), list)
    ):
        raise HTTPException(status_code=400, detail="Thiếu cấu trúc danh sách kho / vật tư / chứng từ")
    if payload.get("preBackupPrefix"):
        create_db_backup(str(payload["preBackupPrefix"]))
    updated_at = write_state(payload)
    return {"ok": True, "updatedAt": updated_at}


@app.post("/api/backup")
def api_create_backup():
    fname = create_db_backup("manual")
    return {"ok": True, "filename": fname}
