#!/usr/bin/env bash
set -e
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
export PATH="$DIR/.tools/node/bin:$PATH"
echo "Khởi động Auto Đông Nam CRM tại http://127.0.0.1:8101 ..."
npm run dev
