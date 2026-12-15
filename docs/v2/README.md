# ECORP LMS V2

Dashboard giáo viên. [Desktop](dashboard-desktop.png) · [Điện thoại](dashboard-mobile.png)

Chạy từ thư mục `v2` với Node 24, `npm ci` rồi `npm run dev`. Kiểm tra bằng `npm run build` và `npm run preview`. Cần checkout cả repo để dùng chung model báo cáo và ảnh thương hiệu.

- `/demo` mở báo cáo minh họa cố định với ba lớp. Thông báo ở đây là dữ liệu mẫu.
- `/login` là màn hình đăng nhập chung. Sau khi xác thực, V2 dùng vai trò trong `account_context` để mở trang của học viên (`/`), giáo viên (`/teacher`), QLCL (`/teacher/classes`), Admin (`/admin`) hoặc CSKH (`/care`). Các vai trò ngoài giáo viên sử dụng màn hình hiện có từ develop trong lúc chuyển sang V2.
- Dashboard giáo viên ở `/teacher`. Báo cáo dùng account_context, profiles và teacher_dashboard_report theo quyền phiên đăng nhập. Chưa có nguồn thông báo chung cho giáo viên trong V1 ngoài dữ liệu mẫu.
- `/teacher/classes` có chế độ thẻ và [danh sách](teacher-report.png). Báo cáo các lớp đang dạy và Tổng quan từng lớp dùng cùng nguồn, bộ lọc kỳ và cách tính với Dashboard. [Chi tiết lớp](teacher-class.png) · [Điện thoại](teacher-class-mobile.png)
- Đối chiếu cùng mã lớp ở Tuần này, Tuần trước và Tháng này trên cả ba màn hình. Mở rộng từng hàng để so sánh chi tiết buổi. Thử thu hẹp danh sách theo lộ trình và kiểm tra tổng chăm sóc, thưởng, biểu đồ chỉ tính các lớp đang hiển thị.
- Các tab lớp học, Key Answers, thông báo và hồ sơ dùng điều hướng trong ứng dụng. Menu Đào tạo hiện theo quyền course.view. Thông báo lớp dùng class_notices. Thông báo chung minh họa có nhãn [Mẫu].
- Netlify dùng netlify.toml ở gốc repo. Bật branch deploy cho test2. Dùng VITE_SUPABASE_URL và VITE_SUPABASE_PUBLISHABLE_KEY hoặc hai biến NEXT_PUBLIC_SUPABASE_URL và NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY hiện có. Chỉ sử dụng khóa công khai. Build lại sau khi đổi biến môi trường.
- Netlify Functions cần đọc cùng hai biến Supabase ở runtime để chuyển yêu cầu ghi danh tới enroll-students và kiểm tra quyền nhập Word. Nhập theo mẫu Word chỉ cần quyền biên soạn. Để phân tích Word tự do và sửa bằng AI, cấu hình ECORP_AI_ENDPOINT (HTTPS, Chat Completions), ECORP_AI_KEY và ECORP_AI_MODEL riêng cho Functions. [Quy ước Word](word.md). Giữ khóa AI ở máy chủ.
