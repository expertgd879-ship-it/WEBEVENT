# Hướng dẫn kết nối Google Sheets cho F-LensCamp · Hội Xuân

Hiện tại web đang chạy bằng dữ liệu mẫu (`USE_MOCK_DATA: true` trong `js/config.js`) để bạn duyệt giao diện và luồng bình chọn trước. Khi chốt xong, bạn chỉ cần làm theo 4 bước ngắn gọn dưới đây để nối sang Google Sheets thật.

---

## 1. Cấu trúc 3 tab trong Google Sheets

File Google Sheets gồm đúng 3 tab (có thể tự tạo tự động bằng hàm `setupSheets()` trong `apps-script/Code.gs`):

### Tab `Users` (Lưu đăng nhập & khôi phục cả 3 lựa chọn)
| Cột | Header | Ghi chú |
|---|---|---|
| A | `user_id` | Mã định danh duy nhất (MSSV / Email / `SDT-...`) |
| B | `full_name` | Họ tên |
| C | `email` | Email |
| D | `phone` | SĐT |
| E | `class_or_unit` | Lớp / Đơn vị |
| F | `voted_single_id` | Mã bài **Ảnh đơn** đã bình chọn |
| G | `voted_album_id` | Mã bài **Bộ ảnh** đã bình chọn |
| H | `voted_favorite_id` | Mã bài **Yêu thích** đã chọn (tách riêng) |
| I | `created_at` | Thời điểm tạo |
| J | `updated_at` | Thời điểm cập nhật gần nhất |
| K | `status` | `ACTIVE` / `LOCKED` |

### Tab `Submissions` (BTC tự điền danh sách tác phẩm)
| Cột | Header | Ghi chú |
|---|---|---|
| A | `entry_id` | Ví dụ: `FLC01` |
| B | `title` | Tên tác phẩm |
| C | `author_team` | Tác giả / Đội thi |
| D | `category` | Chỉ dùng `Ảnh đơn` hoặc `Bộ ảnh` |
| E | `description` | Mô tả ngắn |
| F | `image_url` | Link ảnh bìa (ảnh nổi bật nhất) |
| G | `album_images` | Với `Bộ ảnh`: các link ảnh cách nhau bằng dấu phẩy `,` hoặc xuống dòng |
| H | `vote_count` | Tổng lượt bình chọn (`Ảnh đơn`/`Bộ ảnh`) — thống kê cho tab **Bình chọn nhiều nhất** |
| I | `favorite_count` | Tổng lượt **Yêu thích** (riêng biệt) — thống kê cho tab **Yêu thích** |
| J | `is_visible` | `TRUE` / `FALSE` |
| K | `display_order` | Thứ tự hiển thị |

### Tab `Votes` (Nhật ký đối soát chi tiết)
| Cột | Header | Ghi chú |
|---|---|---|
| A | `vote_id` | Mã dòng duy nhất |
| B | `timestamp` | Thời gian |
| C | `user_id` | Khớp tab `Users` |
| D | `full_name` | Họ tên người bình chọn |
| E | `entry_id` | Khớp tab `Submissions` |
| F | `entry_title` | Tên tác phẩm |
| G | `category` | `Ảnh đơn` / `Bộ ảnh` |
| H | `vote_type` | `CATEGORY` (bình chọn hạng mục) hoặc `FAVORITE` (yêu thích) |
| I | `action` | `VOTE` / `UNVOTE` / `FAVORITE` / `UNFAVORITE` |

---

## 2. Cách nối Web với Google Sheets (qua Apps Script)

1. Mở file Google Sheets → chọn **Tiện ích mở rộng (Extensions) → Apps Script**.
2. Dán toàn bộ nội dung file `apps-script/Code.gs` trong repo vào trình soạn thảo Apps Script, lưu lại, chọn hàm **`setupSheets`** và nhấn **Run** 1 lần để tự động tạo 3 tab (`Users`, `Submissions`, `Votes`) đúng chuẩn header.
   *(Mã đã tích hợp `LockService.getScriptLock()`, kiểm tra khóa cổng phía server và chuẩn hóa `album_images` cho Bộ ảnh.)*
3. Nhấn **Triển khai (Deploy) → Tùy chọn triển khai mới → Ứng dụng web (Web app)**:
   - Thực thi dưới tư cách: **Tôi (Me)**
   - Ai có quyền truy cập: **Bất kỳ ai (Anyone)**
4. Copy **Web App URL** nhận được → mở `js/config.js`:
   - Đổi `USE_MOCK_DATA: false`
   - Dán URL vào `GOOGLE_SCRIPT_URL: "https://script.google.com/macros/s/.../exec"`

## 3. Lưu ý nếu muốn nhúng vào Google Sites
- Sau khi đẩy web tĩnh lên Vercel, bạn vào Google Sites → **Chèn (Insert) → Nhúng (Embed) → theo URL** và dán link Vercel vào là hiển thị được ngay.
