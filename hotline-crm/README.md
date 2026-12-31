# Auto Đông Nam CRM — Quản lý Khách hàng, Dịch vụ & Địa bàn Tiềm năng

Hệ thống Web B2B Enterprise CRM cho **Auto Đông Nam** quản lý **5.901 hồ sơ xe/khách hàng**, lịch sử chăm sóc định kỳ, phân tích địa bàn tiềm năng (Ma trận Quadrant & 3 Xưởng Hà Nội `T6 ML`, `T6 CM`, `T6 NH`), theo dõi Ticket phản hồi sau bảo dưỡng và Import/Export Excel thông minh.

## Kiến trúc & Giao diện
- **Phong cách UI:** B2B Enterprise SaaS tối giản (Neutral-First `#F8FAFC` / `#FFFFFF` / `#E2E8F0`, Primary Accent `#2563EB`), font chữ Tiếng Việt **Be Vietnam Pro** tự đóng gói kèm căn thẳng cột số `tabular-nums`.
- **Phân hệ chính:**
  - `Tổng quan` (`/`): 5 thẻ KPI, Widget điểm nóng Địa bàn tiềm năng, 4 biểu đồ Recharts và danh sách nhắc việc.
  - `Địa bàn tiềm năng` (`/territories`): Chấm điểm tiềm năng `0–100`, xem theo Tỉnh/TP, Tuyến `T1`–`T7`, Quận/Huyện và đối sánh 3 Xưởng Hà Nội; biểu đồ Ma trận Quadrant, Top 15 Stacked Bar, quét từ khóa mặt hàng chở và xuất Excel danh sách chiến dịch.
  - `Khách hàng` (`/customers`): Bảng 7 cột gọn không tràn ngang trên Laptop `1366x768`, Popover bộ lọc nâng cao & tùy chỉnh cột, Drawer chi tiết trượt phải 3 tab (`Thông tin xe & HĐ` | `Lịch sử chăm sóc` | `Phản hồi sau BD`).
  - `Phản hồi sau BD` (`/feedbacks`): Kanban 4 cột & Danh sách, cảnh báo phiếu quá hạn >3 ngày.
  - `Tuyến & Xưởng HN` (`/routes`) & `Import / Export` (`/excel`).
- **Cơ sở dữ liệu:** SQLite (`prisma/dev.db`) + Prisma ORM.

## Cách khởi chạy

```bash
./dev.sh
```

Mở trình duyệt tại: **http://localhost:3005**
