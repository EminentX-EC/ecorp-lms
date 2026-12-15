# Soạn bài tập từ Word

Trong Đào tạo, mở Bài tập của Lesson rồi tải [Word mẫu](../../v2/public/templates/ECORP-Worksheet.docx). Chọn dạng bài bằng Microsoft Word bản máy tính. Giữ dòng Type khi sao chép cả nhóm câu. Dùng số gõ trực tiếp thay cho danh sách tự đánh số của Word.

- Dùng **Heading 2** cho PART và **Heading 3** cho TASK. Bật **View → Navigation Pane → Headings** để chuyển nhanh giữa các mục.
- Mỗi đề có ít nhất một PART, mỗi PART có số riêng. Đặt bài đọc ngay dưới tiêu đề.
- LMS lấy nguyên dòng Heading 3 làm tên Task, ví dụ **TASK 1 – Questions 1–2 – Finding specific information**. Có thể dùng tiêu đề không đánh số. Đặt Type ở dòng tiếp theo.
- Nếu không chia nhóm, đặt Type ngay sau bài đọc. LMS tạo nhóm nội bộ và ẩn tiêu đề nhóm.
- Sau Type có thể thêm `Description: Read the passage about the library of things.` trước hướng dẫn.
- Viết hướng dẫn trên dòng Instructions: riêng. Dùng Minimum words: 150 hoặc Maximum words: 2 trước câu đầu tiên nếu cần.
- Số câu trong cùng Part không trùng. Sang Part mới có thể đánh lại từ 1.
- Đáp án đặt sau dòng ANSWER KEY, chia theo PART. Cũng có thể dùng tệp đáp án riêng bắt đầu bằng PART 1. Không gửi cả hai. Thiếu key vẫn sửa và lưu nháp được.

| Type | Cách nhập | Ví dụ đáp án |
|---|---|---|
| Single Choice | Câu 1. rồi từng phương án A. B. C. | 1. B |
| Multiple Choice | Từng lựa chọn một dòng | 1. A, C |
| True False Not Given | Chỉ nhập câu nhận định | 1. NOT GIVEN |
| Yes No Not Given | Chỉ nhập câu nhận định | 1. YES |
| Gap Filling | Đặt (1) ______ trong văn bản | 1. colour / color |
| Table Completion | Dùng bảng Word, mỗi ô một đoạn, không gộp ô. Đặt (1) ______ ở vị trí điền. | 1. 14 |
| Matching | Bank: Apple \| Pear rồi các câu đánh số | 1. B |
| Word Bank | Bank: tea \| coffee rồi đoạn văn có (1) ______ | 1. A |
| Ordering | Đánh dấu từng phần A. B. C. | 1. B > A > C |
| Short Answer | Câu hỏi đánh số | 1. seven / 7 |
| Diagram | Câu đánh số rồi chèn ảnh và đặt vị trí trong trình sửa | 1. gate |
| Writing | Đề đánh số và số từ tối thiểu | 1. Self |
| Speaking | Đề đánh số, ghi âm thử trong Preview | 1. AI |

Tổng dung lượng tối đa 4 MB. Kiểm tra lại ảnh, âm thanh, gạch chân và định dạng khi chuyển từ Word. Phương thức AI hoặc Self được lưu như cấu hình dự kiến, chưa tự chấm.

Khi dùng AI, văn bản được gửi tới dịch vụ đã cấu hình. Loại bỏ dữ liệu cá nhân trước khi gửi. Đối chiếu lại nội dung và đáp án. Chỉ người biên soạn được cấp quyền mới mở được tính năng này.

Chọn Key Answers trong bản xem trước để đối chiếu. Nhấn từng đáp án để sửa. AI chỉnh sửa chỉ đề xuất thay đổi nội dung chữ. Bấm Áp dụng sau khi xem khác biệt. Có thể hoàn tác trước lần chỉnh tiếp theo. Lưu bản nháp không phát bài cho lớp.

Tạo lại mẫu bằng lệnh `python3 scripts/exercise-template.py` từ thư mục gốc sau khi cài python-docx.

### Rà soát bài tập

Sau khi nhập, mở từng cảnh báo để tới đúng câu trong Preview. Chọn **Sửa** để sửa trực tiếp. Các lỗi đỏ được kiểm tra lại khi sửa, còn các nhận xét vàng có thể xác nhận bằng **Đã kiểm tra** sau khi đối chiếu. Lưu bản nháp để giữ kết quả. Số câu không có cảnh báo không phải cam kết đáp án đúng.

Nhập theo mẫu chỉ chạy kiểm tra cấu trúc. **AI Review** trong Preview gửi nội dung và đáp án để rà soát sau khi người soạn đồng ý. Khi chọn AI phân tích Word tự do, AI được yêu cầu báo các điểm chưa rõ ngay trong lần nhập. Nhận xét không thay đổi đáp án. Quyền mặc định thuộc Admin. Nhân sự được cấp cả quyền truy cập Đào tạo và biên soạn bài tập có thể dùng trong phạm vi được giao.
