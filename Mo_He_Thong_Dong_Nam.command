#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
LOG_DIR="$ROOT_DIR/portal/logs"
mkdir -p "$LOG_DIR"

export PATH="$ROOT_DIR/hotline-crm/.tools/node/bin:/Library/Frameworks/Python.framework/Versions/3.14/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"
export NEXT_TELEMETRY_DISABLED=1

if [ -f "$ROOT_DIR/.env" ]; then
  set -a
  # shellcheck disable=SC1091
  source "$ROOT_DIR/.env"
  set +a
fi

PY_BIN="/Library/Frameworks/Python.framework/Versions/3.14/bin/python3"
if [ ! -x "$PY_BIN" ]; then
  PY_BIN="$(command -v python3)"
fi

is_listening() {
  nc -z 127.0.0.1 "$1" >/dev/null 2>&1 || /usr/sbin/lsof -iTCP:"$1" -sTCP:LISTEN >/dev/null 2>&1
}

echo "=============================================================="
echo "  HỆ THỐNG QUẢN TRỊ ĐỒNG BỘ"
echo "=============================================================="

# 1. Khởi động Màn hình chính (:8100) ở phiên độc lập (không bị tắt khi đóng Terminal)
if ! is_listening 8100; then
  echo "Đang khởi động Màn hình chính (:8100)..."
  "$PY_BIN" -c '
import os, subprocess, sys
root, log_dir, py_bin = sys.argv[1], sys.argv[2], sys.argv[3]
log_f = open(os.path.join(log_dir, "portal.log"), "ab")
p = subprocess.Popen(
    [py_bin, "-m", "uvicorn", "server:app", "--host", "0.0.0.0", "--port", "8100"],
    cwd=os.path.join(root, "portal"),
    stdin=subprocess.DEVNULL,
    stdout=log_f,
    stderr=subprocess.STDOUT,
    start_new_session=True,
)
with open(os.path.join(log_dir, "portal.pid"), "w") as f:
    f.write(str(p.pid))
' "$ROOT_DIR" "$LOG_DIR" "$PY_BIN"

  for _ in $(seq 1 30); do
    if is_listening 8100; then
      break
    fi
    sleep 0.3
  done
fi

if ! is_listening 8100; then
  echo "[LỖI] Không khởi động được Màn hình chính ở cổng :8100. Xem log tại $LOG_DIR/portal.log"
  exit 1
fi

echo "  [OK] Màn hình chính (cổng :8100)"
echo "Đang khởi động đồng bộ 4 máy chủ phân hệ (:8101 – :8104)..."

curl -sf -X POST "http://127.0.0.1:8100/api/hub/start-all" >/dev/null 2>&1 || true

for item in "8101:CRM & Hotline" "8102:Xưởng Dịch vụ & Tay nghề" "8103:Nhân sự, KPI & Tuyển dụng" "8104:Quản lý Kho"; do
  port="${item%%:*}"
  label="${item#*:}"
  if is_listening "$port"; then
    echo "  [OK] $label (cổng :$port)"
  else
    echo "  [CẢNH BÁO] $label chưa phản hồi ở cổng :$port — xem log tại $LOG_DIR"
  fi
done

LAN_IP="$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || true)"
echo ""
echo "=============================================================="
echo "  Màn hình chính : http://127.0.0.1:8100"
if [ -n "$LAN_IP" ]; then
  echo "  Mạng LAN nội bộ: http://${LAN_IP}:8100"
fi
echo "  (Bấm đúp Tat_He_Thong_Dong_Nam.command để tắt toàn bộ)"
echo "=============================================================="

open "http://127.0.0.1:8100" >/dev/null 2>&1 || true
