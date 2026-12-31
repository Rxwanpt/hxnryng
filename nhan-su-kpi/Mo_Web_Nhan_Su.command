#!/usr/bin/env bash
cd "$(dirname "$0")"
export PATH="/Library/Frameworks/Python.framework/Versions/3.14/bin:/usr/local/bin:/opt/homebrew/bin:$PATH"
PY_BIN="$(command -v python3 || echo /usr/local/bin/python3)"
PORT="${PORT:-8103}"

if lsof -i :"$PORT" -sTCP:LISTEN >/dev/null 2>&1; then
  echo "Web đang chạy sẵn tại http://127.0.0.1:${PORT} — đang mở trình duyệt..."
  open "http://127.0.0.1:${PORT}"
  exit 0
fi

echo "Đang khởi động Hệ thống Quản trị Nhân sự & KPI Auto Đông Nam..."
(sleep 1.5 && open "http://127.0.0.1:${PORT}") &
"$PY_BIN" -m uvicorn app.main:app --host 127.0.0.1 --port "$PORT"
