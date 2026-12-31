# Hướng dẫn Build & Triển khai Production (FastAPI + Vite + Turso / Render)

Ứng dụng sử dụng **Vite** để đóng gói giao diện frontend (`dist/`) và **FastAPI** để phục vụ đồng thời giao diện tĩnh cùng REST API dữ liệu (`/api/state`, `/api/health`, `/api/backup`):
- **Chạy cục bộ (Local):** Lưu trực tiếp vào SQLite `data/kho.db` (tự động sao lưu định kỳ vào `data/backups/`).
- **Chạy Cloud (Render + Turso):** Lưu trực tiếp lên **Turso Cloud SQLite** qua biến môi trường `TURSO_DATABASE_URL` và `TURSO_AUTH_TOKEN`, giữ nguyên 100% dữ liệu qua mọi lần deploy.

---

## 1. Quy trình Build & Chạy thử tại máy cục bộ

```bash
npm install
npm run build
python3 -m uvicorn server:app --host 127.0.0.1 --port 8765
```

- Lệnh `npm run build` biên dịch, minify và gắn content-hash toàn bộ JS/CSS vào thư mục `dist/`.
- Chế độ phát triển frontend có hot-reload: chạy backend ở cổng `8765` và chạy `npm run dev` (cổng `5173`, tự động proxy `/api` về `127.0.0.1:8765`).

---

## 2. Cập nhật / Redeploy lên Render (Giữ nguyên 100% dữ liệu Turso)

### Cách A — Qua Git (`git push`)
1. Build sẵn bản production mới nhất và đẩy code lên nhánh chính trên GitHub:
   ```bash
   npm run build
   git add -A
   git commit -m "chore: upgrade frontend to production Vite build v1.2.0"
   git push
   ```
2. Render sẽ tự động nhận bản cập nhật và chạy lại dịch vụ.

### Cách B — Upload trực tiếp file lên GitHub Web
1. Chạy `npm run build` ở máy để thư mục `dist/` luôn mới nhất.
2. Kéo thả toàn bộ mã nguồn dự án (bao gồm cả thư mục `dist/`, `public/`, `src/`, `package.json`, `vite.config.js`, `server.py`, `turso_http.py`, `requirements.txt`, `render.yaml` — **không** tải lên `node_modules/` và `data/`) lên repository GitHub và bấm **Commit changes**.

### Cấu hình Build & Start Command trên Render Dashboard
Nếu dịch vụ trên Render đã được tạo từ trước (không tạo mới qua Blueprint `render.yaml`), kiểm tra mục **Settings → Build & Deploy** trên Render:
- **Build Command:**
  ```bash
  if command -v npm >/dev/null 2>&1; then npm install && npm run build; fi && pip install -r requirements.txt
  ```
  *(Nếu đã upload sẵn thư mục `dist/` sau khi chạy `npm run build`, lệnh `pip install -r requirements.txt` cũ trên Render vẫn hoạt động bình thường ngay lập tức.)*
- **Start Command:**
  ```bash
  uvicorn server:app --host 0.0.0.0 --port $PORT
  ```
- **Environment Variables:** Giữ nguyên `TURSO_DATABASE_URL` và `TURSO_AUTH_TOKEN` hiện có để toàn bộ dữ liệu kho trên Turso được giữ nguyên 100%.
