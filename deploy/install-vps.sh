#!/usr/bin/env bash
# ==============================================================================
# AUTO ĐÔNG NAM — SCRIPT CÀI ĐẶT 1 LỆNH TRÊN VPS UBUNTU 22.04 / 24.04
# Sử dụng:
#   sudo bash deploy/install-vps.sh --domain autodongnam.vn --password 'MatKhauManh@2026'
# ==============================================================================
set -euo pipefail

DOMAIN=""
ACCESS_PASSWORD=""
APP_DIR="/opt/dong-nam"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --domain)
      DOMAIN="${2:-}"
      shift 2
      ;;
    --password)
      ACCESS_PASSWORD="${2:-}"
      shift 2
      ;;
    --dir)
      APP_DIR="${2:-/opt/dong-nam}"
      shift 2
      ;;
    *)
      echo "Tham số không hợp lệ: $1"
      exit 1
      ;;
  esac
done

if [ "$(id -u)" -ne 0 ]; then
  echo "Vui lòng chạy bằng quyền root (sudo bash deploy/install-vps.sh ...)."
  exit 1
fi

if [ -z "$DOMAIN" ]; then
  echo "Thiếu --domain. Ví dụ: sudo bash deploy/install-vps.sh --domain autodongnam.vn --password 'MatKhauManh@2026'"
  exit 1
fi

if [ -z "$ACCESS_PASSWORD" ]; then
  echo "Thiếu --password. Vui lòng đặt mật khẩu mạnh để bảo vệ hệ thống."
  exit 1
fi

SRC_DIR="$(cd "$(dirname "$0")/.." && pwd)"

echo "=============================================================="
echo "  CÀI ĐẶT HỆ SINH THÁI AUTO ĐÔNG NAM TRÊN VPS"
echo "  Tên miền : *.${DOMAIN}"
echo "  Thư mục  : ${APP_DIR}"
echo "=============================================================="

echo "[1/7] Cài đặt gói hệ thống (Python 3, Node.js 22, Caddy, UFW)..."
apt-get update -y
apt-get install -y curl git rsync sqlite3 python3 python3-venv python3-pip ca-certificates gnupg ufw debian-keyring debian-archive-keyring apt-transport-https

if ! command -v node >/dev/null 2>&1 || [ "$(node -v | sed 's/v//' | cut -d. -f1)" -lt 20 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi

if ! command -v caddy >/dev/null 2>&1; then
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | tee /etc/apt/sources.list.d/caddy-stable.list >/dev/null
  apt-get update -y
  apt-get install -y caddy
fi

echo "[2/7] Đồng bộ mã nguồn sang ${APP_DIR} (giữ nguyên DB nếu đã có trên VPS)..."
mkdir -p "$APP_DIR"
if [ "$SRC_DIR" != "$APP_DIR" ]; then
  rsync -a \
    --exclude '.env' \
    --exclude 'backups' \
    --exclude 'portal/logs' \
    --exclude 'node_modules' \
    --exclude '.next' \
    --ignore-existing \
    "$SRC_DIR/" "$APP_DIR/"
  # Cập nhật code mới nhất (trừ DB & .env)
  rsync -a \
    --exclude '.env' \
    --exclude 'backups' \
    --exclude 'portal/logs' \
    --exclude 'node_modules' \
    --exclude '.next' \
    --exclude '*.db' \
    --exclude '*.db-wal' \
    --exclude '*.db-shm' \
    "$SRC_DIR/" "$APP_DIR/"
fi

echo "[3/7] Tạo cấu hình môi trường ${APP_DIR}/.env..."
AUTH_SECRET="$(python3 -c 'import secrets; print(secrets.token_hex(32))')"
if [ -f "$APP_DIR/.env" ]; then
  EXISTING_SECRET="$(grep '^DONGNAM_AUTH_SECRET=' "$APP_DIR/.env" | cut -d= -f2- || true)"
  if [ -n "$EXISTING_SECRET" ] && [ "$EXISTING_SECRET" != "change-this-to-a-long-random-hex-secret" ]; then
    AUTH_SECRET="$EXISTING_SECRET"
  fi
fi

cat > "$APP_DIR/.env" <<EOF
DONGNAM_ACCESS_PASSWORD=${ACCESS_PASSWORD}
DONGNAM_AUTH_SECRET=${AUTH_SECRET}
DONGNAM_SESSION_HOURS=24
DONGNAM_COOKIE_DOMAIN=.${DOMAIN}
DONGNAM_COOKIE_SECURE=true
COOKIE_SECURE=true
NEXT_TELEMETRY_DISABLED=1

PORTAL_PUBLIC_URL=https://hethong.${DOMAIN}
CRM_PUBLIC_URL=https://crm.${DOMAIN}
XUONG_PUBLIC_URL=https://xuong.${DOMAIN}
NHANSU_PUBLIC_URL=https://nhansu.${DOMAIN}
KHO_PUBLIC_URL=https://kho.${DOMAIN}
EOF
chmod 600 "$APP_DIR/.env"

echo "[4/7] Cài thư viện Python dùng chung (${APP_DIR}/.venv)..."
python3 -m venv "$APP_DIR/.venv"
"$APP_DIR/.venv/bin/pip" install --upgrade pip
"$APP_DIR/.venv/bin/pip" install fastapi uvicorn
[ -f "$APP_DIR/nhan-su-kpi/requirements.txt" ] && "$APP_DIR/.venv/bin/pip" install -r "$APP_DIR/nhan-su-kpi/requirements.txt"
[ -f "$APP_DIR/quan-ly-kho/requirements.txt" ] && "$APP_DIR/.venv/bin/pip" install -r "$APP_DIR/quan-ly-kho/requirements.txt"

echo "[5/7] Cài Node dependencies & build production (Kho, CRM, Xưởng Dịch vụ)..."
(cd "$APP_DIR/quan-ly-kho" && npm install && npm run build)
(cd "$APP_DIR/hotline-crm" && npm install && npx prisma generate && NEXT_TELEMETRY_DISABLED=1 npm run build)
(cd "$APP_DIR/xuong-dich-vu" && npm install --legacy-peer-deps && npx prisma generate && NEXT_TELEMETRY_DISABLED=1 npm run build)

echo "[6/7] Tạo 5 dịch vụ systemd tự khởi động & tự phục hồi..."
cat > /etc/systemd/system/dongnam-portal.service <<EOF
[Unit]
Description=Auto Dong Nam Portal (8100)
After=network.target

[Service]
Type=simple
WorkingDirectory=${APP_DIR}/portal
EnvironmentFile=${APP_DIR}/.env
ExecStart=${APP_DIR}/.venv/bin/python -m uvicorn server:app --host 127.0.0.1 --port 8100
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF

cat > /etc/systemd/system/dongnam-crm.service <<EOF
[Unit]
Description=Auto Dong Nam CRM Hotline (8101)
After=network.target

[Service]
Type=simple
WorkingDirectory=${APP_DIR}/hotline-crm
EnvironmentFile=${APP_DIR}/.env
Environment=NODE_ENV=production
ExecStart=/usr/bin/npx next start -H 127.0.0.1 -p 8101
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF

cat > /etc/systemd/system/dongnam-xuong.service <<EOF
[Unit]
Description=Auto Dong Nam Xuong Dich Vu (8102)
After=network.target

[Service]
Type=simple
WorkingDirectory=${APP_DIR}/xuong-dich-vu
EnvironmentFile=${APP_DIR}/.env
Environment=NODE_ENV=production
ExecStart=/usr/bin/npx next start -H 127.0.0.1 -p 8102
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF

cat > /etc/systemd/system/dongnam-nhansu.service <<EOF
[Unit]
Description=Auto Dong Nam Nhan Su KPI & Tuyen Dung (8103)
After=network.target

[Service]
Type=simple
WorkingDirectory=${APP_DIR}/nhan-su-kpi
EnvironmentFile=${APP_DIR}/.env
ExecStart=${APP_DIR}/.venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8103
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF

cat > /etc/systemd/system/dongnam-kho.service <<EOF
[Unit]
Description=Auto Dong Nam Quan Ly Kho (8104)
After=network.target

[Service]
Type=simple
WorkingDirectory=${APP_DIR}/quan-ly-kho
EnvironmentFile=${APP_DIR}/.env
ExecStart=${APP_DIR}/.venv/bin/python -m uvicorn server:app --host 127.0.0.1 --port 8104
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
for svc in dongnam-portal dongnam-crm dongnam-xuong dongnam-nhansu dongnam-kho; do
  systemctl enable "$svc"
  systemctl restart "$svc"
done

echo "[7/7] Cấu hình Caddy HTTPS, Firewall UFW và lịch sao lưu hằng đêm..."
sed "s/__DOMAIN__/${DOMAIN}/g" "$APP_DIR/deploy/Caddyfile.template" > /etc/caddy/Caddyfile
systemctl enable caddy
systemctl reload caddy || systemctl restart caddy

chmod +x "$APP_DIR/deploy/backup-dbs.sh"
echo "0 2 * * * root ${APP_DIR}/deploy/backup-dbs.sh >> /var/log/dongnam-backup.log 2>&1" > /etc/cron.d/dongnam-backup
chmod 644 /etc/cron.d/dongnam-backup

ufw allow 22/tcp >/dev/null 2>&1 || true
ufw allow 80/tcp >/dev/null 2>&1 || true
ufw allow 443/tcp >/dev/null 2>&1 || true
ufw --force enable >/dev/null 2>&1 || true

echo ""
echo "=============================================================="
echo "  TRIỂN KHAI THÀNH CÔNG HỆ SINH THÁI AUTO ĐÔNG NAM!"
echo "=============================================================="
echo "  Màn hình chính : https://hethong.${DOMAIN}"
echo "  CRM & Hotline  : https://crm.${DOMAIN}"
echo "  Xưởng Dịch vụ  : https://xuong.${DOMAIN}"
echo "  Nhân sự & KPI  : https://nhansu.${DOMAIN}"
echo "  Tuyển dụng     : https://nhansu.${DOMAIN}/tuyen-dung/"
echo "  Quản lý Kho    : https://kho.${DOMAIN}"
echo "=============================================================="
echo "  Ghi chú: Đảm bảo 5 bản ghi DNS loại A đã trỏ về IP VPS này"
echo "  để Caddy tự cấp chứng chỉ HTTPS trong ~15 giây."
