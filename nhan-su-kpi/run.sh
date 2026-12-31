#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export PATH="/Library/Frameworks/Python.framework/Versions/3.14/bin:/usr/local/bin:/opt/homebrew/bin:$PATH"
PY_BIN="$(command -v python3 || echo /usr/local/bin/python3)"
PORT="${PORT:-8103}"

if lsof -i :"$PORT" -sTCP:LISTEN >/dev/null 2>&1; then
  echo "Server đang chạy tại http://127.0.0.1:${PORT}"
  exit 0
fi

echo "Quản trị Nhân sự: http://127.0.0.1:${PORT}"
echo "Hệ thống Tuyển dụng: http://127.0.0.1:${PORT}/tuyen-dung/"
"$PY_BIN" -m uvicorn app.main:app --host 127.0.0.1 --port "$PORT" --reload
