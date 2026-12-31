#!/bin/bash
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
PORT="${PORT:-8104}"
URL="http://127.0.0.1:${PORT}/"
export PATH="$DIR/../hotline-crm/.tools/node/bin:$PATH"

if [ -x "/Library/Frameworks/Python.framework/Versions/3.14/bin/python3" ]; then
  PY_BIN="/Library/Frameworks/Python.framework/Versions/3.14/bin/python3"
else
  PY_BIN="python3"
fi

cd "$DIR"

if [ ! -f "$DIR/dist/index.html" ] && command -v npm >/dev/null 2>&1; then
  npm run build
fi

if lsof -iTCP:"$PORT" -sTCP:LISTEN >/dev/null 2>&1; then
  echo "Ứng dụng Quản lý Kho đã sẵn sàng tại $URL"
  open "$URL" >/dev/null 2>&1 || true
  exit 0
fi

echo "Đang khởi động máy chủ Quản lý Kho tại $URL ..."
(sleep 1 && open "$URL" >/dev/null 2>&1 || true) &
exec "$PY_BIN" -m uvicorn server:app --host 127.0.0.1 --port "$PORT"
