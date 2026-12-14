# ECORP LMS V2

Bản duyệt Dashboard giáo viên. [Desktop](dashboard-desktop.png) · [Điện thoại](dashboard-mobile.png)

Chạy từ thư mục `v2` với Node 24, `npm ci` rồi `npm run dev`. Kiểm tra bằng `npm run build` và `npm run preview`. Cần checkout cả repo để dùng chung model báo cáo và ảnh thương hiệu.

- `/demo` mở báo cáo minh họa cố định với ba lớp. Thông báo ở đây là dữ liệu mẫu.
- `/teacher` và `/` cho đăng nhập giáo viên. Báo cáo dùng account_context, profiles và teacher_dashboard_report theo quyền phiên đăng nhập. Chưa có nguồn thông báo chung cho giáo viên trong V1 ngoài dữ liệu mẫu.
- Menu hiện di chuyển giữa các khu vực của Dashboard. Chọn kỳ, mở lớp và xem chi tiết buổi đều xử lý tại chỗ.
- Netlify dùng netlify.toml ở gốc repo. Bật branch deploy cho test2. Dùng VITE_SUPABASE_URL và VITE_SUPABASE_PUBLISHABLE_KEY hoặc hai biến NEXT_PUBLIC_SUPABASE_URL và NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY hiện có. Chỉ sử dụng khóa công khai. Build lại sau khi đổi biến môi trường.
