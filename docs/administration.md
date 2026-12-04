# Quản trị — 04/12/2026

## Căn ô quyền / nhập hàng loạt / mật khẩu — cập nhật04/12/2026

Checkbox nằm trong flex cell căn giữa cả hai chiều, không phụ thuộc display/margin của input dùng chung; hàng thao tác đặc thù có gap8px. Không đổi quyền hoặc hình học cột. Đo20checkbox thực tế lệch tâm≤0.5px.

Tài khoản có Nhập hàng loạt: file mẫu XLSX/CSV5cột Họ và tên, Năm sinh, Giới tính, Số điện thoại, Email; dùng chung bộ đọc/chuẩn hóa file với nhập học viên. Tối đa100người/1MB; validate email trùng, năm sinh, giới tính, họ tên. Chọn chung Teacher/QLCL/CSKH, QLCL bắt buộc cơ sở, CSKH có lớp/cơ sở. Teacher phân công lớp riêng sau khi nhập, tránh gán nhiều giáo viên vào cùng lớp. Admin vẫn thêm riêng ở popup thông thường.

Preview không ghi dữ liệu; nhập từng nhóm5 có tiến trình/kết quả từng dòng. Existing profile báo đã có và **không sửa profile/chức danh/phạm vi/password**. Nhập một người vẫn có xác nhận cập nhật tài khoản cũ như trước. Retry dựa vào email, không tạo lại hoặc reset mật khẩu; Auth-only identity sau SQL lỗi có thể hoàn tất hồ sơ ở lần thử lại. Khóa/phân quyền được kiểm lại tại server cho mỗi chunk và mỗi commit.

User chốt **mật khẩu mặc định123456** cho nhân sự mới ở cả nhập riêng và hàng loạt, thay quyết định nhập password≥8 trước đó. Password gán trong Edge, không từ client, không hiện field/popup hoặc ghi audit. Không đổi password người đã có.

Edge manage-staff v2 ACTIVE, SHA256 d9be5d3e22816dad1a340b5271dd43ac04356bb2c09b298fe0702d301b62f529; không thêm migration. Build/TypeScript và62Node tests qua (gồm bulk Auth/permission/role rejection, preview, duplicate, default password, skip existing và Auth-only retry). Browser production build nối Supabase thật: căncheckbox, template Excel/phone format, CSV mới+cũ preview, popup riêng khôngpassword, responsive320–1920, dialog320–1440 và khôngpageerror. Không tạo nhân sự thật khi QA. Netlify chưa được xác nhận do outbound domain vẫn bị chặn.

## Trạng thái triển khai

Người dùng đã xác nhận triển khai ngày04/12/2026. Migration `administration_permissions` đã áp dụng trên Supabase, phiên bản remote `20261204090019` (file local `20261204035040_administration_permissions.sql`). Edge `manage-staff` phiên bản1 ACTIVE, SHA256 c5a4a0ab79088b7ad3f0487071fb8bbfeed77c49b9e4f2e278abba0c14157d46. Handler tự xác minh Bearer bằng Auth getUser, SQL kiểm tra lại Admin đang hoạt động; verify_jwt=false có chủ đích.

SQL Administration trên database thật qua, toàn bộ fixture rollback; xác nhận không còn fixture và vẫn2Admin/5lớp. Security advisor không có phát hiện mới. Browser build production kết nối Supabase thật: Admin đọc9tài khoản, chuyển5vai trò/2tab, popup kiểm email nhận đúng tài khoản giáo viên cũ (không tạo/reset), Teacher Dashboard hoạt động và bị chặn Quản trị, Student Dashboard hoạt động; responsive320–1920 không tràn, không pageerror. Không đổi quyền hay tạo nhân sự thật để QA.

Mã nguồn frontend đã push thành công nhánh develop, xác nhận bằng git ls-remote (mốc ea3a8ed gồm f495530). Chưa xác nhận Netlify build/deploy: request tới develop--lms-ecorp.netlify.app đang bị outbound proxy trả403 CONNECT, khác với lỗi HTTP của chính ứng dụng. Không khẳng định đã kiểm tra browser trên Netlify.

## UI và hành vi

`/admin/settings` chỉ Admin: hai tab Phân quyền/Tài khoản. Heading, tabs, tìm kiếm và thao tác chính cùng hàng khi đủ rộng; ba nhóm chức năng trong một bảng. Bảng, Inter, màu xanh, scrollbar, nút, grid shadow và sidebar width dùng chuẩn portal. Vai trò gồm Admin/QLCL/Teacher/CSKH/Student; quyền cá nhân mặc định không thành hàng cấu hình.

- QLCL và Teacher: chỉnh quyền mặc định theo vai trò, có lưu phiên bản chống ghi đè đồng thời.
- Admin toàn hệ thống, Student chỉ nghiệp vụ cá nhân mặc định, CSKH cố định DSHV + xem/tạo CSHV. Không cho bộ quyền hoặc quyền bổ sung mở rộng CSKH.
- Bảng gộp lớp, ghi danh, bảng điểm/chuyên cần, bài tập, thống kê, phiếu CSHV, phản hồi và nội dung/thông báo. Mở/đóng điểm danh, Unlock, Reset Homework, chấm/nhập điểm và công bố điểm có checkbox riêng. Không sửa điểm Lesson tính tự động; không sửa/xóa phiếu CSHV/phản hồi đã lưu.
- Sidebar cấp thêm quyền từng QLCL/Teacher, theo lớp/cơ sở đã phân công. Quyền thư viện có thể giới hạn một phiên bản khóa học. Đây là quyền cộng thêm, không phủ định quyền kế thừa. Để thu hồi quyền kế thừa phải đổi bộ quyền vai trò.
- Tài khoản: tìm tên/email, 30 dòng/trang, tạo/sửa thông tin, chức danh, phân công và trạng thái hoạt động. Teacher phân công lớp; QLCL phân công cơ sở; CSKH lớp hoặc cơ sở. Đổi Teacher sang chức danh khác phải bàn giao lớp đang dạy trước. Không tự đổi quyền/khóa chính tài khoản Admin đang thao tác.
- Tạo nhân sự hai bước: kiểm tra email, sau đó tạo hoặc xác nhận dùng tài khoản cũ. Mật khẩu nhân sự mới mặc định123456 theo quyết định mới nhất; không có field password trong popup. Email cũ giữ mật khẩu, có kiểm tra phiên bản khi dùng lại. Không gửi email, không cung cấp reset mật khẩu người khác trong đợt này.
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
- Trước triển khai, security advisor chỉ có phát hiện cũ: private.answer_keys/training_batches RLS không policy (deny by design) và leaked-password protection disabled. Post-migration advisor trên remote cũng chỉ có ba phát hiện cũ này.
