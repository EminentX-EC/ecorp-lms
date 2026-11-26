# ECORP LMS — mở file này để tiếp tục dự án

Cập nhật: 11/11/2026, giờ Việt Nam. Đây là tài liệu bàn giao quyết định và trạng thái công việc, không phải bản xuất nguyên văn lịch sử chat.

## Đang dùng phiên bản 81 — 26/11/2026

- Học viên: hai card Khóa đang học/Tiến độ khóa học width 50/50 từ desktop 751px trở lên; mobile vẫn xếp dọc. Tiêu đề các grid weight 600.
- Chỉ các khối lớn (Bảng điểm, Các khóa đã học, Bài tập, Thông báo) giữ bóng rõ; giảm bóng thẻ Tiến độ, thống kê và thẻ khóa nhỏ. Giữ viền khóa đang học dày hơn và thanh 100% từ bản 80.
- Thay ảnh kiến trúc thật trong banner Khóa đang học bằng minh họa Big Ben tông xanh tạo bằng imagegen. Asset `public/images/course-bigben-illustration.png`; ảnh vẽ minh họa, không phải ảnh cơ sở ECORP.
- TypeScript/build/diff check qua. Đã xem ảnh minh họa gốc; chưa xác minh browser UI mới do giới hạn preview ghi ở bản 80.
- Source `0ceebb64c1c0eae02bdc829a91765baf5454cf2d`; saved version `appgprj_6af308f5d76881919b69100a864827a4~appgver_e95340c2999c8191b33802ce241d986a`; deployment succeeded `appgdep_6b080aaef00c8191950814899804f7a8`. Giữ URL/audience public hiện tại.

## Cập nhật trước — 26/11/2026, phiên bản 80

- Lấy source Site mới nhất bản 79 làm nền, giữ nguyên các thay đổi dashboard/role đã có. Các khóa đã học thêm Hoàn thành 100% và thanh xanh, giữ tên/icon/lộ trình và cuộn ngang trên màn hình nhỏ. Tiến độ 100% chỉ là dữ liệu minh họa cho nhóm khóa đã học.
- Viền thẻ Khóa đang học dày 2px, bóng các card trong grid rõ hơn vừa phải. Không thêm các widget trong ảnh tham chiếu vào sản phẩm.
- Dải dưới bảng điểm tại hai vùng cố định kéo dài đúng màu từng cột xuống khoảng đệm scrollbar. Bên trái khớp độ rộng nhãn theo container 83/65/36px; bên phải khớp bốn cột 25%. Chỉ Lesson cuộn ngang như trước.
- TypeScript, standalone build và git diff --check qua. npm ci dùng cache /tmp vì thư mục cache mặc định không ghi được. Preview sites-preview bị lỗi relay readiness, chưa xác minh trực quan browser cho bản mới.
- Source Site `ea976a78d3edbb077c823cd042ae8d73c85346f8`; version ID `appgprj_6af308f5d76881919b69100a864827a4~appgver_6125f50cc73c8191b33241e9bbfb071c`, deployment succeeded `appgdep_6b08065eb93c8191b02d3cb85ed932cc`.
- Audience hiện tại là public theo get_site (đã thay từ trước), giữ nguyên. Demo https://ecorp-lms-ui-demo-20261110.flatkitten2.chatgpt.site/ . Bản 79 và source `d5dda7e4a4890d9dc3da3d908444c82ea1acdde9` vẫn là mốc phục hồi.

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
- Mã nguồn Site đã push: `b2dfc932498c449e4dfe89a99b902cfadd47976f`.
- Phiên bản xuất bản đã xác minh: `appgprj_6af308f5d76881919b69100a864827a4~appgver_ecb59381333c81919f325c93b96a0cb4`.
- Deployment thành công: `appgdep_6af438566e0881919d89c12a9c28ad8f`, ngày 11/11/2026.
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
- MOBILE: menu luôn cố định dưới màn hình, cả trang chủ lẫn bài học. 5 mục: Trang chủ, Khóa học, Bài học, Bảng điểm, Thêm; Thêm mở Thông báo/Tài liệu/Hỗ trợ. Sidebar trái ẩn. Chừa safe-area và khoảng tránh che nút bài làm.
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

