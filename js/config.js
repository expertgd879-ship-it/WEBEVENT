/**
 * Cấu hình tập trung cho F-LensCamp · Hội Xuân (Bản chính thức V3).
 * Khi nối Google Sheets thật, chỉ cần sửa file này:
 *   1. Đổi USE_MOCK_DATA thành false
 *   2. Dán Web App URL của Google Apps Script vào GOOGLE_SCRIPT_URL
 */
window.APP_CONFIG = {
  EVENT_NAME: "F-LensCamp",
  SUB_TITLE: "Hội Xuân · Triển lãm & Bình chọn",

  USE_MOCK_DATA: true,
  GOOGLE_SCRIPT_URL: "",

  // Tên 2 hạng mục tác phẩm (đã bỏ Video ngắn, dùng Bộ ảnh thay cho Album ảnh)
  CATEGORY_SINGLE: "Ảnh đơn",
  CATEGORY_ALBUM: "Bộ ảnh",

  // Quy tắc 3 lượt bình chọn độc lập (dễ chỉnh lại sau)
  MAX_VOTES_SINGLE: 1,
  MAX_VOTES_ALBUM: 1,
  MAX_VOTES_FAVORITE: 1,
  ALLOW_UNVOTE: true,
  ALLOW_SWITCH_VOTE: true, // Cho phép đổi lựa chọn trước khi khóa cổng
  VOTING_LOCKED: false,    // Đổi thành true khi khóa bình chọn

  // Danh sách tab điều hướng trên header (ngay sát logo)
  NAV_TABS: [
    { key: "ALL", label: "Tất cả" },
    { key: "Ảnh đơn", label: "Ảnh đơn" },
    { key: "Bộ ảnh", label: "Bộ ảnh" },
    { key: "FAVORITE", label: "Yêu thích" },
    { key: "MOST_VOTED", label: "Bình chọn nhiều nhất" }
  ],

  // Khóa localStorage riêng biệt cho v3 để không ảnh hưởng v1 và v2
  STORAGE_KEYS: {
    CURRENT_USER_ID: "flenscamp_v3_current_user_id",
    MOCK_DB: "flenscamp_v3_mock_db_v1"
  }
};
