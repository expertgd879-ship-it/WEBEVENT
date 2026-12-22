/**
 * Quản lý lưu trữ cục bộ (localStorage).
 * - CURRENT_USER_ID: giữ phiên đăng nhập khi reload trang.
 * - MOCK_DB: mô phỏng "bảng Google Sheets" ngay trên trình duyệt khi USE_MOCK_DATA = true.
 */
window.StorageService = (function () {
  const keys = window.APP_CONFIG.STORAGE_KEYS;

  // Sao chép sâu dữ liệu để tránh sửa trực tiếp vào window.MOCK_DATA gốc
  function cloneData(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function createSeededMockDb() {
    return cloneData({
      submissions: window.MOCK_DATA.submissions,
      users: window.MOCK_DATA.users,
      votes: window.MOCK_DATA.votes
    });
  }

  function getMockDb() {
    try {
      const raw = localStorage.getItem(keys.MOCK_DB);
      if (!raw) {
        const seeded = createSeededMockDb();
        saveMockDb(seeded);
        return seeded;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.submissions) || !Array.isArray(parsed.users)) {
        const seeded = createSeededMockDb();
        saveMockDb(seeded);
        return seeded;
      }
      return parsed;
    } catch (error) {
      return createSeededMockDb();
    }
  }

  function saveMockDb(db) {
    try {
      localStorage.setItem(keys.MOCK_DB, JSON.stringify(db));
    } catch (error) {
      console.warn("Không thể lưu mock DB vào localStorage:", error);
    }
  }

  function resetMockDb() {
    const seeded = createSeededMockDb();
    saveMockDb(seeded);
    clearSessionUserId();
    return seeded;
  }

  function getSessionUserId() {
    try {
      return localStorage.getItem(keys.CURRENT_USER_ID) || "";
    } catch (error) {
      return "";
    }
  }

  function saveSessionUserId(userId) {
    try {
      localStorage.setItem(keys.CURRENT_USER_ID, String(userId || "").trim());
    } catch (error) {
      console.warn("Không thể lưu phiên đăng nhập:", error);
    }
  }

  function clearSessionUserId() {
    try {
      localStorage.removeItem(keys.CURRENT_USER_ID);
    } catch (error) {
      console.warn("Không thể xóa phiên đăng nhập:", error);
    }
  }

  return {
    getMockDb,
    saveMockDb,
    resetMockDb,
    getSessionUserId,
    saveSessionUserId,
    clearSessionUserId
  };
})();
