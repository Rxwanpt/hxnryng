#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
LOG_DIR="$ROOT_DIR/portal/logs"
export PATH="/usr/sbin:/sbin:/usr/bin:/bin:$PATH"

echo "Đang tắt toàn bộ hệ thống quản trị (cổng 8100–8104)..."

for port in 8100 8101 8102 8103 8104; do
  pids="$(/usr/sbin/lsof -tiTCP:"$port" -sTCP:LISTEN 2>/dev/null || true)"
  if [ -n "$pids" ]; then
    echo "  Dừng cổng :$port (PID: $pids)"
    kill $pids 2>/dev/null || true
  fi
done

rm -f "$LOG_DIR"/*.pid 2>/dev/null || true
echo "Đã tắt gọn toàn bộ hệ thống quản trị (các bản gốc không bị ảnh hưởng)."
