/**
 * Cấu hình tập trung cho toàn bộ ứng dụng F-LensCamp · Hội Xuân.
 * Khi chuyển sang nối Google Sheets thật, chỉ cần sửa file này:
 *   1. Đổi USE_MOCK_DATA thành false
 *   2. Dán Web App URL của Google Apps Script vào GOOGLE_SCRIPT_URL
 */
window.APP_CONFIG = {
  EVENT_NAME: "F-LensCamp",
  SUB_TITLE: "Hội Xuân · Cổng bình chọn",

  // Cờ bật/tắt dữ liệu giả lập (true = chạy Mock Data, false = gọi Google Apps Script)
  USE_MOCK_DATA: true,

  // URL triển khai Web App của Google Apps Script (điền ở bước nối Google Sheets)
  GOOGLE_SCRIPT_URL: "",

  // Quy tắc bình chọn (dễ đổi sau mà không phải sửa logic chính)
  MAX_VOTES_PER_USER: 1,
  ALLOW_UNVOTE: true,
  ALLOW_SWITCH_VOTE: true, // Khi đạt giới hạn 1 lượt, cho phép đổi sang bài khác trước khi khóa
  VOTING_LOCKED: false,    // Đổi thành true khi BTC khóa cổng bình chọn

  // Danh sách hạng mục dùng cho bộ lọc
  CATEGORIES: ["Ảnh đơn", "Bộ ảnh", "Video ngắn"],

  // Tập trung tên khóa localStorage tại một nơi duy nhất
  STORAGE_KEYS: {
    CURRENT_USER_ID: "flenscamp_current_user_id",
    MOCK_DB: "flenscamp_mock_db_v1"
  }
};
