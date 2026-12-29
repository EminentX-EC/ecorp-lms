# Mẫu nhập bài tập ECORP

Dùng cấu trúc của Lesson 2 cho cả hai bài mẫu. Một bài tập gồm các Part có thứ tự. Mỗi Part chứa nguồn dùng chung và các Task có thứ tự. Task nhóm các Question cùng hướng dẫn. Question là đơn vị trả lời và tính điểm. Mọi Question đều bắt buộc.

## Các sheet đề xuất

| Sheet | Cột bắt buộc | Cột bổ sung |
| --- | --- | --- |
| BaiTap | ma_bai, ma_khoa, ma_lesson, tieu_de | ghi_chu |
| Parts | ma_bai, ma_part, thu_tu, tieu_de | noi_dung, anh, audio, transcript |
| Tasks | ma_part, ma_task, thu_tu, huong_dan | mau_trinh_bay |
| Questions | ma_task, ma_cau, thu_tu, dang_cau, diem_toi_da | de_bai, vi_tri_o_dien, so_lua_chon |
| LuaChon | ma_cau, ma_lua_chon, thu_tu, noi_dung | |
| DapAn | ma_cau, gia_tri | |

## Quy ước

- Dùng mã ổn định, không dùng số dòng Excel làm mã. Phân biệt thứ tự hiển thị với mã.
- Part chứa đoạn đọc, ảnh hoặc audio dùng chung. Đặt mỗi media dưới dạng link hoặc ID tài nguyên. Transcript chỉ xuất hiện ở lượt đã nộp.
- Dạng câu gồm chon_mot, chon_nhieu, noi_cap, dien_ngan, viet_doan và nop_link. Dạng điền bảng dùng cùng câu điền ngắn, thêm vị trí ô trong mẫu trình bày của Task.
- Mỗi lựa chọn hoặc biến thể đáp án là một dòng. Với nhiều lựa chọn, mỗi dòng đúng dùng mã lựa chọn. Với điền ngắn, mỗi dòng là một cách viết được chấp nhận.
- Bài viết có thể chia nhiều ô dẫn dắt và vẫn tính một Question, giống Writing Lesson 2. Định dạng hướng dẫn, bước chữa bài và cách chấm là phần cần chốt riêng.
- Điểm tối đa cấu hình theo câu. Điểm cả bài cộng từ các câu. Giữ bản gốc và bản nháp khi duyệt nhập. Bài đã có lượt nộp cần lưu phiên bản khi sửa nội dung.

## Ví dụ theo Lesson 2

| ma_part | ma_task | ma_cau | dang_cau | Ý nghĩa |
| --- | --- | --- | --- | --- |
| reading-1 | vocabulary | read1 | chon_mot | Một câu ABCD dùng đoạn đọc chung |
| reading-1 | matching | read6 | noi_cap | Một cặp nối, dùng danh sách đáp án của Task |
| listening-1 | tour | listen1 | dien_ngan | Ô Tour type trong bảng |
| writing-1 | guided | response | viet_doan | Một bài viết chia bốn ô hướng dẫn |

Đây là đặc tả để đối chiếu mẫu Excel với Phòng Sản phẩm. Mẫu chưa xác định bảng quy đổi điểm, quy tắc chấm biến thể hoặc cách nhập định dạng Word.

### Tiêu đề Task khi nhập Word

Dùng **Question** khi Task có một câu và **Questions** khi có từ hai câu trở lên, ví dụ `Task 1 – Questions 1–5` và `Task 2 – Question 6`. Giữ nguyên số câu và nội dung đề.
