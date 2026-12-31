#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
BACKUP_ROOT="${BACKUP_ROOT:-$ROOT_DIR/backups}"
STAMP="$(date +%Y-%m-%d_%H%M%S)"
OUT_DIR="$BACKUP_ROOT/$STAMP"
mkdir -p "$OUT_DIR"

python3 - "$ROOT_DIR" "$OUT_DIR" <<'PY'
import sqlite3, sys
from pathlib import Path

root = Path(sys.argv[1])
out_dir = Path(sys.argv[2])

dbs = [
    ("hotline-crm_dev.db", root / "hotline-crm/prisma/dev.db"),
    ("xuong-dich-vu.db", root / "xuong-dich-vu/data/xuong_dich_vu.db"),
    ("nhan-su-kpi.db", root / "nhan-su-kpi/data/hr_kpi.db"),
    ("quan-ly-kho.db", root / "quan-ly-kho/data/kho.db"),
]

for name, src in dbs:
    if not src.exists():
        print(f"[skip] {src} không tồn tại")
        continue
    dst = out_dir / name
    s = sqlite3.connect(str(src), timeout=15)
    d = sqlite3.connect(str(dst))
    try:
        s.backup(d)
    finally:
        d.close()
        s.close()
    print(f"[OK] {name} ({dst.stat().st_size:,} bytes)")
PY

# Giữ lại bản sao lưu trong 14 ngày gần nhất
find "$BACKUP_ROOT" -mindepth 1 -maxdepth 1 -type d -mtime +14 -exec rm -rf {} + 2>/dev/null || true
echo "Sao lưu hoàn tất tại: $OUT_DIR"
