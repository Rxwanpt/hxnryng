# Auto Đông Nam — Hệ sinh thái Web Quản trị Đồng bộ

Thư mục này gom toàn bộ các ứng dụng web quản trị của **Auto Đông Nam** (sao chép an toàn từ các thư mục gốc, giữ nguyên bản gốc và dữ liệu) về một cổng trung tâm duy nhất, đồng bộ nhận diện thương hiệu và tone màu chủ đạo xanh navy `#1E2B7B` theo logo **Auto Đông Nam**.

## Cách sử dụng nhanh

- **Mở toàn bộ hệ thống:** Bấm đúp file `Mo_He_Thong_Dong_Nam.command` — trình duyệt sẽ tự động mở **Màn hình chính** tại `http://127.0.0.1:8100`.
- **Tắt toàn bộ hệ thống:** Bấm đúp file `Tat_He_Thong_Dong_Nam.command` (chỉ tắt bản hợp nhất ở cổng `8100–8104`, không ảnh hưởng các bản gốc).

## Danh sách các phân hệ

| Phân hệ | Thư mục | Địa chỉ cục bộ |
|---|---|---|
| **Màn hình chính (Portal)** | `portal/` | `http://127.0.0.1:8100` |
| **CRM & Hotline Khách hàng** | `hotline-crm/` | `http://127.0.0.1:8101` |
| **Xưởng Dịch vụ & Tay nghề** | `xuong-dich-vu/` | `http://127.0.0.1:8102` |
| **Quản trị Nhân sự & KPI** | `nhan-su-kpi/` | `http://127.0.0.1:8103` |
| **Hệ thống Tuyển dụng** | `nhan-su-kpi/` | `http://127.0.0.1:8103/tuyen-dung/` |
| **Quản lý Kho — Nhập · Xuất · Tồn** | `quan-ly-kho/` | `http://127.0.0.1:8104` |

## Bảo mật & Đăng nhập từng phân hệ (`.env`)

- **Màn hình chính (`:8100`):** Mở tự do không cần mật khẩu để chọn nhanh phân hệ.
- **CRM & Hotline**, **Xưởng Dịch vụ** và **Quản lý Kho**: mỗi web có khóa mật khẩu độc lập ở phía máy chủ (mật khẩu mặc định: **`123456`**). Có thể đổi chung qua `DONGNAM_ACCESS_PASSWORD` hoặc đặt riêng từng web bằng `CRM_ACCESS_PASSWORD`, `XUONG_ACCESS_PASSWORD`, `KHO_ACCESS_PASSWORD` trong file `.env`.
- **Quản trị Nhân sự & Tuyển dụng:** Giữ nguyên hệ thống đăng nhập tài khoản công ty riêng.

## Public toàn bộ lên mạng 24/7

- **Miễn phí 0đ (Render Free + Turso Cloud Free):** Xem hướng dẫn chi tiết từng bước tại [deploy/DEPLOY_RENDER_TURSO.md](deploy/DEPLOY_RENDER_TURSO.md) *(chỉ cần 1 lần bấm Deploy Blueprint từ file [render.yaml](render.yaml))*.
- **Thuê 1 VPS Linux (~150k–250k/tháng, không ngủ, 1 tên miền):** Xem hướng dẫn tại [deploy/DEPLOY_GUIDE.md](deploy/DEPLOY_GUIDE.md).

## Bộ nhận diện đồng bộ (`shared/`)

- Logo chính thức: `shared/company-logo.jpeg`
- Tone màu chủ đạo: Xanh Navy `#1E2B7B` (hover `#16205E`, nền nhấn `#EEF1FA`, viền `#C7D1F0`)
- Nền giao diện: `#F5F7FB`, Sidebar trắng `#FFFFFF` (`240px`), font **Be Vietnam Pro**
- Mọi phân hệ đều có nút **Màn hình chính** để quay lại cổng trung tâm `http://127.0.0.1:8100`.
