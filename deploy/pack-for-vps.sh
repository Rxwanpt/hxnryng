#!/usr/bin/env bash
# Đóng gói toàn bộ hệ thống Auto Đông Nam (kèm snapshot an toàn 4 database SQLite)
# thành 1 file nén gọn (~10–15 MB) để tải lên VPS Linux chỉ trong vài giây.
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
OUT_FILE="${1:-$ROOT_DIR/dong-nam-vps-bundle.tar.gz}"
STAGE_DIR="$(mktemp -d /tmp/dongnam-pack.XXXXXX)"
trap 'rm -rf "$STAGE_DIR"' EXIT

echo "1/3 Đang sao chép mã nguồn (loại bỏ node_modules/.next của macOS để file nhẹ nhất)..."
rsync -a \
  --exclude 'node_modules' \
  --exclude '.next' \
  --exclude '.tools' \
  --exclude '__pycache__' \
  --exclude '.DS_Store' \
  --exclude '.env' \
  --exclude 'portal/logs' \
  --exclude 'backups' \
  --exclude '*.tar.gz' \
  --exclude 'hotline-crm/prisma/dev.db*' \
  --exclude 'xuong-dich-vu/data/xuong_dich_vu.db*' \
  --exclude 'nhan-su-kpi/data/hr_kpi.db*' \
  --exclude 'quan-ly-kho/data/kho.db*' \
  "$ROOT_DIR/" "$STAGE_DIR/dong-nam/"

echo "2/3 Đang chụp snapshot an toàn 4 cơ sở dữ liệu SQLite..."
python3 - "$ROOT_DIR" "$STAGE_DIR/dong-nam" <<'PY'
import sqlite3, sys
from pathlib import Path

src_root = Path(sys.argv[1])
dst_root = Path(sys.argv[2])
for rel in [
    "hotline-crm/prisma/dev.db",
    "xuong-dich-vu/data/xuong_dich_vu.db",
    "nhan-su-kpi/data/hr_kpi.db",
    "quan-ly-kho/data/kho.db",
]:
    src = src_root / rel
    dst = dst_root / rel
    if not src.exists():
        continue
    dst.parent.mkdir(parents=True, exist_ok=True)
    s = sqlite3.connect(str(src), timeout=15)
    d = sqlite3.connect(str(dst))
    try:
        s.backup(d)
    finally:
        d.close()
        s.close()
    print(f"  [DB OK] {rel} ({dst.stat().st_size:,} bytes)")
PY

echo "3/3 Đang nén gói triển khai..."
tar -czf "$OUT_FILE" -C "$STAGE_DIR" dong-nam
SIZE="$(du -h "$OUT_FILE" | awk '{print $1}')"
echo ""
echo "Hoàn tất! File sẵn sàng tải lên VPS:"
echo "  $OUT_FILE ($SIZE)"
