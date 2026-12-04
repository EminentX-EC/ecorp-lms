# Quản trị — 04/12/2026

## Trạng thái triển khai

Mã nguồn và kiểm tra cục bộ hoàn tất. **Chưa áp dụng migration trên Supabase thật, chưa deploy Edge Function và chưa push bản frontend vào develop.** Bộ duyệt tự động đã từ chối lần áp dụng migration vì thay đổi phân quyền/RLS/nhân sự cần xác nhận triển khai riêng. Không chạy SQL qua đường khác để vượt chặn. Remote vẫn ở phiên bản trước; không được khẳng định chức năng đã dùng được trên Netlify.

Sau khi người dùng xác nhận: áp dụng `20261204035040_administration_permissions.sql` qua migration, deploy `manage-staff` với `verify_jwt=false` (handler tự xác minh Bearer bằng Auth getUser; SQL xác minh lại Admin đang hoạt động), chạy smoke test đọc và fixture rollback, kiểm security advisor, rồi push/deploy frontend cùng thay đổi schema. Không deploy frontend trước migration: loader dùng `account_context`. Không tạo tài khoản nhân sự thật để QA hoặc đổi quyền demo tùy tiện.

## UI và hành vi

`/admin/settings` chỉ Admin: hai tab Phân quyền/Tài khoản. Heading, tabs, tìm kiếm và thao tác chính cùng hàng khi đủ rộng; ba nhóm chức năng trong một bảng. Bảng, Inter, màu xanh, scrollbar, nút, grid shadow và sidebar width dùng chuẩn portal. Vai trò gồm Admin/QLCL/Teacher/CSKH/Student; quyền cá nhân mặc định không thành hàng cấu hình.

- QLCL và Teacher: chỉnh quyền mặc định theo vai trò, có lưu phiên bản chống ghi đè đồng thời.
- Admin toàn hệ thống, Student chỉ nghiệp vụ cá nhân mặc định, CSKH cố định DSHV + xem/tạo CSHV. Không cho bộ quyền hoặc quyền bổ sung mở rộng CSKH.
- Bảng gộp lớp, ghi danh, bảng điểm/chuyên cần, bài tập, thống kê, phiếu CSHV, phản hồi và nội dung/thông báo. Mở/đóng điểm danh, Unlock, Reset Homework, chấm/nhập điểm và công bố điểm có checkbox riêng. Không sửa điểm Lesson tính tự động; không sửa/xóa phiếu CSHV/phản hồi đã lưu.
- Sidebar cấp thêm quyền từng QLCL/Teacher, theo lớp/cơ sở đã phân công. Quyền thư viện có thể giới hạn một phiên bản khóa học. Đây là quyền cộng thêm, không phủ định quyền kế thừa. Để thu hồi quyền kế thừa phải đổi bộ quyền vai trò.
- Tài khoản: tìm tên/email, 30 dòng/trang, tạo/sửa thông tin, chức danh, phân công và trạng thái hoạt động. Teacher phân công lớp; QLCL phân công cơ sở; CSKH lớp hoặc cơ sở. Đổi Teacher sang chức danh khác phải bàn giao lớp đang dạy trước. Không tự đổi quyền/khóa chính tài khoản Admin đang thao tác.
- Tạo nhân sự hai bước: kiểm tra email, sau đó tạo hoặc xác nhận dùng tài khoản cũ. Mật khẩu nhân sự mới do Admin nhập, tối thiểu8 ký tự; không dùng mật khẩu mặc định học viên. Email cũ giữ mật khẩu, có kiểm tra phiên bản khi dùng lại. Không gửi email, không cung cấp reset mật khẩu người khác trong đợt này.
- Đổi phân công lớp dùng `class_teachers` làm nguồn của Teacher, `branch_managers` cho QLCL; không giữ bản sao cấp quyền lớp khiến giáo viên cũ vẫn truy cập được sau bàn giao. `staff_scopes` dùng cho CSKH.
- Khóa tài khoản chặn lần đọc/ghi tiếp theo ở app, RLS, RPC và Storage, kể cả JWT còn hạn. Auth vẫn có thể xác thực danh tính; app hiển thị tài khoản bị khóa. Không khẳng định thu hồi được dữ liệu đã tải xuống hoặc hủy toàn bộ JWT ở Auth.

## CSKH

`/care`, `/care/classes/[id]`, `/care/information` có shell/profile chung. Lớp chỉ hai tab Danh sách/CSHV, dùng lại RosterTable/CarePanel/CareTable/CareDialog và dữ liệu phiếu cũ. Snapshot riêng chỉ trả roster/class envelope; không trả điểm, câu trả lời, bài nộp, điểm danh, phản hồi. CSKH không có import/sửa HV, thông báo, bài tập, quản lý lớp, giảng dạy hoặc biên soạn. Account API/server action/RLS cùng chặn; không chỉ ẩn nút.

## Server và dữ liệu

Các bảng mới: staff_accounts, staff_scopes, permission_catalog, role_permissions, user_permission_grants. Cấu hình chỉ đọc trực tiếp; mutation qua guarded RPC, audit và khóa phiên bản. Cấp mặc định từ danh tính hiện có; giữ authoring_grants cũ bằng compatibility trigger. Không thay Student 72h/50%, điểm thi, học viên hay bài làm thật.

Public API invoker, triển khai có quyền cao nằm trong private. Guard riêng từng thao tác trước validation/business logic cũ; private legacy implementation không còn execute cho authenticated. Các hàm nhận actor tùy chọn để quản lý Auth chỉ service_role gọi được. Handler Edge lấy actor từ token đã xác minh, SQL kiểm lại Admin đang hoạt động trong transaction. Password không vào payload SQL/audit hoặc browser key. Tạo Auth và commit SQL là hai dịch vụ: nếu bước SQL lỗi, có thể retry theo email; không reset mật khẩu khi retry.

Chức năng chưa có editor (course.edit, lesson.write, exercise.write, content.publish, notice.broadcast) hiển thị chưa bấm được. Chấm bài/điểm thi có API cũ và được bảo vệ bằng quyền, nhưng không triển khai form Mid/Final mới trong đợt này.

## Kiểm tra thực tế

- Replay toàn bộ migration vào PostgreSQL17 tách biệt; toàn bộ21 SQL suites qua, fixture rollback. Suite Administration kiểm scope CSKH, dữ liệu trả về, cross-class, quyền bị thu hồi, stale revisions, account create/edit/reuse, bàn giao Teacher, quyền service-only, account lock và course-specific grants. Thêm assertion tên khóa JSON để UI/schema không lệch.
- 57 Node tests qua, gồm Edge handler mock: không Auth/create khi thiếu quyền, preview không tạo user, mật khẩu nhân sự từ input, email cũ cần xác nhận và không đổi password, SQL commit thất bại không báo thành công.
- Next webpack production build/TypeScript qua.
- Browser trên build production với Auth/API fixture cục bộ và SQL thật của DB tách biệt: Admin xem hai tab/5role, lưu và khôi phục quyền Teacher qua guarded RPC, popup thêm nhân sự kiểm email rồi hiện password; Teacher bị chặn `/admin/settings`; CSKH vào roster và dùng popup CSHV chung. Không tạo tài khoản Auth hoặc phiếu thật. Không có pageerror; giữ PortalShell khi đổi tab.
- Responsive320/390/768/1024/1440/1920 không tràn document; sidebar ở1920 rộng415px, dùng token portal. Bảng tự cuộn trong khung trên mobile.
- Trước triển khai, security advisor chỉ có phát hiện cũ: private.answer_keys/training_batches RLS không policy (deny by design) và leaked-password protection disabled. Chưa có post-migration advisor trên remote vì triển khai đang bị chặn.
