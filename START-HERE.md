# ECORP LMS — mở file này để tiếp tục dự án

Cập nhật: 11/11/2026, giờ Việt Nam. Đây là tài liệu bàn giao quyết định và trạng thái công việc, không phải bản xuất nguyên văn lịch sử chat.

## Claymorphism cho các grid lớn — 09/12/2026

Dashboard, lớp học, hồ sơ, thông báo, đào tạo và quản trị dùng chung nền sáng, bo 22 px, viền và bóng trong/ngoài từ `src/features/portal/grid-surfaces.css`. Trang làm bài của học viên, trang xem đáp án, trình soạn bài tập và phần nội dung tab Bài tập trong lớp giữ giao diện trước đó. Bảng và màu lộ trình dùng các token hiện hành. Dashboard học viên hiển thị claymorphism mặc định.

## Dashboard và Lớp học giáo viên — 08/12/2026

`/teacher` là Dashboard của giáo viên, với việc cần xử lý, ba kỳ báo cáo theo cùng mẫu bảng, tổng quan tháng và thông báo. Chi tiết buổi mở tại chỗ. `/teacher/classes` là danh sách lớp đang dạy / đã kết thúc, giữ thao tác nhanh, lịch, học viên cần chú ý và thông báo. Tổng quan từng lớp có chỉ số tuần của chính lớp đó. Giữ toàn bộ tab nghiệp vụ và sidebar thông tin lớp, lộ trình, thao tác nhanh, thông báo.

Kỳ tuần bắt đầu thứ Hai và kết thúc trước thứ Hai tiếp theo theo giờ Việt Nam. Buổi đã dạy dựa trên cửa sổ điểm danh đã kết thúc và hợp lệ, bỏ Vlog. Chuyên cần ở hàng lớp là trung bình số có mặt trên sĩ số theo từng buổi có dữ liệu. BTVN hiện tỷ lệ lượt đã nộp và điểm thang 10 trung bình của bài đã chấm. Ô trống hoặc chưa có kết quả dùng dấu gạch. KPI chăm sóc là 2 học viên khác nhau mỗi buổi đã dạy và ghi số lượt phiếu đã gắn vào buổi. Phiếu cũ ghi cùng ngày chỉ được đưa vào KPI khi xác định được duy nhất một buổi đã dạy của lớp trong ngày đó. Khung tháng và chỉ số tuần ở đầu trang đếm số phiếu giáo viên ghi theo ngày ghi nhận. Thưởng là 50.000 ₫ cho mỗi buổi đạt chuyên cần từ 80% và tỷ lệ câu đúng BTVN toàn lớp trên 80%; sử dụng dữ liệu hiện hành, chờ đủ dữ liệu bài trước khi xét. Không ghi giao dịch chi thưởng.

Migrations Supabase `20261208102952_teacher_dashboard` và `20261208103501_teacher_dashboard_feedback_scope` đã áp dụng. Kiểm tra `npm run build:netlify`, `node --test tests/*.test.mjs` (68 test) và SQL rollback `tests/teacher-dashboard.sql` đã qua. Chromium kiểm tra bản production với Giáo viên và Admin, từ 320 đến 1.920px, mở chi tiết buổi và phiếu chăm sóc, đủ tab và sidebar lớp, điều hướng không tải lại toàn trang. Chưa xác minh deploy trên Netlify.

## Việc để sau — Tài liệu, Hỗ trợ và Midterm/Final

Theo yêu cầu người dùng, tạm hoãn tạo kho Tài liệu, luồng gửi yêu cầu Hỗ trợ và chức năng nhập điểm Midterm/Final. Nhắc lại các mục này khi rà việc tồn hoặc chuẩn bị triển khai chính thức.

## Biểu mẫu nhân sự và cơ sở — 04/12/2026

Trong Quản trị, thêm/sửa và nhập hàng loạt chọn cơ sở có sẵn. Giáo viên được phân lớp trong Chỉnh sửa lớp học. Cơ sở của giáo viên là thông tin nhân sự và không cấp quyền truy cập lớp. Đã áp dụng migration `staff_branch_assignment` và Edge `manage-staff` v3.

Theo yêu cầu của người dùng, dùng UI UX Pro Max khi chỉnh giao diện và kiểm tra độ thẳng hàng của nhãn, ô nhập, bộ lọc, tiêu đề cột và dữ liệu trên desktop và mobile. Màn Quản trị dùng chung chiều cao input/select, gom ô tìm kiếm và nút tìm vào một cụm, cho email dài xuống dòng trong cột.

## Quản trị căn ô quyền / nhập nhân sự hàng loạt — 04/12/2026

User đổi mật khẩu nhân sự mới về mặc định123456 (không nhập/hiện trong popup), Supabase Edge gán ở server; tài khoản cũ không đổi password. Thay quyết định password≥8 trước đó. Căn checkbox giữa ô cả2chiều, đo≤0.5px; hàng tác vụ gap8.

Tab Tài khoản thêm Nhập hàng loạt XLSX/CSV có file mẫu5cột dùng chung parser học viên,100người/1MB, xem trước và nhập nhóm5 có kết quả từng dòng. Chọn chung Teacher/QLCL/CSKH và phạm vi; Teacher phân công lớp sau, Admin thêm riêng. Email đã có bỏ qua nguyên tài khoản; retry không tạo/reset trùng, có hồi phục Auth-only sau SQL lỗi. Popup một người vẫn cho xác nhận cập nhật email cũ như trước. Shared ScopePicker và CSS giữ UI đồng bộ.

Edge manage-staff v2 đã deploy, khôngmigration; build62Node/TypeScript qua, browser nối Supabase thật kiểm preview mới/cũ, Exceltemplate/phoneformat, CSV, ô căn giữa, responsive320–1920 và khôngpageerror; không tạo nhân sự thật để QA. Chi tiết docs/administration.md. Chưa xác nhận Netlify build.

## Quản trị / CSKH — 04/12/2026 — Supabase đã triển khai

Đã implement `/admin/settings`: hai tab Phân quyền/Tài khoản, 5 vai trò Admin/QLCL/Teacher/CSKH/Student; bảng3nhóm + quyền thao tác riêng và sidebar quyền bổ sung. Quản lý nhân sự/tài khoản/phạm vi/khóa có audit, revision và server enforcement. CSKH **chỉ** DSHV và xem/tạo phiếu CSHV trong lớp/cơ sở được phân công, dùng chung Teacher components, không kế thừa quyền giảng dạy. Nhân sự mới dùng mặc định123456 theo cập nhật mới nhất; email cũ xác nhận dùng lại, giữ password. Quyền cá nhân mặc định không đưa vào bảng. Editor chưa có thì disabled.

Người dùng xác nhận triển khai. Migration remote20261204090019 administration_permissions đã áp dụng; Edge manage-staff v1 ACTIVE. SQL rollback Administration trên database thật qua, không còn fixture,2Admin/5lớp giữ nguyên; advisor chỉ có findings cũ. Browser production build kết nốiSupabase thật: Admin2tab/5role/9accounts/kiểmemailcũ, TeacherDashboard/Admin-denied, StudentDashboard và responsive320–1920 qua, khôngpageerror. Không đổi quyền hoặc tạo nhân sự thật để QA.

Mã nguồn đã push develop và xác nhận remote ở mốc ea3a8ed (chứa f495530); chưa xác nhận Netlify deploy vì outbound proxy chặn CONNECT403 tới URL develop. Chi tiết: docs/administration.md. Trước đó buildwebpack57Node và21SQLsuites tách biệt đã qua. Lần chặn auto-review trước đã được user xác nhận, không còn chờ xác nhận triển khai Supabase.

## Chuyên cần / hướng thiết kế Phân quyền — 04/12/2026

Chuẩn hóa header Chuyên cần theo bảng chung: nền xanh #0c4fb3, chữ trắng kể cả nhãn Lesson/ngày; bỏ màu cũ trên component Chuyên cần. Dùng cùng CSS cho Admin/QLCL/Teacher.

User chọn hướng phân quyền gọn theo ảnh đầu: chỉ hai tab Phân quyền/Tài khoản, chọn vai trò Admin/QLCL/Teacher/Student; các nhóm nghiệp vụ nằm chung một bảng, ưu tiên gộp chức năng: Lớp học (lớp/học viên/bảng điểm/chuyên cần), CSHV, Nội dung & Thông báo. Quyền bổ sung từng tài khoản nằm ở sidebar. Title và filter cùng hàng khi đủ rộng. Các thao tác đặc thù vẫn cần thể hiện rõ, không cấp quyền sửa điểm Lesson hay sửa/xóa phiếu CSHV/phản hồi đã lưu. Đây là quyết định thiết kế, chưa triển khai màn phân quyền hoặc thay quyền thật.

## Bài học / Bài tập cùng hàng — 03/12/2026

Trong mỗi card Lesson, Bài học và Bài tập là hai nút cùng một hàng ở mọi breakpoint; bỏ chữ Biên soạn lặp trong card. Giữ icon, nhãn, số bài tập và trạng thái chưa bật editor; không đổi chức năng xóa hay số cột Lesson.

## Xóa Lesson và bố cục Đào tạo — 03/12/2026

Đào tạo có xóa từng Lesson, checkbox/chọn tất cả và xóa hàng loạt qua popup xác nhận chung. Desktop hai Lesson mỗi hàng; màn hẹp một hàng. Xóa mềm khỏi danh mục và kế hoạch lớp tạo mới, giữ nguyên số Lesson cùng toàn bộ dữ liệu lớp cũ. Không tự đổi số buổi/Vlog hay điểm của lớp đang chạy. Migration20261203120123 đã áp dụng; có khóa phiên bản khi tạo lớp/xóa, audit, retry an toàn và kiểm tra quyền biên soạn. SQL integration trên PostgreSQL17 tách biệt và database kết nối đều qua, toàn bộ fixture rollback. Chi tiết docs/training-course-builder.md.

## Bảng Lớp học theo tab như Dashboard — 03/12/2026

Dạng danh sách lớp đổi từ bảng dài hai tầng header sang bốn tab: Tình hình lớp / Chuyên cần & Bài tập / Chăm sóc học viên / Phản hồi. Dùng chung ReportTabs và CSS với báo cáo Cơ sở trên Dashboard, hỗ trợ phím mũi tên/Home/End. Mỗi tab giữ cột Lớp cố định, thao tác … và chỉ số tương ứng, một hàng header; chuyển tab tại client không gọi lại dữ liệu. Không đổi chế độ grid, quyền hay công thức. Quyết định này thay phần mô tả header hai tầng trong mục cũ.

## Đào tạo / tạo nhiều khóa học — 03/12/2026

Trang `/admin/training/assignments` nay là workspace Lộ trình → Khóa học → Lesson có Bài học/Bài tập riêng. Admin dùng được; QLCL/Teacher chỉ thấy menu và truy cập khi có authoring_grants. Không tự cấp quyền. Các nút soạn/thêm Lesson chưa bật.

Popup tạo1–20 khóa cùng lộ trình: tên, tổng buổi, cứ N buổi có1 Vlog, Vlog tối đa. Nhập0 là không Vlog. Có lịch chip trước khi lưu;25/3/4 sinh L3,L6,L9,L12. Lưu cả batch atomic, kiểm tra tên trùng/giới hạn, retry theo UUID, có audit. Khóa mới dùng standard-v1, không mở cấu hình điểm trong đợt này. Không sửa chính sách điểm hiện có.

Hai migration20261203091740 và20261203095517 đã áp dụng. Khóa mới có course_session_plans + curriculum_lessons; tạo lớp mới đọc kế hoạch trung tâm thay vì cần lớp mẫu trước đó. Lớp cũ không đổi.52 Node tests, SQL rollback và browser Admin/non-delegated Teacher/QLCL320–1440px qua; browser không tạo dữ liệu thật. Chi tiết docs/training-course-builder.md. Chưa xác nhận Netlify deploy.

## Thu gọn tab Bài tập trong lớp — 03/12/2026

Tab Bài tập dùng chung Teacher/Admin/QLCL bỏ tiêu đề lặp trong content và phần Bài nộp và chấm điểm phía dưới. Khung ngoài padding12px (mobile10px), card16px, bỏ margin đầu grid. Giữ nguyên Unlock/Preview, trạng thái bài và các tab khác. Thay đổi chỉ giao diện, không sửa điểm hay bài nộp.

## Lớp học dạng bảng / quản lý lớp / sidebar chung — 03/12/2026

Đã thay dạng danh sách bằng bảng QLCL với hai tầng header: Thông tin lớp / Học viên / Tiến độ / CSHV / Chuyên cần – Bài tập / Phản hồi. Cột Lớp cố định 220/160px, phần còn lại cuộn ngang; giữ bộ lọc và bổ sung Cơ sở. Chỉ số lớp tích lũy, báo cáo tháng vẫn ở Dashboard. Phân loại người chăm sóc và trạng thái xử lý chưa có dữ liệu nên hiện —; Mid/Final giữ trong lớp.

Popup tạo/sửa dùng chung: Cơ sở, Khóa, Mã lớp, Giáo viên, Ca học (14–16, 17:30–19:30, 19:30–21:30), Thứ (T2–T4–T6 hoặc T3–T5), Ngày bắt đầu. Mở từ đầu trang, thao tác nhanh, menu … trên card/hàng bảng/cạnh Thông tin lớp học. Admin quản lý toàn hệ thống, QLCL trong cơ sở; Teacher không có quyền tạo/sửa/xóa. Có kiểm tra phiên bản chỉnh sửa, lịch trùng, ghi audit. Khóa đổi khóa học khi đã có dữ liệu và khóa sửa lớp kết thúc. Sửa lịch chỉ đổi buổi tương lai chưa mở bài/chưa điểm danh. Xóa mềm giữ lịch sử và đóng phiên điểm danh đang mở.

Hai migration 20261203071136 và 20261203075916 đã áp dụng. teaching_staff giữ chức danh Giáo viên khi không còn lớp, không cấp thêm quyền lớp/soạn bài. Lớp mới lấy cấu trúc buổi đã thống nhất của phiên bản khóa và bài tập từ template trung tâm (vẫn khóa), không sao chép bài làm/điểm/điểm danh. Dropdown hiện có hai giáo viên đăng ký.

Sidebar Admin: Thêm lớp / Thông báo / Bài tập, dưới là Thông báo. Đào tạo mở danh mục bài tập chỉ đọc `/admin/training/assignments`, có preview thật; chưa thêm trình soạn bài. `sidebar-layout.css` dùng chung width clamp(280px,30%,420px), gap16, gutter28/14; xếp một cột dưới1110px. Đo ở1920px: Admin Dashboard/List/Detail, QLCL, Teacher, Student đều415px.

Build webpack và50 Node tests qua. SQL lifecycle/phân quyền/template/retry/revision/xóa mềm/đóng điểm danh và regression ClassOverview/AdminReport qua. Browser kiểm tra bốn vai trò, responsive320–1920, popup mở rồi hủy, bảng/catalog/shell/sidebar không tràn trang hay lỗi JavaScript. Không sửa dữ liệu lớp thật để QA. Security advisor không có phát hiện mới. Chi tiết: docs/class-management.md. Chưa xác nhận Netlify deploy.

## Nguồn thông báo theo tài khoản — 03/12/2026

KhônghardcodeTeachermọitinvàolớp. DBsnapshotnguồnngườigửi: Admin→ECORP,QLCL→AcademicDept,Teacher→Teacher (Adminưu tiên). Migration20261203064114đãápdụng: class_notices.sourcecheck/notnull,triggerInvokergánnguồntừroleDB,khôngcấpINSERT/UPDATEnguồnchoclient. Backfill2tincó1Admin→ECORP/1Teacher;futuregiữnguồnkhiđổichứcdanh.

PopupThôngbáotừ{sender};feed/nguồn/filter/linkđọctrựctiếpsourceDBvàgiữclassscope. TinECORP/QLCLgửitronglớpkhôngtựthànhbroadcast;thứtựmớinhất/max4/phạmvidashboardgiữnhưcũ. LegacylinkthôngbáolớpkhôngépsourceTeacher. SendinvalidatecảDashboardHV.

SQLrollback3role/spoof/snapshot/scopevàclass-noticeregressionqua;48Node/buildwebpackqua;browserAdmin/QLCL/Teacherheader,HVmixedfeed,Adminsourceclasslink/mobilequa,khôngpageerror/khônggửitinmớiđểQA. Advisorchỉfindingscũ. docs/notice-sender-identity.md. Chưa xácnhậnNetlifydeploy.

## Đồng bộ bảng toàn portal — 03/12/2026

Bộchuẩn `src/features/portal/table-system.css` dùngtokenchung +opt-in `portal-table`/`portal-table--named`/frame/card/toolbar. Áp dụngTeacher/QLCL/Admin Bảngđiểm/Danhsách/Chuyêncần/CSHV/importpreview,4tabreportAdmin,vàbảngđiểmDashboardHV. Headerxanh#0c4fb3/chữtrắng13w600;body13w400;tênHV/cơsở700;hàngxanh#edf4ff/xám#f7f8fa;header52,rowmin44,border12,scrollbarchung. Khôngđổibàilàm/worksheet.

Cộttên/cơsở220desktop/160narrow; BảngđiểmtáchNghỉ64/52nêncộtHọtênthậtkhớpChuyêncần/Danhsách/CSHV. Tabletoolbar40+gap12,padding16/14;đưaThêm/NhậpHVlêncùngheading,lọcCSHVcùngtoolbar. Header4tabthẳngx/yởdesktop;mobilewraptựnhiên. Tênsticky;grade/attendancecellheightđồngbộ;totalscollapsibletheocontainerwidthkhiítchỗ. HVcộtloạiđiểmcũng220/160;ởcontainerhẹptotalssangĐiểmtổnghợpcóthểmởgiốngTeacherđểkhôngchồngheader. Giữbadgerating12px,cellwarningđỏ,khôngsửađiểm/quyềndữliệu. Chitiết docs/table-ui.md.

Kiểmtra: buildwebpack+45Node qua. Browser4tabTeacher tại1920 đo cùngx406/y241.375,cột220,header52,font13/w600,tên700; hàngsplitgrade/attendancekhớp. SweepTeacher6viewport1920→320,Admin4tab+mobile390,HV4viewport+expandtotals qua,khôngtràn/pageerror,giữshell. Chưa xácnhậndeployNetlify.

## Banner Admin / Hồ sơ / chức danh — 03/12/2026

User sửa: sidebarDashboard thứtựChăm sóc→Phản hồi→Thông báo. Admin dùngHomeBanner lớn/backgroundchung, maincáchbanner12px; bỏtitleBáocáotìnhhìnhcơsở vàheadingphụđểgọn. STATDashboard25→28px,paddingdọc16→12; Student/Teacherkhôngđổicỡstat.

BậtHồsơAdmin `/admin/information` (chỉplatformadmin); linkAdmincũ `/teacher/information` chuyểnvềđây. SharedStaffProfile dùngcùngform/profileảnh/mậtkhẩu; QLCLvẫn `/teacher/information`. ManagementstatLớpđangchạy/HVđanghọc từlớpunarchived vàdistinctactiveHVtrongphạmvicóquyền; thayLớpđangdạybằngChămsóc&Điểmdanh cólink2tabtheotừnglớp,3lớp/trang. TeacherlifetimeTotalsvàStudentAttendancegiữnguyên.

ToànprofiledùngchungProfileIdentity/Personal; chức danh Admin/QLCL/Teacher/Họcviên lấyroleDBhiệncó(theothứtựưu tiên),hiệnởidentityvàdòngChứcdanh. Khôngtựnhậphaycấpthêmquyền/role. Responsiveprofile dùngcontainerwidth≤680px đểstackbottomcards, tránhtrànkhisidebarmởtrêntablet. Chi tiết docs/shared-profiles.md. KhôngSQLmigration/khôngđổidữliệuquyền.

Đã kiểmtra: buildwebpack +45Node qua; browserAdminDashboard6viewport1920→320, profile4role×5viewport1920/1024/768/390/320 qua, 50/50heighttopgridởdesktop, chức danh/mậtkhẩupopup/navigationgiữshell/sourceactualstats/khôngoverflow/pageerror. Chưa xácnhậndeployNetlify.

## Cân lại Admin / sidebar quản lý — 03/12/2026

User thay quyết định: bỏ hoàn toàn click cơ sở mở chi tiết. Dashboard chia2cột: trái heading/filter/stat/bảng; phải Thông báo/Chăm sóc/Phản hồi (chuyển2grid dưới lênsidebar). Bảng headerxanh#0c4fb3, rowsxanh/xám, tên cơ sở đậm/sticky, scrollbar chung; không giả nútclick ởrow. Giữ4tab + lọctháng/cơ sở, số25/title15.5/main13/phụ12; mobile sidebarxuống dưới, bảngcuộntrongkhung. Dùng UI UX Pro Max cài tại ~/.agents/skills/ui-ux-pro-max: targeted UX tablehandling/reflow/spacing + Next.js typography/layout guidance. Giữ Inter/palette/shadows chung.

NoticePanel dùng chung giữa DashboardAdmin và sidebarTeacherHome, feed cóquyền/sourcechip/tốiđa4 nhưcũ. Admin/QLCL ở trangLớp học chỉ cóThông báo, bỏLịchgiảngdạy/HVcầnchămsóc; giáo viên giữ2grid đó. Label quảnlý làLớpđanghoạtđộng, khôngMs/MrchoQLCL/Admin. Không đổi quyền/thốngkêSQL/dữliệu. Buildwebpack,44Node qua; browserAdmin/QLCL/GV,7viewport320–1920, tableheader/tabkeyboard/tháng/live-shell qua; khôngtràn/pageerror. Đây là quyết định thay đoạn drilldown ởghi chúAdmin bên dưới.

## Dashboard Admin — 03/12/2026

Đã build `/admin`, dùng PortalShell/topbar/sidebar/tab/grid/scrollbar chung. Admin đăng nhập qua `/` chuyển vào dashboard riêng; sidebar6mục, Hồ sơ/Đào tạo/Quản trị chưa build nên disabled. Lớp học và Thông báo dùng luồng hiện có. Không có chart số lớp theo cơ sở, xuất báo cáo hay link báo cáo chăm sóc/phản hồi. Click cơ sở mở chi tiết và vào lớp thật; đổi tab/cơ sở tại client, đổi tháng1server action giữ shell.

Dữ liệu thật qua admin_dashboard_report, kiểm Admin trong loader/action và private SQL helper, không lộ chi tiết HV/đáp án. % theo đúng công thức Excel và trung bình lớp→cơ sở→công ty. Sĩ số là lượt ghi danh hiện tại, chưa có snapshot roster theo tháng. `<4`/phân vai chăm sóc/đã xử lý/ghi chú chưa có nguồn thì—; không tự thay nghĩa. Chi tiết docs/admin-dashboard.md. Hai tài khoản platform_admins đã có: admin.ecorp.demo@example.com và tuannm.ecorp@gmail.com; không tạo/reset mật khẩu.

Migration20261203040131 đã áp dụng; SQLrollback trước/sau qua;44Node và buildwebpack qua. Không thay dữ liệu học viên/lớp thật để QA. Browser Admin đăng nhập đúngroute; đổi4tab/tháng11–12/chi tiết cơ sở/link lớp giữ sidebar;6viewport320–1920 khôngtràn, background3role giốngnhau; Teacher/HV vàoadmin404. Khôngpageerror. Chưa xác nhận deployNetlify.

## Trang khóa đang học — 03/12/2026

Banner khóa chỉgiữtên khóa, bỏLesson/giáo viên—/status ởbanner. SidebarThông tinlớp nối giáo viên phân công (teacherDisplayName chung Ms/Mr), bổsungNgàyhọc/Cahọc/Ngàybắtđầu theo classes.schedule_days/start_time/end_time/starts_on. Không suy từ bài học hayhardcodegiáo viên. Trang tải details vàcurriculum song song.

RPCstudent_class_details invoker giới hạn enrollment củangười đangđăngnhập; privatehelper địnhquyền chỉtrảfull_name/gender giáo viên củalớp, khôngmởRLSprofiles/phone/email. Migration20261202175324 đãápdụng; SQLrollback kiểmtra2lớp/scope/privacy/schedule qua, advisor khôngfindingmới. Không đổiphâncông giáo viên haylịchdạy. Buildwebpack qua; browser2HV xác nhậnS12049 Ms.LanAnh/T2-T4-T6/17:30-19:30 vàS12050 Mr.MinhKhoa/T3-T5/19:30-21:30, cùng30/11/2026; bannerchỉtênkhóa,1680/1024/390khôngtràn/khôngpageerror.

## Đẩy nội dung dưới banner lớn lên — 03/12/2026

CSS chung portal-standards.css giảm banner lớn184→164px desktop; màn≤1250 giảm min-height/padding-bottom12px (208→196,196→184,184→172). Nội dung của tất cả trangHomeBanner (HV Dashboard, GV Dashboard/Thông báo) lên20px desktop/12px tabletmobile. Không thay font/avatar/hình nền; không kéo bằng transform/negative margin; topbar nhỏ và khoảng cách20/16px vẫn giữ. Buildwebpack qua; browser2role,3route×6viewport1920→390 so vớiCSS cũ đo đúng20/12, khôngtràn/khôngchồngdate/avatar/motto, topbarlớp khôngđổi.

## Phạm vi tin Dashboard/Menu — 02/12/2026

DashboardHV trước đó chỉ đọc sampleNotices nên không thấy Teacher thật. Đã nối DashboardHV và menuHV vào loadNoticeFeed chung: gộpTeacher của các lớp có enrollment củaHV + nguồnECORP/AcademicDept toàn hệ thống, sortmới nhất; dashboard tốiđa4. TinTeacher trỏmenu?source=Teacher.

DashboardGV + menuThông báoGV chung CHỈ nguồnECORP/AcademicDept, không hiện filterTeacher. Chỉ khi từlớp mởmenu kèmclass=... mới choTeacher của đúnglớp, kiểm tra assignment/branch/admin trước khitải; RLS vẫn giữ. Sidebarlớp dùng cùngfeed theo lớp, không thêm tab. Feedcache chỉ trongrequest. BroadcastECORP/AcademicDept hiện vẫn là dữ liệu UI cósẵn, chưa buildauthoringphát tin hệthống tronglần này.

Build+42Node qua; browser2role với1tinTeacher đangcó xác nhậnHV Dashboard vàmenu cùngthấy đúngtin,GVgeneralẩnTeacher,GVclasscóTeacher, mobile390khôngtràn/khôngpageerror. Không ghi/xóa thông báo thật hoặc đổiSQL khiQA.

## Chỉ dùng menu Thông báo — 02/12/2026

User sửa quyết định: KHÔNG tạo tab Thông báo trong lớp. Đã bỏ tab/component, giữ popupTeacher trong quickaction. Tin xem ở menuThông báo cósourceTeacher; link từkhóa/sidebar vàURLcũ chuyển vềmenu với sourceTeacher/class. Nguồn + Tất cả/Chưa đọc/Đã đọc cùng1toolbar desktop, mobilewrap. BỏeyebrowKhông gianGV/HV/học tập trênheading chung/khóa/login; giữtopbarclearance20/16. Đây là quyết định mới thay ghi chú tabThông báo ở dưới. Không đổiRLS/schema/dữ liệu. Readstate vẫn sessionUI.

## Thông báo giáo viên / bài tập / ngày bắt đầu — 02/12/2026

Tab bài tập: card cao đều, title tối đa2dòng, metadata giữ chỗ,2nút cuối card thẳng hàng; Unlock/Unlocked xanh. TênHV trong bảng dùng700 (Danh sách/import/Bảng điểm/Chuyên cần/CSHV). Thông tin lớp có starts_on; S12049+S12050 cùng30/11/2026 theo xác nhận. FutureQLCL tạo lớp dùng field này, không đổi lịch sessions.

Quick action Chăm sóc→Thông báo: popup ECORP headerxanh/fieldnổi, nhập title/body. Table class_notices có RLS theo lớp, server trigger gán sender/time/class, chỉcan_teach gửi, thành viên đọc; không ghi giảsender, không gửi mail. UUID chốngtrùng khi retry. Tab Thông báo trong lớp + mục Thông báo chung của2role có filterTeacher; HV có linkThông báo lớp trong khóa. Sidebarlớp tối đa4tinmớinhất, bao gồmTeacher thật; mẫuECORP/AcademicDept vẫn giữ. Chưa làm lưu readstate trênDB; tốiđa200tin/lượt.38Node+SQLrollback+browserdesktop/mobile qua, không gửi thông báo thật khi QA. Migration20261202140608 đãápdụng. Chi tiết docs/class-teacher-notices.md.

## Tab lớp / nút điểm thi — 02/12/2026

Tab Danh sách học viên→Danh sách, Chăm sóc học viên→CSHV; bỏ Test và2grid Midterm/Final. Link cũ ?tab=tests về Bảng điểm. Cột Mid đổi Midterm; mỗi ô Midterm/Final có điểm hoặc— và icon bút24px disabled, có aria-label/tooltip; cùng nút ở bảng tổng hợp mobile. Chưa có popup hay ghi điểm mới, không đổi backend/công thức. Ring bài tập số16px,64px đường kính desktop, đảm bảo100% vừa lòng vòng tròn; giữ số25px ở các stat khác.

## Khoảng cách dưới topbar — 02/12/2026

Quy ước chung: nội dung dưới compact topbar luôn có khoảng trống20px desktop/16px mobile qua --portal-content-top-gap trong portal-standards.css; áp dụng cả main lẫn sidebar phải, không thêm margin riêng từng card. Dùng padding vùng main để không bị margin collapse.

## Topbar trang lớp — 02/12/2026

Thay banner116px của /teacher/classes/* bằng StableCompactHeader chung với trang bài tập (lời chào/tên/ngày/avatar). Dùng reference-inner/reference-supporting để nền/header đồng nhất; sidebar mở như cũ, chỉ bài tập tự thu gọn. Bỏ CSS banner thu gọn cũ, giữ density của card.

## Thu gọn trang lớp — 02/12/2026

Áp dụng UI UX Pro Max đã cài tại ~/.agents/skills/ui-ux-pro-max, tra UX reflow/spacing và stack Next.js. Trang /teacher/classes/* có scope teacher-class-workspace trong shell chung: banner116px desktop, avatar76px, card/padding/gap gọn, giữ title15.5/main13/phụ12/số25; không ép chiều cao hay giấu nội dung. Bỏ breakpoint1101–1279 ép overview thành1cột. CSS điều chỉnh tập trung class-density.css, không ảnh hưởng dashboard/Profile/bài tập. Chromium9viewport320→1920px không tràn,4card cân nhau, tab giữ sidebar; tại1920px bottom4card734px và sidebar997px, vừa viewport1920×1280 và1920×1080 với dữ liệu hiện tại. Danh sách nhiềuHV vẫn cuộn/phân trang tự nhiên. Không đổi dữ liệu/RPC.

## Tổng quan lớp giáo viên — 02/12/2026

Đã build theo ảnh duyệt: tab Tổng quan làm mặc định, strip biến động HV,4grid cân nhau Chuyên cần/Bài tập/Chăm sóc/Phản hồi, danh sách cần theo dõi6HV/trang; mobile chuyển từng thẻHV, giữ sidebar khi đổi tab. Font Inter title15.5/w700, main13, phụ12, số25. Đã sửa chữ quá to trong grid Tình hình bài tập cũ. Sidebar Lộ trình tách buổi dạy/Vlog. Không thêm quỹ lớp/ngày dự kiến/số buổi không điểm danh/luồng Test.

Số liệu thật qua một RPC theo lớp; migration20261202130017 đã áp dụng, không tải đáp án hay ghi lại điểm. ThiếuBT=chưa nộp sau72h hoặc đã làm chưa đạt, pending/open/locked không tính thiếu. Care không hài lòng đếm tối đa1lượt/phiếu; feedbackGV/ECORP tách riêng. Dùng Tổng ghi danh thay Ban đầu vì chưa có snapshot ban đầu; chênh lệch tách bảo lưu/rời lớp/đã học. Buổi dạy ghi nhận từ phiên điểm danh đã hết hạn, không suy từ ngày lịch; Vlog chưa có xác nhận hoàn thành nên hiện—. Tên người chăm sóc lấy snapshot, không đoán vai trò lịch sử.

Build/typecheck+34Node qua; SQL overview rollback (cả lớp trống/quyền) và teacher-tab regression qua. Browser1680→320px không tràn, cân grid, font đúng; fixture13HV kiểm tra phân trang/popup/action/mobile. Advisor không thêm finding. Skill UI UX Pro Max chưa có trong Cloud/catalog/thư mục đã tìm, đã thông báo và hỏi đường dẫn, không claim áp dụng. Chưa kiểm tra Netlify sau deploy. Chi tiết docs/teacher-class-overview.md.

## Thêm học viên / Excel-CSV / Email — 02/12/2026

Tab Danh sách học viên có popup Thêm học viên và Nhập danh sách: Họ và tên, Năm sinh, Giới tính, SĐT, Email; xem trước → xác nhận → kết quả. Email là định danh đối chiếu: chưa có tạo Auth tài khoản mặc định123456 (không ghi popup), đã có học viên vẫn nhận vào lớp mới và báo rõ; giữ nguyên password/hồ sơ cũ, đã ở lớp không tạo enrollment trùng/không tự kích hoạt lại trạng thái cũ. Tài khoản nhân sự/lớp archived bị chặn. Email thêm vào roster snapshot có quyền lớp. File mẫu xlsx+csv trong public/templates; giới hạn100dòng/1MB, kiểm tra từng dòng, trùng email trong file là lỗi nhưng trùng database vẫn được nhập. XLSX lazy-load, SĐT cột text; CSV UTF8 BOM. Thanh cuộn toàn bộ bảng lớp/import dùng chung thin xanh; roster có positioned scroller chống sr-only header làm tràn mobile.

Migration20261202043629+043838 đã áp dụng, Edge enroll-students đã deploy; caller getUser thật + SQL service-only helper kiểm tra quyền theo actor/lớp từng dòng. Không cần thêm Netlify secret, không lộ service key. Idempotency và unique enrollment chặn lặp, profile cũ không ghi đè. Đợi đóng popup kết quả mới refresh snapshot và invalidate navigation cache, tránh popup bị thay mất trước khi xem kết quả. Auth tạo user và enrollment là hai dịch vụ; lỗi giữa chừng có thể retry theo email an toàn.

Build webpack/typecheck +31Node qua; SQL roster rollback và3suite liên quan qua; browser production kiểm tra rosterEmail/previewExcel/trùng/sameScrollbar/mobile390; fixture kiểm tra luồng nhập thành công; Edge thật xác minh already_in_class/anon401, xóa đúng1ledger test afterward, không tạo account/enrollment thật. npm production audit0, advisor không thêm finding. Chưa kiểm tra Netlify sau deploy. Chi tiết docs/student-roster-import.md.

## Chuyển trang portal liền mạch — 02/12/2026

Không phải reload document: sidebar vốn đã nằm trong shared layout. Cảm giác ngắt do portal/loading.tsx thay content bằng skeleton và PortalLink tắt prefetch toàn bộ. Đã bỏ global loading boundary để giữ trang hiện tại đến khi trang mới đủ dữ liệu, shell/banner đổi cùng content; không chèn fade cho toàn app. PortalLink tải trước sau hover/focus/touch, giữ các handler/prefetch explicit của caller, không tải hết link đang nhìn thấy. next.config.ts staleTimes static30/dynamic0 giới hạn snapshot tải trước trong trình duyệt, không cache server dùng chung hay sửa auth/RLS; server mutation vẫn xác thực/revalidate như cũ. Thanh progress chờ180ms mới hiện để tránh chớp ở lượt nhanh. Áp dụng chung HV/GV.

Build webpack và25Node qua. Chromium production+Supabase thật kiểm tra cả2role: cố tình giữ request Dashboard để xác nhận Profile/DOM/sidebar vẫn nguyên, không skeleton; nhả request mới chuyển nội dung. Quay lại Profile khoảng63–64ms mẫu local, không request document; hover dùng cache đã có, focus link mới phát request prefetch; không pageerror. Không sửa dữ liệu hosted. Chưa kiểm tra Netlify sau deploy; thời gian local không đại diện cho mạng người dùng.

## Logo và thanh cuộn sidebar — 02/12/2026

CSS chung `portal-sidebar.css`: logo ở sidebar mở rộng thu10% (185→166.5px tại viewport kiểm tra), margin-top26→34px; giữ nguyên symbol khi thu gọn và logo đầy đủ khi hover mở. Họa tiết pseudo xoay trước đây làm sidebar HV tràn chiều cao, thay bằng background layers nằm trong box; không che nội dung bằng overflow hidden. Viewport cao≤650px giảm khoảng logo/menu (top30px/nav14px), giữ các nút50px đồng nhất. Build webpack qua; Chromium authenticated HV1366×768/1600×900/1280×720/1024×600 đều scrollHeight=clientHeight, nav không tràn, thu/mở/hover đúng; ở480px vẫn cuộn tới nút cuối được. Chưa kiểm tra Netlify sau deploy.

## Đồng bộ bài tập Giáo viên / Học viên — 02/12/2026

Preview giáo viên dùng chung AssignmentNavigation và `.assignment-player`/CSS workspace với học viên, bỏ khung tiêu đề cũ, trả lời ở footer; cùng khoảng cách portal bao ngoài để tránh padding riêng từng role. Loader server `assignment-data.ts` đọc cùng class assignment, template, câu hỏi theo position, khóa học và danh sách Lesson; các truy vấn độc lập chạy song song, cache chỉ trong request, không cache dữ liệu chung giữa người dùng. Mỗi route kiểm tra enrollment hoặc quyền lớp trước khi tải material. Tên Lesson lấy từ dữ liệu thay vì hardcode. Bài nộp/nháp/điểm của HV vẫn riêng; Preview chỉ kiểm tra đúng/sai và không ghi điểm. Danh sách bài học GV dẫn tới Preview của bài thật, bài chưa có disabled; Nội dung bài học của GV chưa có route nên disabled, không dẫn nhầm route HV. Build+25Node qua; browser đủ31câu Preview/check/retry, không nháp/điểm, chặn HV, khung bài cùng kích thước/top141px hai role, mobile390 không tràn và không pageerror. Chưa kiểm tra Netlify sau deploy.

## Điểm danh học viên, Lesson 0/1 và Reset Homework — 02/12/2026

Đã triển khai toàn bộ chốt mới: Profile lớp đang học lên đầu, lớp kết thúc/archived không vào được từ danh sách. Popup điểm danh ECORP bắt buộc hai cảm nhận buổi trước (giáo viên / ECORP), Đạt / Hài lòng / Không hài lòng; lưu một lần cùng điểm danh trong phiên3h, xem lại đầy đủ read-only với nút Đã điểm danh. Vlog miễn. GV bấm ✓ trong Chuyên cần xem phản hồi; không hài lòng có chấm cam. Quyền phản hồi này được chốt riêng, không mở rộng sang private feedback khác.

72h chỉ đánh dấu chưa làm, KHÔNG chặn nộp muộn. Cột L1/L2/L3… là0/1, KHÔNG thêm cột HW0/1: đủ bài và đúng≥50% SỐ CÂU thành1 kể cả nộp muộn; quá72h chưa nộp thành0; chờ chấm vẫnnull. Lesson nhiều bài phải giải quyết đủ tất cả. Điểm thô/thang10 và công thức tổng kết vẫn riêng. Bấm ô L → Reset Homework → xác nhận; lưu lịch sử bài cũ/đáp án/điểm/người reset, xóa lượt hiện hành, mở lượt mới, không reset lặp nhầm bài mới. Nháp trên thiết bị được tách theo reset ID.

Trang bài tập bỏ khung/title/count/deadline lớn; breadcrumb + Nội dung bài học / Exercises / Danh sách bài học gọn trên cùng, trạng thái trả lời ở cuối. Không áp nút nổi lên đáp án. Reset chỉ tải lại snapshot Bảng điểm/Bài tập, giữ shell/tab khác. Ba migration20261202031538/033724/034026 đã áp dụng và khớp hosted history. Build webpack,25Node,11SQL rollback qua; browser production local đọc Supabase thật + fixture mutation/mobile390 qua, không ghi dữ liệu test hosted. Advisor không thêm finding. Chưa xác minh deployment Netlify của bản này. Chi tiết: docs/student-attendance-and-homework.md. Các ghi chú cũ bên dưới về cấm nộp muộn/UI điểm danh chưa làm đã được thay thế.

## Hai nút bài tập responsive — 02/12/2026

Unlock/Unlocked + Preview luôn cùng1 hàng bằng grid2cột minmax(0,1fr), gap8px, desktop nút36px/font11.5px/icon14px. Mobile≤750px ẩn chữ, chỉ2icon trong nút44×44 tròn; giữ aria-label/title cho trạng thái khóa/Preview. Card chưa có assignment hiển thị cả2 nút disabled. Không thay luồng mở bài/preview. CSS trong assignment-preview.css; nhãn trong AssignmentUnlock và ClassPanel.

Build webpack qua; Chromium authenticated kiểm tra12viewport320–1600: mọi cặp cùng hàng/cùng cao, mobile2icon44px, không tràn ngang.

## GV làm thử bài tập bằng Preview — 01/12/2026

Tab Bài tập lớp thêm nút Preview cam cạnh Unlock, chỉ với assignment có thật. Route /teacher/assignments/[id]/preview dùng chung worksheet31câu với HV, banner compact/sidebar thu khi vào bài như HV. Có Check answers/Review answers/Try again, không lưu nháp preview, không submit/grade/recalculate. Reading20câu kiểm tra đúng/sai tại backend; Listening10+Writing1 hiện chấm thủ công nên hiển thị Tự đánh giá, không bịa đáp án. Generic questions dùng QuestionFields chung với HV, preview ẩn điểm.

Migration20261201164820_teacher_assignment_preview đã áp dụng: RPC read-only STABLE, private guarded helper đọc key + public invokerwrapper, auth/can_teach scope, validate payload/question/options, trả bool/null không key/score. Không đổi RLS học viên/chính sách72h. docs/teacher-assignment-preview.md mô tả đầy đủ. Build+24Node qua; SQLrollback hosted kiểm tra quyền và không tạo submission/điểm qua; browser làm trọn31câu/retry/mobile và chặn HV/GVngoàilớp. Không thêm advisorfinding.

## Căn bảng chăm sóc — 01/12/2026

Care table dùng13px cho header/nội dung, đồng bộ bảng lớp; rating badge giữ12px. Ô căn giữa theo chiều dọc, padding12px14px, line-height1.45. Tên HV/người chăm sóc/góp ý căn trái; lần/ngày/5rating căn giữa đồng nhất header/body. Giữ sticky tên, cuộn ngang và hàng xanh/xám. Build webpack qua; Chromium fixture với2 bản ghi giả lập xác nhận cỡ chữ/center/padding/sticky/mobile390 không tràn, không ghi dữ liệu hosted.

## QUY ƯỚC MÀU LỘ TRÌNH CHỐT LẠI — 01/12/2026

IELTS = XANH DƯƠNG NHẠT; Giao tiếp = XANH LÁ NHẠT; TOEIC = ĐỎ NHẠT. Đây là sửa nhầm của người dùng, thay thế toàn bộ các ghi chú cũ về IELTS xanh lá / TOEIC tím. Token chuẩn duy nhất: src/features/portal/track-colors.css, dùng chung HV/GV và vai trò tương lai. Áp dụng Dashboard, Profile, nhãn lộ trình, icon, tiến độ, catalog/cover; không suy màu từ tên level hoặc trạng thái học. AGENTS.md ghi quy tắc để tiếp tục dự án trên thiết bị khác. Build webpack qua; browser kiểm tra chính xác cả3 surface/icon palette và Dashboard=Profile, không tràn ở desktop/tablet/mobile.

## Tinh gọn nhãn và hàng lớp trong Profile — 01/12/2026

Hai ô tổng đổi nhãn thành Tổng lớp dạy / Tổng học viên; title15.5px desktop, số64px desktop/52px màn nhỏ. Giữ nguyên cách tính tổng và layout50/50. Hàng lớp GV có icon Layers trước lộ trình và Users trước số học viên, padding14px, details gap6px, line-height1.4, không thay màu lộ trình. Dấu phân cách lộ trình/khóa/lớp dùng | thống nhất ở hồ sơ HV/GV và header bài tập; mũi tên hành động điều hướng vẫn là mũi tên. Build webpack qua; browser desktop/mobile kiểm tra nhãn/số/icon/separator và không tràn.

## Hồ sơ GV: hai grid tổng và màu lớp dùng chung — 01/12/2026

Thay Tổng quan giảng dạy bằng2 grid50/50, gradient xanh dương/xanh lá, số56px desktop (46px màn nhỏ), icon watermark. Tổng lớp gồm lớp đã kết thúc và đang dạy; tổng HV đếm duy nhất student_id qua mọi enrollment của các lớp chính GV được phân công. Không cộng lớp chỉ nhìn thấy nhờ quyền quản lý cơ sở/Admin. Dùng dữ liệu sẵn trong workspace, không thêm query/RPC/migration. Lớp đang dạy trong hồ sơ cũng chỉ lấy lớp của chính GV, giữ phân trang3.

Theo yêu cầu màu IELTS mới: background xanh lá nhạt; Giao tiếp xanh ngọc; TOEIC tím nhạt. Dashboard GV và các dòng lớp hồ sơ dùng chung data-class-track/tokens trong teaching.css, gồm background/icon/màu vấn đề tương ứng. Không thay màu trang HV. Hai ô tổng cùng cao với hồ sơ tài khoản245.78px ở viewport1600, padding dưới nút vẫn21px gồm border.

Build webpack và test teachingTotals qua (lớp kết thúc, dedupe HV, scope lớp và rỗng). Browser authenticated xác nhận count1lớp/2HV, hai ô313.5px ngang nhau, background IELTS Dashboard=Profile, không tràn ngang ở1600/1280/768/390. Không ghi dữ liệu hosted.

## Tài khoản dùng chung và hồ sơ giáo viên gọn hơn — 01/12/2026

Trang Thông tin HV/GV dùng AccountControls/AccountAvatar/AccountProvider chung (src/features/account), sẵn tái sử dụng cho vai trò khác. Đổi ảnh có preview/cắt vuông giữa/re-encode WebP512px, lưu Storage bucket avatars riêng tư, policy thư mục userID, không overwrite. Auth metadata chỉ giữ avatar_path đã kiểm tra thuộc chính tài khoản; không dùng metadata để phân quyền. SignedURL1h, provider gia hạn khi đang xem hoặc quay lại tab; ảnh cập nhật ngay ở profile/banner, reload vẫn giữ. Lỗi lưu xóa upload mới; thay ảnh xóa file cũ.

Đổi mật khẩu cần mật khẩu hiện tại/mới/xác nhận. Server lấy email từ getUser, xác minh password cũ qua client Auth tách biệt, cập nhật chính tài khoản, đóng phiên xác minh. Không ghi/log password, không thay cookies bằng phiên xác minh. Giữ policy/rate limit/reauth của Supabase. UI ECORP dùng chung cho HV/GV, có trạng thái lỗi/đang lưu/thành công và hỗ trợ mobile.

Migration20261201120000_shared_account_settings đã áp dụng hosted; bucket PRIVATE, không public. Không thay dữ liệu học tập/quyền. Build webpack+23Node test qua, SQL storage ownership rollback hosted qua. docs/account-settings.md ghi rõ kiểm tra và giới hạn. Browser kiểm tra upload/thay ảnh thật HV/GV, cập nhật tức thì/reload/xóa file cũ; đã khôi phục avatar gốc và dọn ảnh thử. Auth từ chối mật khẩu cũ sai. Thành công đổi password kiểm tra bằng client doubles, không đổi mật khẩu các tài khoản hiện có trong kiểm thử.

Hồ sơ GV: thu gọn line-height/gap thống kê bên phải để không kéo giãn ô bên trái; hai ô vẫn50/50 và cùng chiều cao245.78px ở viewport1600; khoảng dưới nút21px gồm border, giống HV. Nút account hoạt động giữ chữ đậm/style như bản trình bày trước.

## Tinh chỉnh tab chăm sóc và thông báo — 01/12/2026

Tab chăm sóc có padding24px desktop/16px mobile và khoảng đệm nội dung. Icon chăm sóc chuyển từ danh sách học viên sang cạnh tên trong Bảng điểm; popup chứa toàn bộ học viên lớp, mặc định chọn người vừa bấm. Rating chọn dùng nền phẳng #0c4fb3/chữ trắng weight400; bỏ dòng nhắc không sửa trên popup, giữ nguyên khóa sửa/xóa ở database. CSS popup được tách khỏi font/nút của ô bảng điểm.

Sidebar thông báo chỉ có tiêu đề và nguồn, bỏ tab phân loại/nút gửi ở chi tiết lớp. Dashboard HV/GV và chi tiết lớp dùng cùng danh sách sắp mới nhất trước, tối đa4; danh sách hiện có3 mục. Build webpack qua; kiểm tra browser refinement được ghi trong docs/student-care.md. Không tạo phiếu thử hosted.

## Dashboard gộp menu, sidebar động và chăm sóc học viên — 01/12/2026

Bỏ menu Lớp học GV; Dashboard vẫn có đầy đủ bộ lọc/Đang dạy/Đã kết thúc. /teacher/classes redirect /teacher (giữ shortcut assignments), chi tiết lớp giữ URL và Dashboard active. PortalSidebar dùng chung HV/GV: animation rail Lucian040 MIT (comment/source trong component), 76→240px; hover/focus mở tạm phủ nội dung, rời đóng; toggle mở cố định đẩy nội dung; reduced-motion/keyboard/mobile có hỗ trợ. Không thêm dark theme. Sidebar tự thu ở bài tập như trước. Hồ sơ GV dùng chung surface/status/illustration với HV; overview ba chỉ số lớp đang dạy/HV đang dạy/lớp kết thúc, lớp đang dạy phân trang3.

Quick action Thông báo đổi Chăm sóc→tab Care. Thêm icon/tooltip Chăm sóc học viên cạnh tên trong Bảng điểm và danh sách chú ý trong lớp; cảnh báo Dashboard link vào Care + học viên điền sẵn. Bất kỳ học viên trong lớp đều chăm sóc được. Form native dialog header gradient xanh chữ trắng, field nổi,5 câu đánh giá theo ảnh (cột Về ECORP), góp ý tùy chọn. Tab lịch sử theo lần/actor/time/5rating/notes, lọc học viên trong lớp,20hàng/trang, sticky tên/cuộn ngang/màu hàng xanh-xám. Grid chăm sóc cũ dưới điểm đổi thành Tình hình bài tập, count thật active enrollment × bài đã mở và số pending, không kéo response bodies. Margin title/quick icons đã tăng nhẹ.

Migration 20261201111050_immutable_student_care đã áp dụng: RLS can_teach theo lớp/cơ sở; actor/time tự lấy, visit ordinal lock enrollment, nonce idempotency, audit. Teacher đọc mọi phiếu trong lớp dù ai ghi; QLCL theo cơ sở; staff/lễ tân chưa tự có quyền, cấp sau. Đã lưu không ai sửa/xóa kể cả Admin: revoke + ALWAYS trigger chặn UPDATE/DELETE/TRUNCATE; đính chính bằng phiếu mới. Không chỉnh dữ liệu học/điểm/chuyên cần; không seed phiếu. docs/student-care.md ghi rõ contract/giới hạn/kiểm tra.

Build webpack,13Node,8SQL rollback local qua; careSQL hosted rollback qua cả teacher/QLCL/Admin/cross-class/cross-branch/student/staff/anon/immutability. Advisor không thêm finding. Browser authenticated local + Supabase read kiểm tra rail/keyboard/reduced motion/form/filter/mobile; fixture riêng kiểm tra save/retry/refresh/pagination. Không ghi phiếu test vào hosted. Chưa xác minh deploy Netlify live.

## Khung webapp, Inter và chuẩn UI chung — 01/12/2026

Chốt mới thay phần font/weight ở các mục cũ: toàn bộ dùng Inter; giữ assets SVN-Poppins/Be Vietnam Pro để quay lại nhưng chỉ nạp face Inter trong theme hiện tại. portal-standards.css là lớp chuẩn cuối PortalShell: title grid700; tên lớp Dashboard15px/700; sidebar phải title15.5px/700, title nội dung13px/600, phụ12px/400; stat trên cùng25px; pill lộ trình/trạng thái10.5px. Nút/tab600 khi chưa chọn,700 khi chọn. Menu/đăng xuất/thu gọn cùng height50px, padding12px18px, gap10px. Lịch GV: mã lớp - khóa ở dòng chính; thứ | ca ở dòng phụ, arrow viền tròn click vào lớp.

Đã khôi phục điều hướng client bằng PortalLink (Next Link, prefetchfalse, có pending line) cho link trong portal, thay workaround anchor full-page trước đây. Shared layout giữ sidebar/banner, chỉ slot main#portal-content thay khi điều hướng; header cùng variant được memo. Banner lớn/compact khác nhau vẫn đổi khi trang yêu cầu. Menu chỉ auto-collapse ở /assignments/*, các trang khác mở, vẫn có nút toggle tại trang; không lưu trạng thái thu gọn cũ sang trang khác. ClassTabLink/cache tab tại chỗ giữ nguyên.

Loader HV thu gọn trường đọc, bỏ submission_answers khi chỉ cần metadata; detail/review scope truy vấn theo classId. Không thay DB/RLS/quyền/chấm điểm. docs/portal-navigation.md mô tả boundaries và kiểm tra. Build webpack +13 Node test qua. Browser production Next local + Supabase với GV1/HV1: click trái, class tabs, đọc bài/làm bài, Back/Forward giữ nguyên document/sidebar; banner GV Dashboard→Classes giữ đúng DOM. Mobile390 không tràn, không browser error. Chưa xác minh Netlify live. Độ trễ dữ liệu vẫn còn (~0.8–2.6s mẫu cuối local), không cam kết tức thì.

## Tinh chỉnh filter, thông báo và màu lớp — 01/12/2026

Thanh lọc nền trắng để nổi nút đang chọn xanh. Nút filter/status/tab dùng padding ngang tối thiểu14px, gap8px; toolbar lớp cách divider dưới10px, tự wrap khi hẹp. Giữ ngoại lệ UI bài tập ở mục dưới. Card IELTS dùng xanh nhạt rõ hơn (#eaf2ff→#dce9fc); ô tình trạng lớp có nền/viền theo màu lộ trình (IELTS xanh, Giao tiếp ngọc, TOEIC tím), cảnh báo giữ đỏ, không fade về trắng.

Thông báo sidebar hiển thị title + NoticeSource dùng chung: ECORP xanh, Academic Dept ngọc, Teacher tím, gradient hai đầu có màu rõ. Source tách khỏi category; sample hiện tại dùng ECORP/Academic Dept. Đã chốt cho chức năng thông báo tương lai: Teacher, Academic Dept (QLCL), ECORP là ba bên tạo thông báo. Chưa xây luồng tạo/gửi/quyền backend ở thay đổi giao diện này. Kiểm tra webpack + Chromium fixture desktop/mobile390/768, lọc trạng thái hoạt động, không tràn ngang. Chưa xác minh Netlify live.

## Font và control đồng bộ — 01/12/2026

Yêu cầu mới nhất mở lại toàn bộ phạm vi font/nút/trạng thái, thay cho phạm vi “chỉ shadow” ở mục dưới. Tiêu đề Inter, nội dung/menu/form/nút Be Vietnam Pro; giữ weight hiện có, size chỉ đổi ở sidebar phải GV theo chốt mới. Font Google Fonts chính thức được lưu WOFF2 trong public/fonts, có OFL và hỗ trợ tiếng Việt; không phụ thuộc máy chủ Google khi chạy. Nguồn SVN-Poppins cũ giữ nguyên.

Một lớp body.lms-theme ở root cùng typography-fonts.css/ui-theme.css dùng chung toàn ứng dụng: nút bo pill, gradient nổi, menu/tab/filter đang chọn xanh chữ trắng; unlocked vẫn xanh lá, cảnh báo vẫn đỏ. Ngoại lệ: trong bài tập chỉ đổi font và nút Next/Previous (class lms-exercise-navigation); đáp án/ghép cặp/bảng câu hỏi/nộp bài giữ UI cũ. Tên lớp grid Dashboard GV min-height25px, title sidebar phải15px, nội dung chính13px/phụ11.5px. Thông báo Dashboard hai vai trò và sidebar lớp có title + badge nguồn gửi (ECORP/Academic Dept). Button chung có class lms-button và data-lms-variant, không đổi route/tag ID/ARIA liên kết, không thêm fetch dữ liệu. Shadow outer grid giữ nguyên commit48bba0a, không tăng bóng card con. Chi tiết và rollback: docs/ui-theme.md; bỏ body.lms-theme để tắt lớp theme/font mới.

Kiểm tra build webpack và Chromium local bằng component fixture desktop/mobile390 (GV Dashboard/tab lớp/hồ sơ, HV hồ sơ/khóa, login và bài tập). Font tải đúng, không tràn ngang ở các viewport đã kiểm tra; tab tại chỗ và toggle mật khẩu hoạt động; so sánh computed styles xác nhận đáp án/ghép cặp/navigator/nộp bài không bị theme control mới thay đổi, chỉ Next/Previous đổi mẫu. Fixture không ghi dữ liệu. Chưa xác minh Netlify live lần này.

## Shadow grid đồng bộ — 01/12/2026

Theo phạm vi chốt mới nhất: chỉ làm nổi shadow grid lớn, không đổi font/weight/nút/trạng thái hay nội dung. Thêm grid-surfaces.css import cuối PortalShell: một biến --lms-grid-shadow hai lớp bóng xanh mềm (12px/28px và4px/10px), dùng chung cho outer .card/.student-card/.teacher-card và alias .lms-grid-surface. Áp dụng cả GV/HV: Dashboard, lớp, hồ sơ, khóa, thông báo/tài liệu/hỗ trợ. Không áp vào nút/icon/row/card con bài tập. Không đổi tag/ID điều hướng, không thêm JS hoặc gọi dữ liệu. Kiểm tra build webpack và fixture browser Dashboard/hồ sơ (teacher-card và student-card), bóng nội dung con giữ nguyên; chưa xác minh Netlify live. Bản trước thay đổi: 54559d1; rollback bằng bỏ import/file CSS này. SVN-Poppins và nguồn font cũ vẫn nguyên.

## Hoàn thiện giáo viên và điểm danh — 01/12/2026

Dashboard: tên theo giới tính khai báo (Ms. Lan Anh/Mr. Minh Khoa cho hai GV mẫu); sidebar không còn họa tiết tràn gây scrollbar giả, vẫn cuộn được khi viewport thực sự thấp. Card lớp có hàng lộ trình/trạng thái, tên14.5px, cơ sở/sĩ số, thứ/ca, vấn đề; màu nền IELTS xanh dương/Giao tiếp xanh ngọc/TOEIC tím. Filter xanh, sidebar phải chữ13.5px/title17px. Lịch chỉ thứ và ca. Thông báo sidebar GV/HV chỉ tiêu đề, chi tiết vẫn có nội dung. Đã lưu cơ sở Cầu Giấy và lịch hai lớp mẫu: T2-T4-T6 17:30–19:30 / T3-T5 19:30–21:30, ngày session chỉnh theo lịch, không sửa deadline bài tập/submission/grade.

Lớp: tabs Bảng điểm/Danh sách học viên/Chuyên cần/Test/Bài tập dùng controller tại chỗ như trước. HW thay nhãn Lesson-average, bảng chung hàng xanh/xám, chỉ ô nghỉ>=1 và điểm HW0 tô đỏ. Bỏ form Mid/Final ở dưới bảng; Test chỉ hai card Midterm/Final disabled, chưa có nội dung/nút chấm Test. Roster có tên/điện thoại/giới tính/năm sinh/trạng thái và icon bút mở dialog; lưu qua RPC atomic có audit, không xóa lịch sử ghi danh.

Chuyên cần cố định tên, cuộn ngang riêng Lesson như bảng điểm; ngày dưới L#, Vlog chỉ nhãn Vlog. ✓ có bản ghi; ✕ sau phiên3h tự hết và học viên thuộc danh sách lúc mở nhưng không check-in; — chưa ghi nhận. Vlog không tính nghỉ. Class-session is_vlog được chụp từ cấu hình vlog_lessons khi tạo session mới; các lớp mẫu hiện có được cấu hình L3/L6/L9… đến L24 nếu có session. Không sửa course-version bất biến để thêm cấu hình vào bản đã lưu.

Điểm danh teacher thật: popup ngày Việt Nam/chọn Lesson, mở3h theo timestamp DB, idempotent cùng buổi không gia hạn, chỉ một phiên active/lớp, chặn Vlog/lớp kết thúc/sai lớp. Đóng nhầm hủy phiên còn mở, giữ check-in đã có nhưng không sinh vắng; có thể chọn lại. Phiên tự hết không được mở lại/gia hạn. Danh sách enrollment tại lúc mở được lưu để không tính vắng ngược với học viên mới vào lớp. Backend check_in hỗ trợ học viên tự điểm danh hợp lệ, UI học viên theo yêu cầu vẫn chưa xây. Bảng grades/attendance tự đọc lại20s khi phiên active và tab đang xem, dừng ở hạn3h; không poll tab khác/nền ẩn. Dashboard cảnh báo dùng số nghỉ thật từ cùng nguồn (>=2 buổi), ngưỡng lớp chú ý giữ homework>35% hoặc attendance>=35%.

Hai migration đã áp dụng: 20261201040843_teacher_attendance_and_presentation và 20261201041021_attendance_summary_invoker_wrapper. File CLI được khớp version thực tế hosted. Thêm bảng có RLS/read-only cho authenticated, mọi write qua RPC có kiểm tra lớp/member/thời gian, không có attendance giả trên cohort. Summary definer nằm private, public wrapper invoker; advisor không thêm finding so với baseline.

Kiểm tra build webpack; 11 Node test; 7 SQL suite rollback trên Docker (mở/đóng/3h/idempotence/Vlog/cross-class/member-at-open/late/duplicate/direct-write denial/roster details). HTTP production Next local + Supabase hai GV đủ5tab, HV/anon bị chặn; tab0.45–0.89s mẫu Cloud, không phải Netlify. Browser fixture Dashboard/Chuyên cần/Test/roster-dialog/attendance-dialog/mobile390; sidebar scrollHeight=clientHeight757, popup nằm giữa; fixture có tick minh họa độc lập, không tạo điểm danh thật. Netlify live chưa xác minh; không thay bảo vệ Netlify/.netlify/callback. Không lưu token callback người dùng gửi.

## Tối ưu dữ liệu tab lớp — 01/12/2026

Đã thay loadTeacherWorkspace trong trang chi tiết lớp và lazy action bằng loadTeacherClassTab: authenticated + một RPC teacher_class_panel theo cid/tab. Không tải cả lớp khác, không gọi assignment_progress cho từng học viên/bài, không khóa enrollment hay ghi lại điểm khi xem tab. SQL STABLE dùng đúng private.assignment_outcome hiện có để chiếu điểm Lesson (pending vẫn null, hết 72h chưa nộp hoặc <50% đúng thành zero). Chỉ hiện published khi snapshot còn khớp điểm nguồn; mutation/publication RPC gốc giữ nguyên. Dashboard/hồ sơ GV vẫn dùng loader tổng cũ, chưa tối ưu toàn bộ ứng dụng.

Roster không tải assignments/questions/submissions; Bài tập chỉ tải metadata, số câu và điểm câu để đếm pending, không prompt/options/response. Bấm mở học viên mới tải bài chấm của đúng enrollment, qua cùng kiểm tra quyền. Hai tab nhẹ roster/assignments được warm khi browser idle, chia sẻ request với click, giữ mounted/cache/form như trước. Khi lưu revalidate, cache tab bị xóa để đọc dữ liệu mới. Proxy không gọi getUser lặp cho POST Next Action; các action vẫn tự xác thực và RPC kiểm tra quyền, proxy vẫn refresh cookie cho GET. Anonymous action vẫn redirect login.

Migration mới đã áp dụng Supabase: teacher_class_tab_snapshot, version 20261201024112. File tạo bằng CLI migration new, sau đó khớp version thực tế của apply_migration. Chỉ thêm private function có kiểm tra can_teach + public security-invoker wrapper, không bảng/seed/reset. Private function không trả answer_keys, execute bị revoke khỏi PUBLIC/anon. Advisory trước/sau không thêm finding mới; cảnh báo Auth password protection cũ không đổi.

Validation: build webpack + 9 Node regression; 6 SQL suite rollback trên Docker, gồm test snapshot expired/pending/graded/published-stale/readonly/cross-class/anonymous. Hosted RPC với hai GV và HV kiểm tra quyền và payload nhỏ. Next production HTTP local thật (kết nối Supabase): tab 0.50–1.20s chưa có cache, GV bị chặn lớp khác, HV bị chặn, anon redirect login. Số backend call mỗi lazy tab từ khoảng24 (cohort hiện tại) còn2 (Auth+RPC); không nhân theo số học viên/bài ở tầng HTTP. Đây là đo Cloud local, không cam kết Netlify cùng thời gian. Browser fixture xác nhận hai tab có DOM sẵn trước click, chuyển tab tại chỗ và review chỉ tải khi mở. Netlify live vẫn chưa xác minh qua proxy. Các bài đã được người dùng mở được giữ nguyên.

## Tab lớp chuyển nội dung tại chỗ — 01/12/2026

Bảng điểm/Danh sách học viên/Bài tập dùng state trong ClassTabs, không điều hướng full-page hay gọi Next client routing khi đổi tab. URL ?tab vẫn cập nhật bằng native pushState, Back/Forward khôi phục tab, refresh/direct link render đúng tab ban đầu. Sidebar shortcut Bài tập dùng chung state; các link ngoài lớp vẫn native anchor để giữ bản sửa lỗi click trái.

Chỉ tab đầu tiên render trong response ban đầu; các tab khác tải một lần bằng Server Action loadClassPanel trả server-rendered React content, sau đó giữ mounted/hidden để giữ form đang nhập khi đổi tab. Request trùng được gộp; có loading/error/retry và loại response cũ sau invalidation. Mọi lazy request chạy lại loader scope lớp + RLS, không đưa workspace/submission raw sang client. Khi server action lưu/mở/chấm revalidate trang, cache tab cũ bị xóa và tab đang xem tải nội dung mới. Không đổi RPC/quyền/nguyên tắc điểm.

Kiểm tra build webpack; browser component fixture chuyển grades→roster→assignments→Back, URL đúng, banner/sidebar giữ nguyên và field nhập chưa lưu vẫn tồn tại. HTTP production Next local + Supabase: cả hai giáo viên tải được từng panel qua Server Action, GV không tải roster lớp khác. Kiểm tra giữ nguyên opened_at trước/sau đọc; dữ liệu có thể đã được người dùng mở bài, không reset. Netlify live chưa xác minh; browser fixture không thay thế kiểm tra authenticated live.

## Chi tiết lớp và card bài tập — 01/12/2026

Thông tin lớp bỏ Giáo viên; trạng thái đang dạy nền xanh, đã kết thúc nền đỏ (áp dụng cả card lớp Dashboard). Số buổi dạy theo tháng/Học viên cần chú ý/Chăm sóc học viên chuyển xuống dưới bảng điểm, ba cột desktop, xếp dọc khi hẹp; chỉ hiện ở tab Bảng điểm. Chuyên cần/chăm sóc chưa có backend giữ disabled.

Tab Bài tập dùng card gần vuông, tên Lesson + số học viên nộp/số câu hỏi, bỏ dòng tiêu đề bài tập phụ khi Lesson chỉ có một bài. Container query theo chiều rộng thật: >=960px 4 cột, >=690px 3, >=440px 2, nhỏ hơn 1; màu hàng lặp xanh nhạt/cam kem ở từng breakpoint. Unlock gradient xanh, pending khóa chống gửi lại, thành công Unlocked xanh ngọc và không bấm lại/gia hạn; bài chưa tạo hoặc lớp đã kết thúc khóa nút. Hạn nộp/đã qua 72 giờ vẫn hiển thị với bài đã mở. Dùng nguyên RPC open_assignment và luật 72h, không thay DB/cohort.

Build webpack và diff check qua. Browser fixture source hiện tại xác nhận 4 cột ở viewport1600, 3 cột ở viewport1152, 1 cột mobile390, màu hàng lặp đúng và ba grid nằm dưới bảng điểm; không thực hiện mở bài trên dữ liệu thật. Chưa xác minh Netlify live.

## Điều hướng click trái — 30/11/2026

Người dùng báo click trái link trên Dashboard không chuyển trang, nhưng mở link tab mới được. Chưa tái hiện chính xác lỗi hosted vì proxy Cloud chặn Netlify HTTP CONNECT 403. Không phát hiện preventDefault/overlay chặn trong code portal. Đã chuyển link của khu vực đăng nhập (sidebar/mobile, dashboard GV/HV, hồ sơ, catalog, course, assignment back và tabs lớp) từ Next Link sang anchor HTML để tránh phụ thuộc client-router/prefetch; URL/class/style giữ nguyên. Đây là phương án ổn định điều hướng, chưa kết luận nguyên nhân gốc của Netlify. Chuyển mục tải toàn trang; filter/pagination/nút thao tác vẫn dùng React tại trang. Không đổi auth, RLS, DB hoặc chấm điểm.

Build webpack và 9 regression Node qua. Browser fixture dùng source component hiện tại: click trái Dashboard→Thông tin→lớp→tab Bài tập thành công, không lớp phủ chặn. Fixture không thay thế kiểm tra live authenticated Netlify; cần người dùng thử lại sau branch deploy. Khi phục hồi điều hướng client trong tương lai phải kiểm tra click bằng browser trên bản deploy, không chỉ kiểm tra GET URL.

## Không gian giáo viên theo demo — 30/11/2026

Đã thay trang quản lý dạng form cũ bằng Dashboard/Lớp học/Thông báo/Thông tin theo source demo giáo viên có sẵn. Banner, stats, bộ lọc lộ trình/khóa, tab đang dạy/đã kết thúc, lưới/danh sách và các panel bên phải dùng cùng CSS demo. Chi tiết lớp có Bảng điểm/Danh sách học viên/Bài tập; Chuyên cần disabled. Chỉ phần Lesson cuộn ngang; tên học viên và điểm tổng hợp cố định. Hồ sơ có lớp đang dạy phân trang 3 lớp/trang.

Dữ liệu và thao tác thật: phạm vi lớp/chi nhánh theo RLS; mở bài tập 72h trong tab Bài tập, chấm/sửa điểm từng câu có lý do, nhập Mid/Final/Experience theo policy, công bố khi DB cho phép, sửa họ tên/điện thoại và bảo lưu/rút/khôi phục ghi danh. Không sửa điểm Lesson trực tiếp. Những thao tác chưa triển khai (nhập danh sách/tạo tài khoản, chuyên cần, gửi thông báo, ghi chăm sóc, đổi ảnh/mật khẩu) giữ disabled, không ghi nhãn demo hoặc hứa bổ sung. Thông báo ECORP dùng nội dung tham chiếu tĩnh; chưa có hệ thống gửi/lưu thông báo.

Lớp cần chú ý: >35% học viên active có ít nhất một bài not_completed; đếm mỗi học viên một lần. Bài chưa nộp sau 72h hoặc đã chấm nhưng dưới 50% câu đúng tính chưa hoàn thành; Locked/open/pending_grading không tính thất bại. Điều kiện nghỉ >=2 buổi của >=35% học viên đã có helper/test, chưa áp dụng số liệu nghỉ vì chưa có backend chuyên cần. Không tạo dữ liệu nghỉ giả.

Kiểm tra: build webpack; 9 Node regression; 5 SQL suite trên DB Docker riêng, fixtures rollback; HTTP local với Supabase cho hai GV/Admin/QLCL và kiểm tra HV không vào không gian GV. Browser xem fixture component desktop/mobile, lọc lộ trình, bảng điểm, tab Bài tập, hồ sơ/phân trang; fixture riêng không ghi dữ liệu. Cohort thật vẫn hai bài chưa mở, chưa bài nộp/điểm công bố. Chưa xác minh deploy Netlify live do giới hạn proxy. Không migration/reset/cohort seed trong thay đổi này. Chi tiết: docs/teacher-workspace.md.

## Cân chiều cao card và quote minh họa — 30/11/2026

Top grid vẫn 50/50, đổi align-items từ start sang stretch để hai card cùng chiều cao ở layout hai cột, không ép chiều cao cố định. Danh sách khóa bỏ nhãn Đang học/Đã học, giữ trạng thái bảo lưu/rời lớp, thu gap và icon. Quote dùng tranh SVG sách mở/núi/cờ vàng thay icon sách lớn nằm riêng; có nền sóng xanh nhẹ, line-height 1.2, description 12px/1.45. Hai link dưới giảm thêm 2px so với cỡ kế thừa trước (mobile giữ tối thiểu 11px), chữ phụ 12→11.5px, hàng link gọn. Không thay dữ liệu hoặc chức năng. Kiểm tra build webpack và fixture browser desktop/mobile. Đo DOM ở khung desktop 1600px: hai card cùng 647 × 245.78125px; quote mobile không che chữ.

## Hai card Hồ sơ 50/50 — 30/11/2026

Hai card identity/tiến độ chia 50/50 trên desktop, giữ breakpoint xếp dọc khi hẹp. Họa tiết nền identity vẽ lại với đường cong xanh–trắng và dải vàng mảnh nối ra mép card. SVG preserveAspectRatio=none để phủ đúng toàn bộ vùng nền theo tỉ lệ card, không còn khoảng trống/cạnh cắt do letterboxing. Giữ watermark, typography và nội dung. Kiểm tra build webpack và fixture browser local.

## Hồ sơ gọn và bỏ ghi chú triển khai trên giao diện — 30/11/2026

Nút đổi ảnh/mật khẩu đậm 600, màu #101449, không giảm độ rõ do disabled. Hai card trên align-start, bỏ khoảng kéo giãn dưới nút; vòng tiến độ giảm 170→142px desktop/124px mobile, bỏ chú thích dài dưới chart. Tiêu đề bốn grid dùng reference-heading-icon với nền xanh nhạt, shape và bóng như Dashboard. Theo yêu cầu mới, bỏ các banner/nhãn minh họa/demo/bổ sung sau ở Dashboard, supporting pages, tài liệu, ôn luyện và course; dữ liệu chưa có dùng —, trạng thái thật Locked/điểm thiếu vẫn giữ. Support không còn xác nhận gửi mẫu: nút gửi disabled vì chưa có backend; không tạo xác nhận gửi thành công giả. Tên tài khoản trong dữ liệu không đổi. Build webpack và kiểm tra fixture profile desktop/mobile; không sửa schema hoặc điểm.

## Tinh chỉnh Hồ sơ học viên — 30/11/2026

Bỏ nhãn Sắp có/tooltip tính năng ở ba nút hồ sơ; giữ disabled khi chưa triển khai, không tạo hành động điểm danh giả. Thông tin thiếu dùng —. Card identity có watermark ECORP chìm, họa tiết sóng xanh và cung vàng SVG riêng; nút Điểm danh xanh/chữ trắng. Tên lớp 14.5px (giảm 0.5px), hai tiêu đề link ở góc truyền cảm hứng giảm 1px theo cỡ kế thừa. Padding card 24→20px, mobile 18→16px, grid gap 22→18px và khoảng cách hàng gọn hơn. Chỉ UI học viên; không đổi DB/giáo viên/điểm. Kiểm tra build webpack và đối chiếu fixture browser local; chưa xác minh Netlify live.

## Đồng bộ khóa học, hồ sơ và điều hướng — 30/11/2026

- /courses là catalog đang học/đã kết thúc có lọc/tìm kiếm; /courses/[classId] dùng bố cục CSS demo chính xác (header mỏng, banner Big Ben, curriculum accordion, giới thiệu và thông tin lớp bên phải). Nội dung ôn luyện L1 có trang riêng minh họa, không tạo điểm; L2–15 giữ cấu trúc/chưa phát hành. Bài tập khóa hiện Locked, không có CTA làm bài; khi mở vẫn dẫn module persisted 31 câu. Không đổi opening/submission/grading rules.
- Khóa đã học mang learning_path từ dữ liệu, không gán màu theo index: communication xanh ngọc, IELTS xanh dương, TOEIC tím. Avatar fallback lấy hai từ cuối tên (Nguyễn Minh Đức → MĐ).
- Hồ sơ dùng grid theo ảnh người dùng: identity + vòng tròn tiến độ; thông tin cá nhân, lớp/khóa theo trạng thái, góc truyền cảm hứng. Đổi ảnh/đổi mật khẩu/điểm danh chưa xây: disabled và ghi Sắp có. Không thêm điểm hoặc trạng thái hoàn thành giả. Tên GV chưa được API dành cho HV cung cấp nên tạm Đang cập nhật, không dùng tên demo.
- Authenticated routes chuyển vào route group (portal), URL giữ nguyên; layout giữ sidebar/header khi chuyển trang, loading chỉ trong vùng nội dung bằng skeleton. authenticated/portalViewer dùng React cache theo từng request (không cache xuyên người dùng). Dùng chung truy vấn hồ sơ/vai trò giữa layout và page, song song hóa dữ liệu; catalog/hồ sơ không tải điểm công bố; proxy bỏ kiểm tra Auth cho static images/fonts. Chưa đo độ trễ Netlify thực tế.
- Đã kiểm tra build webpack/typecheck và 5 Node regression (31 câu/GUID, initials/path color). HTTP local GV và HV hai lớp kiểm tra Dashboard, catalog, chi tiết, ôn luyện, hồ sơ, trang hỗ trợ, Locked và RLS; browser xem fixture component độc lập desktop/mobile, không đăng nhập. Không tuyên bố browser live-auth/submission E2E hoặc Netlify deployed thành công. Không migration/schema/reset bài làm.

## Khôi phục Dashboard học viên theo UI đã duyệt — 30/11/2026

- Dashboard dùng lại cấu trúc/reference CSS gốc: bốn thống kê, Khóa đang học/Tiến độ khóa học 50–50, vòng tròn tiến độ, Bảng điểm khóa học có Nghỉ/Lesson/Mid/Final/Tổng kết và chỉ cuộn các cột Lesson. Các khóa đã học có icon, thanh 100%; cột phải là Bài tập cần làm và Thông báo từ ECORP. Học viên chưa làm bài có 0/N Lesson, không biến điểm thiếu thành 0.
- Menu chung đủ Dashboard/Bài học/Thông báo/Tài liệu/Thông tin/Hỗ trợ; Đăng xuất và Thu gọn ngay sau menu, không đẩy xuống đáy. Bài học mở /courses với các Lesson thật của lớp; bài tập dẫn đúng /assignments/[id], giữ khóa trước khi GV mở, thời hạn 72h, một lần nộp và module Lesson 1 31 câu hiện có. Không mở bài hoặc tạo bài nộp để minh họa.
- Quyết định mới của người dùng: mục chưa có backend được phép dùng UI minh họa trong ứng dụng thật. /notifications, /resources, /support dùng các component demo đã duyệt, có nhãn rõ; không gửi hỗ trợ, không ghi thông báo/đã đọc vào DB. Nghỉ/TB Lớp giữ — vì chưa có dữ liệu. Kết quả chỉ lấy published_results của chính học viên, không đưa điểm mẫu trở lại.
- Tiến độ đếm Lesson có bài tập và mọi bài có assignment_progress=completed, chia tổng Lesson trong lớp; gửi bài/chờ chấm không tự thành hoàn thành. Trang Bài học hiển thị đủ 15 Lesson theo dữ liệu, các Lesson chưa có nội dung/bài tập ghi rõ trạng thái.
- Kiểm tra: TypeScript/build webpack; 3 Node regression của Lesson 1; HTTP đăng nhập local cho GV và HV của hai lớp (Dashboard/Thông tin/Bài học/các trang minh họa/bài chưa mở), xác minh không có submissions/published_results của HV. Browser kiểm tra component Dashboard với fixture độc lập không đăng nhập, desktop 1600px/mobile 390px và thu/phóng sidebar; đã sửa lỗi co chiều rộng cột trên mobile. Chưa browser end-to-end nộp 31 câu hoặc xác minh Netlify live. Chỉ phát hành develop, không đổi main/schema/dữ liệu bài làm.

## Lesson 1 đã nối dữ liệu và cấu trúc lớp — 30/11/2026

- Đã chốt Lộ trình → Khóa → Lớp: IELTS/Giao tiếp/TOEIC là lộ trình; IELTS Foundation là khóa; hai lớp hiện tại đổi mã thành S12049/S12050, giữ UUID, GV và ghi danh. Ba lớp lịch sử mã S12046–48; không thêm bài làm/điểm lịch sử trở lại.
- Có learning_paths/courses/course_version_catalog, giữ phiên bản/policy cũ immutable. lesson_templates lưu nguồn của bộ bài dùng chung; mỗi lớp có assignment/câu hỏi, thời gian mở và bài nộp riêng. RPC class_course_catalog đọc theo RLS, thông tin học viên có thêm learning_path.
- Đã phục hồi đúng module UI mới nhất mà Lesson 1/2 demo từng dùng: 3 Part, 31 Question (Reading Global Warming 20, Listening Tour 10, guided Writing 1 với 4 ô bắt buộc). Reading 1 điểm/câu, Listening 1 điểm/câu chờ GV, Writing 10 điểm chờ GV; tổng 40. Chưa triển khai tự chấm listening gap-fill/answer variants. Audio là URL nguồn ngoài, có link fallback. Không đưa đáp án đúng vào client.
- Cả hai bài vẫn chưa mở, chưa có deadline. GV mở từ /teacher để bắt đầu 72 giờ. Học viên vào bài qua Dashboard; sidebar tự thu nhỏ, có mở lại. Bài chỉ thành đã nộp sau khi server lưu; browser draft tách theo user+assignment, cờ submitted ở localStorage không cấp trạng thái nộp thật. Server chặn Writing thiếu cấu trúc bốn phần và nộp trùng/cross-class/hết hạn theo luật cũ.
- Migrations 20261130070639 và 20261130071351 đã áp dụng, types đã cập nhật. Mã bài/câu mới dùng gen_random_uuid; input ID của web chấp nhận UUID PostgreSQL nhập từ nguồn cũ (z.guid), vẫn có kiểm tra định dạng và phân quyền DB. 3 Node mapping/identifier tests, 4 SQL suite local, catalog RLS + full 31-question scoring transaction trên Supabase (rollback), authenticated local HTTP cho GV và HV hai lớp, TypeScript/build qua. Mọi bài nộp/điểm test đều rollback; chưa browser end-to-end 31 câu hoặc xác nhận Netlify live.
- scripts/restore-lesson-one.mjs là seed riêng được ủy quyền lần này, idempotent và nhận key Reading qua stdin operator; các seed cũ vẫn retired. Không chạy reset cũ lên bài làm mới. Xem docs/lesson-one-restoration.md.

## Nền login liền mạch — 30/11/2026

Panel trái không còn tự vẽ/crop lại ảnh địa cầu: card và panel dùng nền trong suốt, chỉ một lớp overlay xanh trên ảnh toàn trang. Phần đầu 0% trong suốt (xanh đậm) để chữ trắng rõ, giữ độ đậm qua vùng nội dung rồi fade về trong suốt ở đáy; globe/skyline khớp với nền ngoài card. Mobile giữ overlay đậm hơn do panel ngắn và nội dung gần đáy. Form bên phải giữ giao diện hiện tại. Đã kiểm tra browser local và build webpack/diff check thành công.

## Đã ghép nền login gốc — 30/11/2026

- Người dùng upload ảnh vào develop, commit bf3ab91; đã fast-forward giữ cả hai tệp người dùng tải lên. Dùng đúng references/login-background.png (1671×941 PNG), copy nguyên byte sang public/images/login-background.png, không tái tạo ảnh.
- Nền toàn trang dùng ảnh gốc; panel xanh căn crop địa cầu/skyline ở đáy với overlay xanh để chữ vẫn rõ; panel form lấy họa tiết bên phải với lớp trắng và điểm nhấn vàng. Giữ logo trắng, chữ đậm và nút đã chốt, cùng responsive hiện có.
- Đã xem trực quan login qua browser local, TypeScript/build webpack và diff check qua. Login vẫn đọc Supabase config lúc request; chưa xác minh deploy/browser login trên Netlify ở lượt này. Các ghi chú phía dưới về ảnh nền chưa có file đã hết hiệu lực.

## Login runtime config và mẫu mới — 30/11/2026

- /login dùng connection() để kiểm tra cấu hình ở request time. getSupabaseConfig() đọc live process.env gián tiếp (không inline NEXT_PUBLIC_* khi build), trim giá trị và dùng thống nhất cho login/server client/auth guard/proxy. Không hardcode key và không thay quyền/RLS. Netlify vẫn phải cấp hai biến cho đúng Branch deploys và runtime Functions; code không tự đổi cài đặt Netlify.
- Đã xác minh cùng production build tạo khi thiếu biến: chạy không config hiện setup notice; chạy với runtime config hiện form. TypeScript/build/diff qua. Chưa kiểm tra lại trên Netlify live.
- Login đã chỉnh theo mẫu người dùng: chữ đậm, dòng slogan vàng, icon vàng trong ba card tính năng, nút xanh đậm rõ. Chưa ghép nền ảnh 2: ảnh chỉ có inline trong chat, không có file ID tải được và không tồn tại trong workspace. Không tuyên bố đã dùng đúng ảnh; cần tệp gốc hoặc references/login-background.png trước khi hoàn tất phần nền. Đã giữ nền gradient tạm, không tạo URL asset lỗi.

## Login và nút sidebar — 30/11/2026

- Trang /login thiết kế lại theo ECORP: khung hai cột trên desktop, nền sáng xanh nhạt, panel xanh có ảnh cơ sở từ asset Dashboard; dùng đúng ecorp-logo.png với filter trắng như sidebar. SVN-Poppins, responsive một cột dưới 750px, cỡ input 16px trên mobile.
- Form đăng nhập giữ server action/Auth cũ, có hiện/ẩn mật khẩu với nhãn accessible, trạng thái pending và lỗi. Không thêm đăng ký/quên mật khẩu giả hoặc nội dung demo.
- PortalShell dùng chung cho Dashboard/Thông tin/Quản lý lớp/Bài tập: nút thu/phóng chuyển xuống cuối sidebar sau nav và Đăng xuất, có icon/tooltip/aria-expanded; giữ trạng thái qua `ecorp-live-sidebar`. Khi thu nhỏ vẫn có nút mở lại. Sidebar cuộn khi chiều cao nhỏ; mobile giữ bottom nav hiện có.
- TypeScript, build webpack, diff check đã qua. Browser local đã xem login/logo và thử nút hiện/ẩn mật khẩu. HTTP sau đăng nhập xác minh Dashboard/Thông tin có control cuối sidebar. Chưa có browser QA tương tác thu/phóng sau đăng nhập hoặc trên thiết bị mobile thật; không khẳng định đã kiểm thử chúng. Chỉ đẩy develop, chờ Netlify deploy trước khi xác nhận host live.

## Reset dữ liệu demo — quyết định mới nhất 30/11/2026

- Người dùng yêu cầu bỏ toàn bộ bài làm/điểm mẫu: đã xóa questions/answer keys/assignments, submissions/answers, Lesson results, Mid/Final/Experience và published results của bộ demo. Cả 4 HV chưa làm bài nào, không có điểm; không thay null bằng 0.
- Giữ 8 tài khoản và mật khẩu cũ, tên, vai trò, 2 lớp hiện tại, phân công GV/HV và metadata 3 khóa completed mỗi HV. Admin thật không đổi. Lớp FOUNDATION-DEMO-01 và nội dung mẫu phụ thuộc đã xóa. Phiên bản khóa cũ immutable không còn được lớp nào tham chiếu vẫn lưu nội bộ, không bỏ trigger bảo vệ.
- /demo chuyển hướng vào ứng dụng thật, bỏ liên kết Giao diện mẫu. Thành phần thiết kế chung vẫn giữ để không mất styling đã duyệt; Site tham chiếu bên ngoài không thay đổi. scripts/setup-demo.mjs và seed-demo-cohort.sql retired; không tái tạo samplework.
- scripts/reset-demo-learning.sql có marker chặn chạy lại sau lần reset này; dữ liệu học viên làm mới từ đây phải giữ nguyên. Các trạng thái điểm/bài mẫu mô tả ở những ghi chú cũ phía dưới đã hết hiệu lực.
- Đã xác minh hosted: assignments/questions/submissions/answers/Lesson/assessments/published đều 0, đủ 8 tài khoản và 2 lớp active. Xem đầu docs/demo-cohort.md.

## Bộ tài khoản demo thật — 30/11/2026

- Có 8 tài khoản demo Auth riêng: 1 Admin, 1 QLCL, 2 GV, 4 HV; giữ nguyên Admin thật của chủ tài khoản. Cơ sở ECORP · DEMO Testing có 2 lớp IELTS-DEMO-01/02, mỗi lớp 1 GV và 2 HV, 15 Lesson.
- Mỗi HV có 3 khóa completed (Starter, Elementary, Pre-Intermediate), 15 Lesson/khóa và đủ điểm công bố qua RPC. Ba lớp lịch sử archived tách khỏi hai lớp đang học. Mật khẩu riêng, không có trong Git; không gửi email. Endpoint tạo tài khoản một lần đã retired (410).
- L1 hiện có 1 HV đạt 9, 2 HV chờ chấm, 1 HV dưới 50% đúng nên effective 0. L2 chưa mở; L3 hết hạn; L4 mở cho thử nghiệm, thời hạn 72 giờ tự chạy, không tự reset. Nội dung backend đang hỗ trợ quiz/written, không phải toàn bộ module Lesson demo.
- Dashboard thật lọc bài tập/tiến độ theo lớp active, giữ lịch sử điểm/khóa completed; staff đăng nhập tới /teacher. /demo vẫn là dữ liệu minh họa độc lập, dùng /login cho bộ tài khoản mới.
- Đã xác minh SQL, đăng nhập/API scopes cả 8 tài khoản, build/TypeScript và HTTP local sau đăng nhập. Chưa xác nhận browser login trên host Netlify. Xem docs/demo-cohort.md; script seed idempotent scripts/seed-demo-cohort.sql, chỉ chạy như trusted operator.

## Sửa 404 Netlify trên develop — 30/11/2026

Log người dùng gửi cho develop@07e920b xác nhận Next build có /demo nhưng không chạy adapter Next.js, tải nguyên .next và báo 0 functions; URL trả Netlify 404. Đã thêm @netlify/plugin-nextjs vào devDependencies và khai báo [[plugins]] trong netlify.toml để đóng gói route/assets/runtime. Chỉ đẩy develop; chưa merge main. Kiểm tra log adapter và mở /demo, /login sau deploy mới trước khi coi đã sửa live. Không thêm catch-all index.html hoặc export tĩnh. Xem docs/netlify-deployment.md.

## Giao diện trên Netlify — 30/11/2026

- PR #3 đã merge database foundation vào main. Production branch cần là main, không còn là nhánh database cũ.
- Đã đưa nguồn UI Sites bản 82 (`c29c8bef42fefbee9b88d90a22d4afa4e17354be`) vào Next.js tại `/demo`, gồm preview học viên/GV/QLCL và Lesson. Đây là dữ liệu minh họa, role switch không cấp quyền thật và kết quả preview không lưu vào Supabase.
- Dashboard đăng nhập dùng cùng sidebar, banner, font và card, lấy lớp/bài tập/điểm đã công bố từ Supabase. Không lấy tên/điểm mẫu làm hồ sơ thật. Thông tin, Quản lý lớp và bài tập backend dùng chung khung ECORP; nội dung chức năng hiện là lát cắt backend, chưa đồng bộ toàn bộ màn Lesson/GV của preview.
- Login có logo ECORP, SVN-Poppins và liên kết rõ tới preview. Nếu thiếu biến public Supabase, hiển thị hướng dẫn cấu hình thay vì lỗi trang.
- TypeScript, build webpack, kiểm tra HTTP assets/redirect và xem demo/login bằng trình duyệt local đã qua. Chưa kiểm thử đăng nhập trình duyệt xuyên suốt; cấu hình biến Netlify, deploy logs và website live chưa xác minh do Cloud chặn host. Không khẳng định deploy live thành công chỉ từ push GitHub.
- Xem `docs/netlify-deployment.md` và `docs/ui-integration.md`. Site demo cũ giữ nguyên; imports danh sách và editor production còn chờ làm.

## Admin Auth và quy tắc bài tập — 30/11/2026

- Đã tạo tài khoản Admin qua Supabase Auth, email đã xác minh, cấp platform_admins đúng user sau khi xác minh và thử password login thành công. Không lưu mật khẩu/token trong source, docs hoặc cấu hình frontend. Không cần gửi lại link xác nhận một lần.
- Cloud đã được thêm đúng host API project Supabase bằng request_changes theo yêu cầu người dùng; giữ các quyền mạng cũ. Đăng nhập HTTP hoạt động. Auth redirect hiện localhost của bản phát triển, chưa có URL LMS chạy thật; Site công khai vẫn là demo cũ, chưa có Auth live.
- Migration 20261130012346: giáo viên mở bài cho cả lớp trong 72 giờ, bấm lại không gia hạn; chặn nộp trước mở/sau hạn. Dưới 50% SỐ CÂU ĐÚNG là chưa hoàn thành, effective score 0.0; không phải tỷ lệ điểm. Câu đúng hiện là đạt đủ điểm tối đa; partial không tính một câu đúng trọn vẹn. Chờ chấm tay vẫn pending.
- GV sửa được điểm chấm máy qua RPC chấm từng câu, bắt buộc lý do, audit before/after/actor. Không sửa trực tiếp Lesson. Điểm thô vẫn giữ để xem lại; Lesson dùng điểm bài sau completion gate. Khi đọc tiến độ/công bố, bài quá hạn chưa nộp cập nhật zero theo học viên.
- Backend /teacher có nút mở bài và form điều chỉnh mọi loại câu; /assignments/[id] hiển thị deadline/trạng thái/điểm tính. Đây là frontend backend riêng, chưa deploy và chưa ghép Site mới nhất. Import danh sách vẫn chưa hoàn tất.
- 3 SQL suite local/Supabase qua, rollback fixtures; TypeScript/build --webpack qua. Security advisor có WARN Auth leaked-password protection chưa bật và INFO answer_keys default-deny; xem docs/database-foundation.md. Chưa browser end-to-end.

## Backend foundation — 30/11/2026

- Đã khôi phục Supabase project utcjytgbhrjkbixgnpxc từ trạng thái paused, kiểm tra ba migration cũ và áp dụng migration class_identity_foundation phiên bản 20261130010417. Database đã có nền Admin, staff theo cơ sở, quyền soạn riêng cho GV/QLCL, số điện thoại, trạng thái ghi danh và lớp lưu trữ.
- Đã có RPC tạo lớp, cập nhật ghi danh/hồ sơ và cấp/thu quyền soạn. Chặn trùng tên chuẩn hóa trong cùng cơ sở và chặn nộp mới khi ghi danh không active. Không xóa lịch sử học.
- Trang backend /information có sidebar/grid, lấy hồ sơ của chính tài khoản đăng nhập; phân loại lớp active/completed/on_hold, khóa hoàn thành và tiến độ Lesson có bài đã nộp. Đây là trang backend riêng, chưa tích hợp giao diện Site bản 82. Không ghi đè demo hiện tại.
- Đã kiểm thử hai SQL suite trên PostgreSQL 17 riêng và Supabase thật, tất cả fixtures rollback. TypeScript qua và Next build --webpack qua; build Turbopack bị giới hạn symlink node_modules ngoài root. Chưa có browser/login end-to-end.
- Email Admin do người dùng chọn chưa tồn tại trong Supabase Auth. Chưa tạo tài khoản hay gửi email. Cần mời/kích hoạt tài khoản qua Supabase Auth trước, sau đó trusted operator chạy scripts/bootstrap-admin.sql với email đã xác minh. Không lấy role từ user_metadata, không mật khẩu chung.
- Import CSV/XLSX + mời tài khoản, màn hình quản lý và trình soạn versioned theo Part/Task/Question vẫn là việc tiếp theo; quyền soạn đã có nền nhưng chưa có editor chạy thật. Không nói LMS đã hoàn tất hoặc demo đã nối database.
- docs/database-foundation.md ghi phạm vi/kiểm thử. scripts/test-database.mjs chạy cả tests/learning-slice.sql và tests/class-identity.sql.

## Đang dùng phiên bản 82 — 27/11/2026

- Lesson 1 và Lesson 2 dùng chung bộ bài tập Lesson 2, gồm 3 Part và 31 Question. Bản nháp, highlight và trạng thái đã nộp tách riêng theo Lesson trên trình duyệt. Bài cũ của Lesson 1, gồm transcript mẫu, đã rời khỏi demo.
- Bắt buộc trả lời toàn bộ trước khi nộp. Hộp thoại dẫn tới câu thiếu đầu tiên. Xem bài đã nộp ở chế độ chỉ đọc. Nút Previous và Next có thêm khoảng cách với đường kẻ.
- Banner có nút chuyển giữa Học viên, Giáo viên và QLCL. Giáo viên và QLCL dùng cùng kiểu thẻ, icon và màu lộ trình với Học viên. Cột tổng điểm bài tập đổi thành Homework. Chi tiết lớp có cảnh báo theo ô, danh sách ngày dạy theo tháng và form chăm sóc lưu mẫu trên trình duyệt.
- [Đặc tả mẫu nhập bài tập](docs/assignment-import-template.md) theo Part → Task → Question. Luồng import Excel, cho làm lại theo học viên và dữ liệu điểm thật cần nối với hệ thống lớp.
- Đã kiểm tra hai Lesson, chặn nộp thiếu, đổi vai trò và chi tiết lớp trên bản công khai. Mã nguồn Sites: `c29c8bef42fefbee9b88d90a22d4afa4e17354be`. [Mở demo từ máy khác](https://ecorp-lms-ui-demo-20261110.flatkitten2.chatgpt.site/).

## Cập nhật trước — 26/11/2026, phiên bản 79

- Dashboard Học viên: bốn thẻ số liệu giữ nội dung cũ và lên hàng đầu. Thẻ Khóa đang học ngay dưới là banner xanh ECORP với ảnh kiến trúc mờ về bên phải, viền trắng, bóng mềm và nút Vào khóa học. Phần trăm chỉ nằm ở thẻ Tiến độ khóa học.
- Các khóa đã học chỉ hiện tên trong các thẻ cuộn ngang, nền pastel và icon đậm hơn theo lộ trình. Bảng điểm và Thông báo vẫn thẳng hàng trên desktop.
- Đã xác nhận bản xuất bản và thử nút Vào khóa học trên màn hình hẹp. Mã nguồn Sites: `d5dda7e4a4890d9dc3da3d908444c82ea1acdde9`. [Mở demo từ máy khác](https://ecorp-lms-ui-demo-20261110.flatkitten2.chatgpt.site/).

## Cập nhật trước — 26/11/2026, phiên bản 78

- Học viên: thẻ Khóa đang học dùng ảnh minh họa kiến trúc đại học mờ ở bên phải, kiểu chữ giữ theo bản 77. Phần trăm tiến độ chỉ hiện ở thẻ Tiến độ khóa học. Icon có nền nổi và bóng nhẹ.
- Các khóa đã học giữ dãy thẻ cuộn ngang, chỉ hiện tên. Màu lấy theo lộ trình: IELTS và mặc định xanh ECORP–navy, Giao tiếp teal, TOEIC chàm. Level 0–2 cùng thuộc Giao tiếp nên đều dùng teal.
- Đã xem bản demo đã xuất bản. Bảng điểm tiếp tục hiển thị Vlog ở mỗi Lesson thứ ba. Mã nguồn Sites: `587ff84de8edb9183bfcb768462ba6ae066ebc3a`. [Mở dashboard Học viên](https://ecorp-lms-ui-demo-20261110.flatkitten2.chatgpt.site/).

## Cập nhật trước — 26/11/2026, phiên bản 77

- Dashboard Học viên thay chỉ số so với kỳ trước bằng số buổi nghỉ trong khóa. Tiêu đề thẻ đậm 700. Trên desktop, Bảng điểm và Thông báo bắt đầu cùng hàng.
- Điểm Lesson cá nhân là 1.0 khi đã làm, 0 khi chưa làm và dấu gạch cho buổi chưa có kết quả. Hàng TB Lớp hiển thị tỷ lệ hoàn thành theo Lesson. Cứ ba Lesson có một Vlog, buổi đã học còn lại hiển thị ngày mẫu.
- Mã nguồn Sites đã xuất bản: `3a16a999937323e8aead26f4dcf9087e11e9c3b2`. [Mở dashboard Học viên](https://ecorp-lms-ui-demo-20261110.flatkitten2.chatgpt.site/).

## Cập nhật trước — 26/11/2026, phiên bản 75

- Demo Học viên dùng giao diện bản 73 làm nền. Hai nhãn Điểm và TB Lớp đậm 700. Các khóa đã học là dãy banner xanh cùng kích thước, cuộn ngang trên màn hình hẹp và chỉ hiện tên khóa. Banner chào mừng giữ kiểu bản 73.
- Mã nguồn Sites đã xuất bản: `67f3b7cec0ef15dfc1b965f41bfdd379172aa68a`. [Mở dashboard Học viên](https://ecorp-lms-ui-demo-20261110.flatkitten2.chatgpt.site/).

## Mốc khôi phục phiên bản 73 — 26/11/2026

- Demo đã khôi phục đúng bản 73 theo yêu cầu. Bản nguồn để tiếp tục thiết kế là `de533ed366751e9ee90a56bb326a6e409212fdfd`. [Mở demo](https://ecorp-lms-ui-demo-20261110.flatkitten2.chatgpt.site/).
- Bản 74 nằm trong lịch sử phiên bản. Khi sửa tiếp, dùng giao diện bản 73 làm nền.

## Bản thử trước — 26/11/2026, phiên bản 74

- [Mở Dashboard Học viên](https://ecorp-lms-ui-demo-20261110.flatkitten2.chatgpt.site/). Bản 74 dùng ảnh tòa nhà kính ECORP cho banner. Sidebar giữ kiểu hiện tại và có nút thu gọn/mở rộng ở trang chủ. Điện thoại giữ menu dưới.
- Chuyên cần hiển thị số buổi đã nghỉ trong khóa. Demo dùng 3 buổi, cùng số với bảng điểm mẫu. Đã kiểm tra giao diện ở hai kích thước.
- Bản nguồn Sites đã xuất bản: `c9b3debb0737c0b0a2339e37af1aae04a4a72281`. 

## Cập nhật trước — 25/11/2026

- [Mở thẳng dashboard QLCL](https://ecorp-lms-ui-demo-20261110.flatkitten2.chatgpt.site/?view=qlcl). Demo chính đã xuất bản phiên bản **73** và kiểm tra trực tiếp.
- Dashboard QLCL bỏ biểu đồ, giữ bốn thẻ tổng quan riêng. Bảng Theo dõi lớp nằm ngay dưới các thẻ. Sidebar có Thông báo từ ECORP và Thao tác nhanh mở Lớp học, Theo dõi lớp và Thông báo.
- Tiếp tục chỉnh từ bản nguồn Sites đã xuất bản, commit `de533ed366751e9ee90a56bb326a6e409212fdfd`. Giữ nguyên Site chính và quyền truy cập hiện tại. Thông tin về một bản xuất bản cũ trong các mục dưới được giữ để tra cứu.

## Tiếp tục trên máy khác

1. Đăng nhập đúng tài khoản/workspace có kết nối GitHub, Sites và Supabase.
2. Mở repository riêng tư https://github.com/eminentcrypto/ecorp-lms và đọc file này, AGENTS.md, docs/product-requirements.md.
3. Demo chính hiện tại: https://ecorp-lms-ui-demo-20261110.flatkitten2.chatgpt.site/ . Tiếp tục chỉnh Site này; không tạo Site mới, không lấy demo cũ làm nền.
4. Nếu muốn sửa giao diện, lấy mã nguồn mới nhất từ kho nguồn của Site bằng Sites theo hướng dẫn bên dưới. Thư mục F: trên máy công ty không tồn tại tự động ở máy nhà.
5. Không phụ thuộc vào việc đồng bộ chat local. File này và mã nguồn đã lưu trên cloud là điểm bàn giao.

Prompt để dán vào chat mới:

> Tiếp tục ECORP LMS tại repository eminentcrypto/ecorp-lms. Đọc START-HERE.md, AGENTS.md và docs/product-requirements.md trước. Demo chính là https://ecorp-lms-ui-demo-20261110.flatkitten2.chatgpt.site/ với Sites project_id appgprj_6af308f5d76881919b69100a864827a4. Lấy mã nguồn mới nhất của Site bằng Sites và giữ nguyên project_id, audience riêng tư. Đã hoàn thiện demo dashboard Student và Lesson 1 Who are you? với bốn dạng bài. Bước hiện tại là review và tiếp tục hoàn thiện UI hệ thống bài tập, sau đó mới nối backend theo lát cắt dọc. Không dựng lại dashboard, không coi dữ liệu demo là dữ liệu thật. Đọc các quyết định và phần chưa chốt trong START-HERE.md rồi tiếp tục yêu cầu của tôi.

## Nguồn lưu trữ và phiên bản đã xác minh

- GitHub: `eminentcrypto/ecorp-lms`, private. Đây là nơi tra cứu tài liệu dự án và bàn giao.
- Site chính: `appgprj_6af308f5d76881919b69100a864827a4`, tên ECORP LMS — Demo giao diện, audience chỉ owner.
- Mã nguồn Site đã push: `046373c6da5b23be8627a3721f3f18b18c5903c9`.
- Phiên bản xuất bản đã xác minh: `appgprj_6af308f5d76881919b69100a864827a4~appgver_95867a80db748191b88d3288c59021a7`.
- Deployment thành công: `appgdep_6af4fa1f80bc81919a73eb64fef2c784`, ngày 11/11/2026.
- Demo cũ https://ecorp-student-practice-20261110.flatkitten2.chatgpt.site là bản thử độc lập đầu tiên, KHÔNG dùng làm nền hiện tại.
- Supabase đã từng kiểm tra kết nối được: project `ecorp-lms`, ref `utcjytgbhrjkbixgnpxc`. Lần kiểm tra schema public trước đó chưa có bảng. Cần kiểm tra lại trạng thái hiện tại trước khi tạo/sửa database, không dựa vào thông tin lịch sử.
- Codex Cloud environment tên `ecorp-lms` đã từng xác minh runnable=true. Chat local này không tự chuyển sang Cloud.
- Không lưu token, key, mật khẩu hay thông tin xác thực trong tài liệu/repository. Kết nối phải được kiểm tra riêng ở máy/chat mới.

## Lấy lại đầy đủ source UI từ Sites

Source UI nằm trong kho nguồn riêng của Site (khác kho GitHub tài liệu). Có thể khôi phục cả source, assets, fonts và bản build mà không cần máy công ty:

1. Dùng Sites `get_site` với project_id chính xác ở trên; kiểm tra ownership/audience và phiên bản mới nhất.
2. Dùng `create_source_repository_write_credential` cho cùng Site. Giữ credential trong bộ nhớ; không in/lưu token.
3. Đọc Sites SKILL.md hiện hành. Chạy source helper `site-workflow.mjs --project-id ...` từ thư mục checkout mới/rỗng. Gửi `{credential: ...}` qua stdin; không truyền token bằng argv/file.
4. Dùng `checkout_path` được trả về, không giả định đường dẫn Windows cũ. Reuse `.openai/hosting.json`; không tạo Site mới.
5. Sau khi sửa: typecheck, build, kiểm tra UI, source helper để commit/push/package, publish private và xác minh deployment thành công. Không thay audience.

Đường dẫn máy công ty (chỉ để đối chiếu): `F:\ECORP LMS\sites\dashboard-demo\.sites-checkout`.

Source quan trọng trong checkout:
- `src/features/demo/demo-app.tsx`: menu, điều hướng, dashboard, menu đáy, sidebar thu/mở.
- `reference-dashboard.tsx`, `home-layout.css`, `reference-dashboard.css`: dashboard Student đã chỉnh chi tiết.
- `lesson-player.tsx`: Lesson 1, hai tab nội dung/bài tập, Exercise, Quiz, lưu nháp, nộp mô phỏng.
- `compact-banner.tsx`, `home-banner-time.ts`: lời chào/ngày giờ Việt Nam, avatar.
- `lesson-player.css`, `lesson-reading-layout.css`, `navigation-refresh.css`, `compact-lesson-header.css`: bố cục Lesson, đề dài, nhận diện, responsive.
- `public/images`, `public/fonts`: ảnh/logo và font SVN-Poppins đã lưu trong source Site.
- `scripts/build-demo.mjs`: build React/TypeScript demo standalone vào `dist` bằng esbuild + Tailwind/PostCSS.
- `scripts/preview-demo.cjs`: preview static cục bộ.

Lệnh đã chạy thành công trên checkout: `node node_modules/typescript/bin/tsc --noEmit`, `node scripts/build-demo.mjs dist`.
Package versions/lockfile được giữ trong source. Máy công ty thiếu npm; đã dùng pnpm để cài dependencies và build. Dùng runtime/package manager phù hợp máy mới; không hardcode đường dẫn WindowsApps.

## Mục tiêu sản phẩm và quyền

- LMS lấy LỚP làm trung tâm; khóa học cung cấp chương trình chuẩn. Một Lesson L là một buổi học thực tế.
- Học viên: tự điểm danh trong khung giờ giáo viên mở, làm bài, feedback riêng, chỉ xem điểm.
- Giáo viên: tạo tài khoản/thêm học viên vào lớp được phân công, mở bài cho cả lớp, chấm tự luận/Speaking, nhập Mid/Final/Experience phù hợp, kết thúc lớp. Không soạn nội dung chuẩn, không sửa trực tiếp điểm Lesson.
- QLCL: tạo/xóa lớp trong cơ sở được giao, quyền giáo viên ở các lớp cơ sở đó. Chỉ QLCL được cấp quyền soạn riêng mới được soạn bài.
- Admin: tạo cơ sở, chương trình/nội dung, bài tập và cấp quyền soạn cho QLCL. Các quyền chưa mô tả không được tự suy diễn.
- ECORP soạn một bộ bài chuẩn theo khóa; các lớp dùng chung nội dung theo phiên bản chương trình. Bài nộp, mở bài và điểm vẫn riêng theo lớp/ghi danh.
- Giáo viên bấm MỞ BÀI CHO CẢ LỚP. Xuất bản nội dung không tự mở bài; mở điểm danh và mở bài tập là hai thao tác khác nhau.
- Phân quyền phải ở server/RLS; không chỉ ẩn nút UI. Không hard-delete lịch sử lớp khi chưa chốt chính sách.

## Cấu trúc bài tập đã chốt

`Lesson → Bài tập → Exercise → Quiz`.

Exercise là phần có yêu cầu/ngữ liệu chung; mỗi Exercise có nhiều Quiz, mỗi Quiz là mục trả lời và chấm điểm. Không nhầm Quiz với toàn bộ bài tập.

Trước mắt ưu tiên bốn nhóm:
1. Trắc nghiệm một/nhiều đáp án.
2. Nối từ/câu.
3. Điền từ trực tiếp trong đoạn văn/hội thoại.
4. Nghe rồi chọn đáp án/trả lời câu hỏi.

Sau đó mới mở rộng sắp xếp từ/câu, tự luận, ghi âm Speaking. Listening/Reading có ngữ liệu chung text/image/audio; có thể nhiều kiểu Quiz dưới cùng Exercise. Các dạng mở rộng nằm trong yêu cầu tổng thể nhưng chưa được triển khai backend.

Điểm tối đa đặt khi soạn ở từng Quiz; cộng lên Exercise và bài tập. Ví dụ bài 10 điểm có 7 quiz mỗi quiz 1 điểm, một tự luận 3 điểm; không hardcode tỷ lệ 70/30.

## Công thức điểm xác nhận

- Lesson = tổng điểm đạt ở các bài được tính / tổng điểm tối đa các bài đó × 10. Không lấy trung bình không trọng số của bài có thang điểm khác nhau.
- Thông thường: Tổng kết = (TB Lesson + Mid + Final) / 3.
- Chỉ Giao tiếp — Level 1: Elementary: TB Exp = (Exp1 + Exp2 + Exp3 + Exp4) / 4; Tổng kết = (TB Lesson + TB Exp + Mid + Final) / 4.
- Giáo viên nhập 4 điểm Experience riêng, không chỉ nhập một TB Exp.
- Quiz tự động chấm, tự luận/Speaking giáo viên chấm phần trả lời; hệ thống suy ra Lesson. Không cho sửa trực tiếp Lesson.
- Còn bài cần giáo viên chấm thì chờ chấm, không tự tính thiếu thành 0. Điểm thiếu là null.
- Công thức gắn bằng policy ID/version, không so tên khóa để chọn công thức.

## Quyết định UI/UX mới nhất — ưu tiên hơn mockup cũ

- Demo dashboard Student là nền đã chốt, không dựng lại theo mockup gốc hay style mới.
- Màu chính `#0C4FB3`, font SVN-Poppins có sẵn trong assets. Xanh nhạt cho lựa chọn/tab chưa chọn, xanh chính cho trạng thái chọn; vùng đọc nền sáng.
- iOS-inspired, thẻ bo mềm, bóng nhẹ, xanh ECORP. Đề dài cần font đọc rõ, không thu nhỏ để nhét nội dung.
- Menu Bài tập đã đổi thành Bài học. Demo Lesson 1: Who are you?, hai tab Nội dung bài học / Bài tập. Nội dung chỉ minh họa ngắn; ưu tiên UI bài tập.
- Mỗi lần hiển thị một Exercise, các Quiz liên quan cùng vùng trả lời. Chuyển Exercise bằng số 01–04, có tiến độ và trạng thái trả lời đủ (không ngụ ý trả lời đúng).
- Hai cột đề/ngữ liệu và Quiz cân bằng, cuộn độc lập trên desktop; giữ đoạn văn và các ô điền liền nhau. Không dùng cột trái làm khối trang trí khẩu hiệu lớn.
- Không có cột thông tin phụ thứ ba bên phải.
- Header mới: banner nền như trang chủ, thu gọn khoảng 64px; lời chào và tên bên trái, ngày giờ Việt Nam và avatar bên phải. Cùng container/padding với nội dung nên thẳng hàng.
- Avatar mở menu tài khoản; không bấm avatar là đăng xuất ngay. Nút Đăng xuất trong demo hiện disabled vì không có session LMS thật.
- Who are you? giữ riêng, giảm 2px so với trước (desktop 30px, mobile 25px). Bỏ LET’S START WITH YOU và dòng Lesson 01 · Chào hỏi & giới thiệu bản thân vì đã có breadcrumb.
- Breadcrumb + tên Lesson bên trái, hai tab bên phải trên desktop. Tên Exercise, nút số, tiến độ và menu các phần gộp trong đầu thẻ. Không tái tạo nhiều hàng thừa khiến bài nằm sâu.
- Sidebar desktop có nút thu/mở, lưu lựa chọn trên trình duyệt. Thu gọn dùng logo biểu tượng ECORP (asset `ecorp-symbol.png`, đã copy từ ảnh user gửi), mở rộng dùng logo đầy đủ.
- MOBILE: menu luôn cố định dưới màn hình, cả trang chủ lẫn bài học. 5 mục trực tiếp: Dashboard, Bài học, Thông báo, Tài liệu, Hỗ trợ. Không còn menu Thêm. Sidebar trái ẩn. Chừa safe-area và khoảng tránh che nút bài làm.
- Mobile banner: lời chào/tên trái, ngày nhỏ dưới lời chào, avatar phải. Tabs xuống hàng gọn. Đề trên/đáp án dưới, đề có chiều cao giới hạn khi dài.
- Mọi câu động viên kiểu “Cứ tự tin thử sức…” dùng đúng: **With ECORP, be your better version.**

## Đã làm và giới hạn thực tế

- Demo tương tác: chuyển tab, 4 Exercise, chọn một/nhiều đáp án, nối cặp, điền từ, listening demo, localStorage draft, tiến độ, cảnh báo mục bỏ trống, nộp mô phỏng.
- Draft chỉ trên trình duyệt/thiết bị hiện tại; không đồng bộ bài làm giữa máy. File/thư mục local và chat local cũng không tự đồng bộ.
- Không có lưu bài/điểm/đăng nhập LMS thật trong demo này. Không coi menu mở bài, điểm hay trạng thái mẫu là backend phân quyền.
- Listening dùng speechSynthesis trình duyệt, đã có trường hợp không phát trong browser kiểm tra; có thông báo lỗi và transcript. Bản production phải dùng audio ECORP tải lên.
- Đã chạy TypeScript và build thành công; đã xem trực quan desktop/mobile, thử sidebar thu/mở, menu Thêm, avatar, câu trả lời, nối cặp, điền từ, tiến độ, nộp mô phỏng và hai vùng cuộn.
- Đã publish private thành công phiên bản ở mục đầu. Không khẳng định backend/security/end-to-end production đã được kiểm thử.

## Chưa chốt — không tự coi là chính sách

- Điểm từng phần cho multi-select/matching/ordering; quy tắc đáp án điền từ, chuẩn hóa dấu/case; nhập câu ngắn tự chấm hay giáo viên chấm theo từng dạng.
- Số lần làm, lần được tính điểm, deadline, đóng/mở lại bài, missing/absent policy, scale Mid/Final/Exp, làm tròn và điều kiện công bố.
- Quy trình duyệt bài của QLCL, cập nhật phiên bản cho lớp đang học.
- Feedback: ai đọc, ẩn danh hay không; điểm danh: thời lượng, đi muộn/nghỉ phép/sửa; invite/reset tài khoản; chuyển lớp, bảo lưu; xóa/khóa/mở lại lớp.

## Hướng tiếp tục

1. Người dùng review bản header gọn mới nhất, chỉnh UI nếu yêu cầu. Không tự triển khai backend lớn khi họ chỉ yêu cầu chỉnh giao diện.
2. Chốt chi tiết bốn định dạng Quiz và quy tắc chấm còn thiếu.
3. Xây schema versioned và RLS, trình soạn tập trung cho Admin/QLCL được quyền; từng lát cắt có dữ liệu thật.
4. Luồng đầu: soạn → xuất bản bài chuẩn → giáo viên mở lớp → học viên nộp → chấm → tính Lesson → xem điểm đúng quyền.

## Mốc tiến trình

- 10/11: phân tích lớp/cơ sở/vai trò; sửa công thức điểm; thiết lập GitHub/Supabase/Cloud; demo học viên làm bài độc lập đầu tiên.
- Tối 10/11 ở máy nhà: dashboard Student demo chính được chỉnh đến phiên bản 7. Đã tìm lại Site qua metadata; không khôi phục được nguyên văn chat máy nhà từ máy công ty.
- 11/11: nối Lesson 1 vào demo chính; chốt 4 dạng; hai cột đề dài/Quiz; style trang chủ, màu mới, logo, menu đáy, sidebar linh hoạt; cuối cùng gom header ba hàng và thêm avatar.

Từ nay sau mỗi phiên làm việc: cập nhật file này và lưu source Site/commit đã xuất bản. Chỉ khẳng định đã lưu lên cloud sau khi đọc lại remote/kiểm tra deployment.

## Kiểm tra tiếp tục trên Cloud — 11/11/2026

- Đã fetch tài liệu mới nhất từ GitHub main và đọc lại tài liệu bàn giao trước khi tiếp tục.
- Đã khôi phục source Site tại commit `b2dfc932498c449e4dfe89a99b902cfadd47976f`, đúng mốc bàn giao; checkout Cloud hiện ở `/workspace/sites/ecorp-lms-demo`. Đường dẫn này là của phiên Cloud, không phải đường dẫn dùng chung mọi máy.
- Đã chạy thành công `node node_modules/typescript/bin/tsc --noEmit` và `node scripts/build-demo.mjs /tmp/ecorp-current-ui-check` trên source được khôi phục. Build kiểm tra nằm riêng trong `/tmp`, không sửa bản `dist` đã xuất bản.
- Chưa thay UI, chưa xuất bản phiên bản Site mới, chưa sửa database trong phiên tiếp tục này. Bước tiếp theo vẫn là review UI bài học/bốn dạng bài và chốt quy tắc còn thiếu.
- Nhánh GitHub `codex/first-learning-slice` / PR #1 chứa baseline ứng dụng cũ và tài liệu đã đồng bộ; không dùng frontend cũ của nhánh này để ghi đè source Site mới hơn.

## Cập nhật menu và ba trang phụ — 11/11/2026

- Menu desktop/mobile thống nhất đúng năm mục: Dashboard, Bài học, Thông báo, Tài liệu, Hỗ trợ. Khóa học/Bảng điểm không còn trong menu; các liên kết xem từ dashboard vẫn giữ.
- Chữ, icon, khoảng cách và trạng thái menu Bài học dùng chung CSS với Dashboard (SVN-Poppins).
- Ba trang Thông báo/Tài liệu/Hỗ trợ dùng cùng màu, font, banner gọn, container và thẻ với demo gốc. Có bộ lọc/tìm thông báo, trạng thái đã đọc trong trang; xem tài liệu mẫu bằng dialog; FAQ và form hỗ trợ mô phỏng. Không gửi yêu cầu thật, chưa kết nối backend.
- Đã kiểm tra TypeScript, build, diff; duyệt trực quan desktop và responsive qua browser zoom, thử thông báo chi tiết, dialog tài liệu/Escape, form mẫu và chọn đáp án Lesson. Chưa kiểm tra trên thiết bị điện thoại thật.
- Source Site commit `7b05282443c52a67eee26883198c90623178cbba`, phiên bản 12; deployment thành công `appgdep_6af47e668b888191bb23fb79fcaae0f3`. Source mới gồm `student-pages.tsx` và `student-pages.css` trong `src/features/demo/`.
- GitHub lưu bàn giao; source UI hiện hành vẫn ở repository riêng của Site, không ghi đè bằng frontend cũ trong PR #1.

## Trang khóa học và lộ trình 15 Lesson — 11/11/2026

- Menu Bài học mở trang Khóa học của tôi, có card Tiếp tục học, tab Đang học/Đã kết thúc và tìm khóa.
- IELTS Foundation mở trang chi tiết khóa: danh sách 15 Lesson dạng accordion, vùng tiến độ/thông tin lớp bên cạnh. Tất cả Lesson giả định đã mở cho demo; không đổi quy tắc giáo viên mở bài của sản phẩm thật.
- Lesson 1 Who are you? nối vào nội dung và bốn Exercise hiện có; có thể vào thẳng tab Nội dung hoặc Bài tập. Lesson 2–15 chỉ tên/cấu trúc minh họa, không dựng nội dung.
- Khi vào Lesson, sidebar chính thu nhỏ; có nút quay về khóa và ngăn Danh sách bài học. Nháp Lesson vẫn dùng localStorage hiện tại. Chọn Lesson 1 trong ngăn chỉ đóng ngăn, giữ bài đang xem.
- Thumbnail khóa trên Dashboard và trang khóa dùng chữ trực tiếp, tỷ lệ 4:3, nền xanh, viền bo nhẹ theo ảnh tham chiếu. Ghi tên IELTS Foundation / General English A2 / General English A1 / Pre-IELTS tương ứng. Không cần gọi dịch vụ ảnh bên ngoài.
- Tiến độ khóa và danh sách đều là mẫu UI; chưa nối dữ liệu. Dashboard giữ các số liệu minh họa cũ, trang khóa dùng lộ trình 15 bài để review bố cục, chưa đồng nhất thành dữ liệu chương trình thật.
- Source: `course-pages.tsx`, `course-pages.css`, `course-thumbnail.tsx`, `course-thumbnail.css`; điều hướng tích hợp trong demo-app, bổ sung vào lesson-player và reference-dashboard.
- TypeScript, build standalone và git diff --check đã qua. Browser QA lần này chưa xác minh: preview daemon lỗi relay readiness; Chrome mở Site báo ERR_TUNNEL_CONNECTION_FAILED. Không khẳng định đã kiểm tra trực quan/responsive hoặc tương tác trên browser cho bản mới.
- Đã push source Site `8f98e3e451a4342cadd82fce86f1e41d6878caf1`; Sites xác nhận deployment succeeded `appgdep_6af48f5678d08191be894ba99d74e726`, giữ owner-private và URL cũ.

## Thu gọn overview Dashboard — 11/11/2026

- Bỏ sọc dọc trang trí trong thumbnail xanh trên toàn demo.
- Giảm chiều cao hai card Khóa đang học/Tiến độ khóa học bằng khoảng cách gọn hơn, thumbnail tối đa 112px (4:3), vòng tiến độ 78px; giữ cỡ chữ. Mục tiêu giảm khoảng 20%, chưa đo trực quan do browser Cloud đang lỗi kết nối ở lần kiểm tra gần nhất.
- Typecheck/build/diff check qua; source `2f318e7863a92abbad733c24d48ba5d4e001fa8e`, deployment succeeded `appgdep_6af492ca196c81919010a27459aface8`.
- CHƯA XONG: thay avatar bằng ảnh người dùng gửi inline. Ảnh thấy trong chat nhưng không có file ID/path truy cập qua tools và không có trong workspace. Cần người dùng đính kèm JPG/PNG dạng tệp; không tạo ảnh thay thế hoặc tuyên bố đã thay. Giữ avatar cũ đến khi nhận được file.

## Tên khóa đã học mới — 11/11/2026

- Theo đúng thứ tự: Level 1: Elementary; Level 0: Starter; Level 2: Pre-Intermediate. Đồng bộ Dashboard, thư viện khóa và chữ trên thumbnail; giữ điểm mẫu hiện tại.
- Build/TypeScript/diff check qua. Source Site `0578839d32ed5fc3f81af33c38b7414e03e20303`, deployment succeeded `appgdep_6af49417c5308191b2054ee55386be07`.
- Avatar vẫn chưa thay: người dùng đính kèm `avatar.jpg` nhưng metadata chỉ có đường dẫn Windows `E:/ECORP LMS/avatar.jpg`, không có file ID/path Cloud có thể đọc; tìm trong workspace không thấy tệp. Cần bản file truy cập được, ví dụ upload vào GitHub `public/images/avatar.jpg`. Không yêu cầu gửi lại inline cùng cách mà không giải thích lỗi chuyển tệp.

## Avatar đã thay — 11/11/2026

- Đã giải quyết việc chuyển ảnh: lấy trực tiếp `references/avatar.jpg` từ GitHub main, blob `11c3b9022b283a000104981003a60bc386e37b5e`.
- Site lưu bản gốc tại `public/images/student-avatar.jpg`, build copy sang dist; Dashboard và CompactBanner đều dùng JPG mới. Không chỉnh sửa/generate lại ảnh người dùng.
- TypeScript/build/diff check qua; đã xem và xác nhận đúng ảnh gốc. Source `c5e3b85a7848e8140d32ba0e3dd19deb60d82dc6`, deployment succeeded `appgdep_6af494bbbfac8191bf8227af80315c25`. Các ghi chú avatar chưa xong phía trên chỉ là lịch sử, không còn là việc chờ xử lý.

## Tinh gọn header khóa và giới thiệu — 11/11/2026

- Dashboard: bỏ khung/viền/padding nền ngoài thumbnail, giữ panel xanh; thumbnail khóa đang học tối đa 96px. Metadata lớp/GV tăng 1.5px lên 12.5px, giá trị IELTS F24.11 và Ms. Lan Anh in đậm; nhãn Lớp/GV normal. Yêu cầu mới nhất là BOLD, thay cho đề nghị viết hoa trước đó.
- CourseDetail: bỏ YOUR LEARNING JOURNEY, hai câu mô tả dưới tên khóa và TỪNG BƯỚC TRÊN HÀNH TRÌNH. Chữ 15 Lesson/Ms. Lan Anh tăng 1.5px ở từng breakpoint.
- Card Hành trình của bạn đổi hẳn thành Giới thiệu khóa học, bốn câu tiếng Anh về nền tảng kỹ năng, từ vựng/ngữ pháp và luyện tập. Không còn progress/CTA trong card này; vẫn vào học từ Lesson hoặc card tiếp tục ở trang thư viện.
- TypeScript/build/diff check qua; chưa xác minh browser mới do lỗi kết nối Cloud đã ghi trước. Source Site `ee8c0cd6c0d39127f724083bfede54d0e44d2659`, deployment succeeded `appgdep_6af4965555c081919a80ce7322356e0f`.

## Banner Anh quốc và liên kết khóa — 11/11/2026

- Dashboard: nhãn Đang học đặt bên phải cùng hàng tiêu đề Khóa đang học. Nội dung thumbnail/tên khóa căn giữa theo chiều dọc vùng body. Thumbnail, tên khóa và mũi tên đều mở CourseDetail; dùng button có focus bàn phím.
- CourseDetail: bỏ thumbnail ở header; banner thông tin gọn (min-height 124px desktop, 110–112px mobile), xanh bên trái chuyển mượt sang kiến trúc Big Ben bên phải. Asset được tạo bằng imagegen, lưu `public/images/ielts-uk-banner.png`, build copy vào dist. Đây là minh họa, không phải ảnh cơ sở ECORP.
- Giới thiệu khóa chỉ còn hai câu đầu; bỏ hai câu Develop listening… và Build confidence… theo yêu cầu.
- TypeScript/build/diff check qua; browser vẫn chưa xác minh cho bản mới (giới hạn Cloud trước đó). Source `ba6269ef72042133c637fc22fc6cc8e85439e994`, deployment succeeded `appgdep_6af49806e87c81918582794258e9aff2`.

## Nút Lesson rõ hơn — 11/11/2026

Nút Vào học/Làm bài trong accordion khóa học dùng xanh #0C4FB3, chữ trắng. Nhãn Nội dung bài học/Bài tập tăng từ 11px lên 12.5px, màu #111, opacity 1. TypeScript/build/diff check qua; chưa xác minh browser mới. Source `14a3d3cebe414d3b7aac183babb18ad0ef42542e`, deployment succeeded `appgdep_6af498d49af0819196d2968c745dfc69`.

## Chữ trang chi tiết khóa dễ đọc hơn — 11/11/2026

Scope `.course-detail-page`: tăng khoảng 1.5px và làm đậm màu chữ thông tin lớp (11.5px), giới thiệu (14px), mô tả/nhãn Lesson, breadcrumb, chip và các chữ phụ; metadata banner vẫn trắng rõ trên nền xanh. Giữ responsive với cỡ chữ riêng từng breakpoint. TypeScript/build/diff check qua, chưa xác minh browser mới. Source `e2082de424ef41a7fba251b7283aeee9b6e9c78b`, deployment succeeded `appgdep_6af49975d9cc8191a75d70e604672b56`.

## THỬ bảng màu mới ngoài Dashboard — 12/11/2026 (giờ Việt Nam)

- Người dùng yêu cầu thử, bắt buộc lưu bản cũ để back nếu không hợp. BẢN KHÔI PHỤC: Sites version 21, ID `appgprj_6af308f5d76881919b69100a864827a4~appgver_5c79477700b08191b9b2f36870d4bb0e`, source `e2082de424ef41a7fba251b7283aeee9b6e9c78b`. Đã xác minh version có archive build. Có thể deploy_private_site_version với ID này để khôi phục ngay. Sau đó revert commit thử màu trong source để các chỉnh sửa tiếp theo không khôi phục nhầm bảng màu thử.
- Có thêm bản bundle/source archive tại `/workspace/sites/ecorp-backups/pre-color-v21*`, chỉ là bản local bổ sung. Durable restore point là saved version và source Git trên cloud. Hướng dẫn chi tiết trong source Site `docs/ui-color-experiment.md`.
- CSS thử màu riêng `color-experiment.css`, chỉ bật khi tab khác home. Dashboard không nhận class này, giữ nguyên. Tím cho học/nội dung, cam cho bài tập/hoạt động, xanh ngọc cho tài liệu/ôn tập; nút chính/trạng thái đang chọn vẫn xanh ECORP. Card trắng rõ hơn, chữ đậm, các trang thông báo/tài liệu/hỗ trợ và Lesson có accents đa dạng hơn.
- Make a connection: Useful expressions và giải thích tăng 1px; text ô nối tăng 1.5px. Đang chọn xanh đậm/chữ trắng; từng cặp đã nối dùng chung màu viền/badge tím/xanh ngọc/cam với ký hiệu A/B/C, không dấu tick. Số Exercise vẫn là số khi làm đủ, không thay bằng tick.
- Đã chạy TypeScript/build/diff check thành công. Preview static qua sites-preview tiếp tục lỗi relay readiness, chưa xác minh trực quan/tương tác/responsive bằng browser cho bản này. Không nói đã có browser QA.
- Source thử màu `3391617179168c67914096b409ad915dbc363a81`, deployment succeeded `appgdep_6af4f7c548988191a9290eae453d5aa3`, giữ owner-private và URL cũ. Đây là bản đang chờ người dùng review, chưa coi bảng màu là quyết định cuối cùng.

## Hủy bảng màu thử, trở lại trắng–xanh — 12/11/2026

- Người dùng không thích bản 22 nhiều màu. Đã bỏ color-experiment.css và class; dùng blue-refinement.css để trở lại surfaces gốc và tăng điểm nhấn xanh ECORP. Không tím/cam/xanh ngọc. Dashboard giữ nguyên.
- Bỏ viền màu trang trí trên đầu card sidebar phải. Các cỡ chữ tăng trước đó được giữ, gồm matching trái +1px/phải +1.5px và toàn bộ typography CourseDetail đã chốt.
- Matching dùng đồng nhất xanh: ô đang chọn xanh đậm/chữ trắng, ô đã ghép nền xanh nhạt/viền xanh rõ và badge A/B/C. Không dùng dấu tick, không có màu riêng từng cặp. Chọn phương án một màu theo yêu cầu thay thế của người dùng, chưa thêm đường nối SVG.
- Mốc version 21 gốc vẫn được lưu; hướng dẫn rollback trong docs/ui-color-experiment.md của source Site. Bản nhiều màu chỉ là lịch sử đã bị từ chối.
- TypeScript/build/diff check qua, chưa xác minh browser mới do giới hạn preview đã ghi. Source `046373c6da5b23be8627a3721f3f18b18c5903c9`, deployment succeeded `appgdep_6af4fa1f80bc81919a73eb64fef2c784`.
