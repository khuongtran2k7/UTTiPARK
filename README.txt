====================================================
UTT iPARK - HỆ THỐNG QUẢN LÝ BÃI ĐỖ XE THÔNG MINH
Phiên bản đầy đủ theo tài liệu Danh sách chức năng (CN-01 → CN-14)
====================================================

1. CÁCH CHẠY DEMO
- Giải nén toàn bộ thư mục và mở file `index.html` (Trang giới thiệu) hoặc `login.html` (Đăng nhập) bằng trình duyệt.
- Không cần cài đặt backend hay database; toàn bộ dữ liệu đồng bộ trực tiếp qua localStorage (`utt_ipark_db_v1`).
- Có thể khôi phục dữ liệu mẫu bất kỳ lúc nào tại: Cài đặt (settings.html) → Thông số bãi đỗ → Khôi phục dữ liệu mẫu.

2. TÀI KHOẢN DEMO (CN-03)
- Admin (toàn quyền CN-01 → CN-14):
  Email / Mã: admin@utt.edu.vn (hoặc AD001) | Mật khẩu: admin123
- Vận hành / Bảo vệ (CN-01, 02, 04→11 ca hiện tại, 13, 14):
  Email / Mã: baove@utt.edu.vn (hoặc BV001) | Mật khẩu: baove123
- Sinh viên (CN-01, 05 xem sơ đồ, 13 cổng cá nhân, 14 hướng dẫn & góp ý):
  Email / Mã: 76DCHT2201 (hoặc thang.kd@utt.edu.vn) | Mật khẩu: 123456

3. ÁNH XẠ CHỨC NĂNG ↔ FILE
- CN-01. Trang chủ & Tổng quan        -> dashboard.html (+ index.html trang giới thiệu)
- CN-02. Tiện ích giao diện chung      -> app-core.js + index.css (Tìm kiếm toàn cục, Dark Mode, Thông báo, Tài khoản)
- CN-03. Đăng nhập & Phân quyền        -> login.html + app-core.js + tab Tài khoản trong settings.html
- CN-04. Quản lý xe vào / ra (RFID)    -> checkin-checkout.html
- CN-05. Sơ đồ bãi đỗ & Tìm chỗ trống  -> map.html
- CN-06. Lịch sử gửi xe & Nhật ký      -> history.html
- CN-07. Thanh toán & Biên lai điện tử -> payments.html
- CN-08. Đăng ký & Quản lý vé tháng    -> tickets.html
- CN-09. Quản lý phương tiện & Chủ xe  -> vehicles.html (gồm Danh sách đen)
- CN-10. Xử lý sự cố & Cảnh báo        -> incidents.html
- CN-11. Thống kê, Biểu đồ & Doanh thu -> reports.html
- CN-12. Cấu hình hệ thống & Audit log -> settings.html
- CN-13. Cổng tiện ích cá nhân         -> portal.html
- CN-14. Hướng dẫn & Đánh giá          -> support.html

4. LƯU Ý KHI GHÉP SPRING BOOT + SQL
- Đổi các hàm `UTT.loadDB()` / `UTT.saveDB()` trong `app-core.js` sang gọi REST API (`/api/...`).
- Kiểm tra phân quyền RBAC và mật khẩu BCrypt ở phía backend (không tin role / userId từ client).
- Với `portal.html` và `support.html`, mọi dữ liệu gửi từ nhiều thiết bị cần lưu vào SQL server để Admin xem chung.
