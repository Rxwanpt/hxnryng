# Hướng dẫn Public toàn bộ Hệ sinh thái Auto Đông Nam (24/7 + HTTPS)

## 1. Chi phí dự kiến & Cấu hình VPS khuyến nghị

| Hạng mục | Cấu hình / Nhà cung cấp gợi ý | Chi phí tham khảo |
|---|---|---|
| **VPS Linux (Ubuntu 22.04 / 24.04)** | **2 vCPU · 4 GB RAM · 40–60 GB NVMe SSD**<br>• Tại VN (mở nhanh nhất, chuyển khoản VNĐ): Vietnix, CloudFly, TinoHost, AZDIGI, VinaHost<br>• Quốc tế: Hetzner (Singapore) | **~150.000 – 250.000đ / tháng** |
| **Tên miền** | Dùng 5 subdomain miễn phí trên `autodongnam.vn` (nếu công ty đã có sẵn) hoặc mua mới `.com` / `.vn` | **0đ** *(hoặc ~250k–550k/năm nếu mua mới)* |
| **Chứng chỉ SSL/HTTPS** | Caddy tự cấp & tự gia hạn Let's Encrypt vĩnh viễn | **0đ** |
| **Tổng cộng** | Chạy 24/7, không ngủ, không giới hạn người dùng | **~150k – 250k / tháng** |

---

## 2. Bước 1 — Trỏ 5 bản ghi DNS về IP của VPS

Vào trang quản trị tên miền (ví dụ `autodongnam.vn` trên Cloudflare / Mắt Bão / PA Vietnam / Tenten), thêm **5 bản ghi loại `A`** cùng trỏ về địa chỉ IP của VPS vừa thuê:

| Loại | Tên (Host) | Giá trị | Kết quả |
|---|---|---|---|
| `A` | `hethong` | `<IP-VPS>` | `https://hethong.autodongnam.vn` (Màn hình chính) |
| `A` | `crm` | `<IP-VPS>` | `https://crm.autodongnam.vn` (CRM & Hotline) |
| `A` | `xuong` | `<IP-VPS>` | `https://xuong.autodongnam.vn` (Xưởng Dịch vụ) |
| `A` | `nhansu` | `<IP-VPS>` | `https://nhansu.autodongnam.vn` (Nhân sự & Tuyển dụng) |
| `A` | `kho` | `<IP-VPS>` | `https://kho.autodongnam.vn` (Quản lý Kho) |

*(Nếu dùng Cloudflare DNS, để tạm chế độ **DNS only — mây xám** để Caddy tự cấp SSL ngay lập tức, sau khi có HTTPS xanh có thể bật mây cam Full Strict nếu muốn.)*

---

## 3. Bước 2 — Đóng gói & tải lên VPS (từ máy Mac)

Mở Terminal trên máy Mac và chạy đúng 2 lệnh sau:

```bash
# 1. Đóng gói sạch mã nguồn + snapshot 4 database SQLite (~10–15 MB)
bash "/Users/tuelinh/Desktop/Đông Nam/deploy/pack-for-vps.sh"

# 2. Tải gói lên VPS (thay <IP-VPS> bằng IP VPS của bạn)
scp "/Users/tuelinh/Desktop/Đông Nam/dong-nam-vps-bundle.tar.gz" root@<IP-VPS>:/root/
```

---

## 4. Bước 3 — Chạy 1 lệnh cài đặt trên VPS

Đăng nhập SSH vào VPS (`ssh root@<IP-VPS>`) rồi chạy:

```bash
tar -xzf /root/dong-nam-vps-bundle.tar.gz -C /root
sudo bash /root/dong-nam/deploy/install-vps.sh \
  --domain autodongnam.vn \
  --password 'DatMatKhauManhCuaCongTy@2026'
```

Script sẽ tự động làm toàn bộ trong khoảng 3–5 phút:
1. Cài Node.js 22, Python 3, Caddy (HTTPS tự động) và tường lửa UFW (chỉ mở cổng `22`, `80`, `443`).
2. Cài thư viện và build production cho cả 5 web.
3. Tạo 5 dịch vụ `systemd` chạy 24/7, tự bật lại khi VPS khởi động lại.
4. Cấu hình đăng nhập 1 lần (`DONGNAM_COOKIE_DOMAIN=.autodongnam.vn`): chỉ cần nhập mật khẩu tại `https://hethong.autodongnam.vn` là mở luôn **CRM**, **Xưởng Dịch vụ** và **Quản lý Kho** *(riêng **Nhân sự & Tuyển dụng** giữ nguyên màn hình đăng nhập công ty riêng)*.
5. Thiết lập lịch **tự động sao lưu cả 4 database mỗi đêm lúc 02:00 sáng** vào `/opt/dong-nam/backups/` (giữ 14 ngày gần nhất).

---

## 5. Quản trị hằng ngày trên VPS

- **Đổi mật khẩu truy cập chung:**
  Sửa dòng `DONGNAM_ACCESS_PASSWORD=...` trong `/opt/dong-nam/.env`, rồi chạy:
  ```bash
  sudo systemctl restart dongnam-portal dongnam-crm dongnam-xuong dongnam-kho
  ```
  *(Toàn bộ phiên đăng nhập cũ sẽ tự động bị vô hiệu hóa ngay lập tức).*
- **Kiểm tra trạng thái 5 dịch vụ:**
  ```bash
  sudo systemctl status dongnam-portal dongnam-crm dongnam-xuong dongnam-nhansu dongnam-kho --no-pager
  ```
- **Sao lưu dữ liệu thủ công bất kỳ lúc nào:**
  ```bash
  sudo bash /opt/dong-nam/deploy/backup-dbs.sh
  ```
