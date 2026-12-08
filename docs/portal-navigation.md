# Khung giao diện và điều hướng ECORP LMS

- Layout chung giữ sidebar, header và vùng tài khoản khi chuyển trang. Dashboard dùng banner lớn, các trang con dùng topbar gọn. Nội dung hiện tại vẫn nhìn thấy trong lúc máy chủ chuẩn bị nội dung tiếp theo.
- Các vai trò dùng Inter, nền menu xanh ECORP và cùng quy tắc chiều rộng sidebar phải `clamp(280px, 25%, 420px)`. Chế độ thu gọn do người dùng chọn được giữ giữa các trang. Vào màn làm bài hoặc xem đáp án tự thu menu. Khi rời màn đó, ứng dụng khôi phục trạng thái trước khi vào.
- `PortalLink` dùng Next Link và chỉ tải trước khi rê chuột đủ lâu hoặc dùng bàn phím lấy nét. Đường dẫn có `prefetch={false}` giữ nguyên quy tắc, gồm trang đáp án. Tab lớp tải khi được chọn và giữ kết quả đã mở đến lúc dữ liệu liên quan được cập nhật. Các phím mũi tên chuyển vị trí lấy nét, Enter hoặc Space mới mở tab.
- Tailwind CSS dùng cho các tiện ích chung, gồm đường dẫn bỏ qua menu bằng bàn phím. `portal-standards.css` giữ token màu, cỡ chữ và khoảng cách. `portal-motion.css` dùng mẫu Highlight của Animate UI cho menu và CSS gốc cho popup, cùng thiết lập giảm chuyển động của hệ điều hành. Ứng dụng không có phụ thuộc Animate UI hoặc Motion chạy trong trình duyệt.
- Proxy làm mới cookie phiên. Các trang và thao tác bảo vệ tiếp tục xác thực người dùng phía máy chủ và áp dụng RLS. Kết quả xác thực chỉ chia sẻ trong cùng request. Quyền mở menu Đào tạo lấy từ ngữ cảnh quyền đã đọc cho request đó.
- Danh sách khóa và trang đọc bài chỉ lấy dữ liệu cần hiển thị. Hồ sơ nhân sự dùng bộ dữ liệu gọn hơn Dashboard. Dashboard giáo viên không đọc nội dung câu trả lời, đề bài và bảng điểm đã công bố khi các phần đó không xuất hiện. CSS chuyên cần, nút bài tập và bố cục chi tiết lớp được nạp ở các màn dùng chúng.

## Kiểm tra ngày 8/12/2026

- `npm run typecheck`, `npm run build:netlify` và `node --test tests/*.test.mjs` với 68 test.
- Chromium chạy bản production local và đăng nhập Supabase bằng tài khoản mẫu Admin, QLCL, Giáo viên và Học viên. Đo ở các chiều rộng từ 320 đến 1920px. Các luồng điều hướng đã chạy giữ nguyên node sidebar, node header và không phát sinh request tải tài liệu HTML sau đăng nhập.
- Với lớp giáo viên, số request tự chạy khi đứng tại Tổng quan giảm từ 2 còn 0. Lần đầu mở một tab gọi 1 request, quay lại tab đã xem dùng nội dung hiện có. Kiểm tra cả sáu tab, xem đáp án, đọc bài, bài tập và nút Back/Forward.
- Độ trễ máy chủ vẫn phụ thuộc phiên đăng nhập, dữ liệu và mạng. Số đo trên là ở local. Kết nối đến Netlify preview trả 403 qua proxy của môi trường nên chưa xác minh phiên bản đang chạy trên Netlify.
