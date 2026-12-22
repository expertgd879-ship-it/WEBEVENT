# Quy tắc làm việc cho dự án F-LensCamp

## Công nghệ \& Kiến trúc

* Chỉ dùng HTML, CSS, JavaScript thuần và Google Apps Script (kết nối Google Sheets).
* Không tự ý cài thêm framework nặng (React, Next.js, TypeScript...) hoặc thư viện ngoài nếu chưa hỏi và được đồng ý.
* Tách bạch rõ ràng: giao diện (HTML/CSS), logic phía client (JS), và script kết nối Google Sheets (Apps Script).

## Quy trình làm việc

* Trước khi tạo hoặc sửa bất kỳ file nào, phải giải thích ngắn gọn kế hoạch thay đổi và chờ duyệt.
* Chỉ sửa đúng phần được yêu cầu; không tự ý viết lại hoặc xóa code đang chạy ổn ở chỗ khác.
* Làm theo từng bước nhỏ (ưu tiên mock data trước, nối Google Sheets sau).

## Phong cách code

* Chia hàm rõ ràng, đặt tên biến/hàm dễ hiểu.
* Thêm comment ngắn gọn bằng tiếng Việt ở các đoạn logic quan trọng (xử lý Login, khôi phục dữ liệu, gọi API Google Sheets) để dễ đọc và tự kiểm soát code.
* Không hardcode dữ liệu nhạy cảm hay URL API trực tiếp vào nhiều nơi (gom vào một chỗ cấu hình dễ sửa).

