# Hướng dẫn Public toàn bộ Hệ thống Quản trị MIỄN PHÍ 0đ (Render Free + Turso Free)

Tắt máy Mac vẫn chạy **24/7**, dữ liệu lưu vĩnh viễn trên **Turso SQLite Cloud**, triển khai toàn bộ **5 phân hệ chỉ bằng 1 lần bấm Deploy Blueprint** từ file [`render.yaml`](../render.yaml) ở thư mục gốc.

> *(Lưu ý nhỏ của gói Render Free: nếu 15 phút không có ai truy cập, máy chủ miễn phí sẽ tạm ngủ — lần mở lại đầu tiên đợi ~30–50 giây để tỉnh dậy, dữ liệu trên Turso vẫn giữ nguyên 100%.)*

---

## Bước 1 — Tạo 4 kho dữ liệu miễn phí trên Turso (0đ, không cần thẻ)

1. Vào **https://turso.tech** → đăng nhập bằng tài khoản GitHub (gói **Starter Free**).
2. Bấm **Create Database** 4 lần (chọn region **Tokyo** hoặc **Singapore** gần Việt Nam nhất) với 4 tên gợi ý:
   - `quantri-crm` *(cho CRM & Hotline)*
   - `quantri-xuong` *(cho Xưởng Dịch vụ & Tay nghề)*
   - `quantri-nhansu` *(cho Nhân sự, KPI & Tuyển dụng)*
   - `quantri-kho` *(cho Quản lý Kho)*
3. Với mỗi database, bấm **Create Token** (chọn **No Expiration** và quyền **Read & Write**) rồi lưu lại cặp:
   - `TURSO_DATABASE_URL` *(dạng `libsql://quantri-crm-....turso.io`)*
   - `TURSO_AUTH_TOKEN` *(chuỗi token dài)*

---

## Bước 2 — Đẩy dữ liệu hiện có từ máy Mac lên Turso (chạy 1 lệnh)

Mở Terminal trên máy Mac và chạy:

```bash
python3 "/Users/tuelinh/Desktop/Đông Nam/deploy/push-dbs-to-turso.py"
```

Chương trình sẽ lần lượt hỏi `TURSO_DATABASE_URL` và `TURSO_AUTH_TOKEN` của từng phân hệ (`crm`, `xuong`, `nhansu`, `kho`) và tự động tải toàn bộ bảng + dữ liệu thật (bao gồm **5.901 khách hàng CRM**, bộ đề & KPI Xưởng, dữ liệu Nhân sự & Kho) lên Turso trong vài giây!

---

## Bước 3 — Đẩy mã nguồn lên GitHub (Private)

1. Vào **https://github.com** → bấm dấu **+** → **New repository** → đặt tên ví dụ `he-thong-quan-tri` → chọn **Private** → **Create repository**.
2. Mở Terminal trên máy Mac, chạy các lệnh sau để đẩy sạch code (file `.gitignore` đã tự loại bỏ `node_modules`, `.tools`, `.env` và file `.db` nặng):

```bash
cd "/Users/tuelinh/Desktop/Đông Nam"
git init
git add .
git commit -m "Deploy unified management suite"
git branch -M main
git remote add origin https://github.com/<ten-github-cua-ban>/he-thong-quan-tri.git
git push -u origin main
```

---

## Bước 4 — Bật cả 5 web chỉ bằng 1 lần bấm trên Render (0đ)

1. Vào **https://render.com** → đăng nhập bằng tài khoản GitHub.
2. Bấm **New +** → chọn **Blueprint** → chọn repo `he-thong-quan-tri` → **Connect**.
3. Render sẽ tự đọc file [`render.yaml`](../render.yaml) và tự tạo sẵn **5 web** *(mật khẩu ban đầu của CRM, Xưởng và Kho là `123456`; Màn hình chính mở tự do)*, bạn chỉ cần dán 4 cặp biến Turso:
   - **`quantri-crm`**: `TURSO_DATABASE_URL` & `TURSO_AUTH_TOKEN` của `quantri-crm`
   - **`quantri-xuong`**: `TURSO_DATABASE_URL` & `TURSO_AUTH_TOKEN` của `quantri-xuong`
   - **`quantri-nhansu`**: `TURSO_DATABASE_URL` & `TURSO_AUTH_TOKEN` của `quantri-nhansu`
   - **`quantri-kho`**: `TURSO_DATABASE_URL` & `TURSO_AUTH_TOKEN` của `quantri-kho`
4. Bấm **Deploy Blueprint** và đợi ~3–5 phút để Render build xong cả 5 dịch vụ.

---

## Bước 5 — Truy cập & tự đổi mật khẩu từng web

Sau khi deploy xong, toàn bộ link giữa **Màn hình chính** và 4 web đã được `render.yaml` **tự động nối sẵn**:
- Mở link **Màn hình chính** (dạng `https://quantri-portal.onrender.com` — xem chính xác URL trên Render Dashboard) để truy cập tất cả 5 phân hệ, **không hỏi mật khẩu ở Màn hình chính**.
- Khi vào từng phân hệ:
  - **Quản lý CRM**, **Xưởng Dịch vụ**, **Quản lý Kho**: đăng nhập bằng mật khẩu ban đầu **`123456`**, sau đó bấm nút **biểu tượng chìa khóa (🔑)** ở góc dưới sidebar của từng web để tự đổi mật khẩu riêng bất kỳ lúc nào (lưu thẳng vào Turso Cloud, tắt bật lại vẫn nhớ).
  - **Quản trị Nhân sự & Tuyển dụng**: dùng màn hình đăng nhập và mục đổi mật khẩu tài khoản sẵn có ở góc trên bên phải.
