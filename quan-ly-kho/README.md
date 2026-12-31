# Hệ thống Quản Lý Kho — Nhập · Xuất · Tồn (`v1.2.0`)

Ứng dụng quản trị kho nội bộ (Nhập · Xuất · Tồn · Điều chuyển · Kiểm kê) theo phương pháp **Bình quân gia quyền liên hoàn**, đóng gói frontend chuẩn production bằng **Vite** và phục vụ qua **FastAPI + SQLite / Turso Cloud**.

## Kiến trúc hệ thống
- `src/core/` — Bộ định dạng số liệu/tiền tệ tiếng Việt (`format.js`), sổ cái kế toán tồn kho bình quân gia quyền (`ledger.js`), lớp đồng bộ đa tầng API + IndexedDB + localStorage (`store.js`).
- `src/services/` — Bộ đọc/xuất Excel OOXML `.xlsx` thuần JavaScript (`excel.js`) và mẫu in chứng từ A4/A5 (`print.js`).
- `src/ui/` — Hệ thống icon vector nội bộ (`icons.js`) và các thành phần giao diện dùng chung (`primitives.js`).
- `src/features/` — Các phân hệ nghiệp vụ: Tổng quan & Cảnh báo (`overview/`), Danh mục & Số dư đầu kỳ (`catalog/`), Chứng từ Nhập/Xuất/Chuyển kho/Kiểm kê (`vouchers/`), Báo cáo Tổng hợp N-X-T & Thẻ kho (`reports/`), Sao lưu & Cài đặt (`settings/`).
- `src/app/` & `src/styles/` — Bộ điều phối ứng dụng (`AppShell.js`) và hệ thống giao diện CSS variables (`main.css`).
- `server.py` & `turso_http.py` — Backend FastAPI phục vụ thư mục `dist/` và đồng bộ dữ liệu bền vững lên SQLite cục bộ (`data/kho.db`) hoặc Turso Cloud.

## Khởi chạy & Đóng gói Production
```bash
npm install
npm run build
./run.sh
```
- Lệnh `./run.sh` (hoặc nhấp đúp `Mo_Web_Kho.command` trên macOS) khởi động máy chủ tại `http://127.0.0.1:8765/`.
- Hướng dẫn triển khai/cập nhật lên Render + Turso xem chi tiết tại `DEPLOY.md`.

## Kiểm thử tự động
```bash
node tests/test-engine.js
python3 tests/verify_xlsx.py
```
