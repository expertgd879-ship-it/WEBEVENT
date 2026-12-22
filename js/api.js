/**
 * Lớp giao tiếp dữ liệu (Data Access Layer).
 * Tách riêng logic mock và logic gọi Google Apps Script để sau này
 * chỉ cần đổi cờ USE_MOCK_DATA trong js/config.js.
 */
window.ApiService = (function () {
  const config = window.APP_CONFIG;

  function normalizeUserId(rawId) {
    return String(rawId || "").trim().toUpperCase();
  }

  function normalizeEmail(rawEmail) {
    return String(rawEmail || "").trim().toLowerCase();
  }

  function normalizePhone(rawPhone) {
    return String(rawPhone || "").replace(/\D+/g, "");
  }

  function looksLikeEmail(value) {
    return String(value || "").includes("@");
  }

  // Tìm người dùng khớp theo user_id/MSSV, email hoặc số điện thoại
  function findExistingUser(users, identifier, phone) {
    const rawIdentifier = String(identifier || "").trim();
    const idKey = normalizeUserId(rawIdentifier);
    const emailKey = looksLikeEmail(rawIdentifier) ? normalizeEmail(rawIdentifier) : "";
    const phoneKey = normalizePhone(phone);

    return users.find((user) => {
      if (idKey && normalizeUserId(user.user_id) === idKey) return true;
      if (emailKey && normalizeEmail(user.email) === emailKey) return true;
      if (phoneKey && normalizePhone(user.phone) === phoneKey) return true;
      return false;
    });
  }

  function formatUserResponse(user) {
    const votedIds = Array.isArray(user.voted_ids) ? user.voted_ids.slice() : [];
    return Object.assign({}, user, {
      voted_ids: votedIds,
      remaining_votes: Math.max(0, config.MAX_VOTES_PER_USER - votedIds.length)
    });
  }

  function nowIsoString() {
    return new Date().toISOString();
  }

  // Mô phỏng độ trễ nhẹ khi test chế độ mock để dễ kiểm tra luồng bất đồng bộ
  function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  // Khung gọi Google Apps Script (sẽ hoàn thiện chi tiết khi triển khai Code.gs ở Bước 4-5)
  async function callGoogleScript(action, payload) {
    if (!config.GOOGLE_SCRIPT_URL) {
      throw new Error("Chưa cấu hình GOOGLE_SCRIPT_URL trong js/config.js.");
    }

    const response = await fetch(config.GOOGLE_SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action, payload: payload || {} })
    });

    if (!response.ok) {
      throw new Error("Không thể kết nối Google Sheets (HTTP " + response.status + ").");
    }

    const data = await response.json();
    if (!data || data.ok === false) {
      throw new Error((data && data.message) || "Google Apps Script trả về lỗi.");
    }
    return data;
  }

  // Lấy danh sách bài dự thi đang hiển thị, sắp xếp theo display_order
  async function fetchSubmissions() {
    if (!config.USE_MOCK_DATA) {
      const result = await callGoogleScript("getSubmissions");
      return result.submissions || [];
    }

    await delay(120);
    const db = window.StorageService.getMockDb();
    return db.submissions
      .filter((item) => item.is_visible !== false)
      .slice()
      .sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
  }

  /**
   * Đăng nhập hoặc đăng ký người dùng mới.
   * Hỗ trợ định danh bằng Email / MSSV hoặc cặp Họ tên + SĐT.
   * - Nếu đã tồn tại trong dữ liệu: trả về nguyên trạng bản ghi cũ để khôi phục.
   * - Nếu chưa tồn tại: tạo dòng người dùng mới và lưu vào kho dữ liệu.
   */
  async function loginOrRegisterUser(payload) {
    const rawIdentifier = String(payload.identifier || payload.user_id || "").trim();
    const fullName = String(payload.full_name || "").trim();
    const phone = normalizePhone(payload.phone);
    const classOrUnit = String(payload.class_or_unit || "").trim();
    const email = looksLikeEmail(rawIdentifier)
      ? normalizeEmail(rawIdentifier)
      : normalizeEmail(payload.email);

    if (!rawIdentifier && !phone) {
      throw new Error("Vui lòng nhập Email / MSSV hoặc Số điện thoại để định danh.");
    }
    if (!rawIdentifier && phone.length < 8) {
      throw new Error("Số điện thoại chưa hợp lệ (tối thiểu 8 chữ số).");
    }

    if (!config.USE_MOCK_DATA) {
      return callGoogleScript("loginOrRegister", {
        identifier: rawIdentifier,
        user_id: normalizeUserId(rawIdentifier || ("SDT-" + phone)),
        full_name: fullName,
        email: email,
        phone: phone,
        class_or_unit: classOrUnit
      });
    }

    await delay(160);
    const db = window.StorageService.getMockDb();
    const existingUser = findExistingUser(db.users, rawIdentifier, phone);

    // Trường hợp 1: Đã có dữ liệu -> khôi phục nguyên trạng
    if (existingUser) {
      if (existingUser.status === "LOCKED") {
        throw new Error("Tài khoản này đang tạm khóa bình chọn.");
      }

      return {
        user: formatUserResponse(existingUser),
        isNewUser: false,
        restored: true
      };
    }

    // Trường hợp 2: Chưa có dữ liệu -> yêu cầu Họ tên để tạo dòng mới
    if (!fullName) {
      throw new Error("Không tìm thấy dữ liệu cũ. Vui lòng nhập Họ và tên để đăng ký mới.");
    }

    const generatedUserId = rawIdentifier
      ? looksLikeEmail(rawIdentifier)
        ? email
        : normalizeUserId(rawIdentifier)
      : "SDT-" + phone;

    const now = nowIsoString();
    const newUser = {
      user_id: generatedUserId,
      full_name: fullName,
      email: email,
      phone: phone,
      class_or_unit: classOrUnit,
      voted_ids: [],
      remaining_votes: config.MAX_VOTES_PER_USER,
      created_at: now,
      updated_at: now,
      status: "ACTIVE"
    };

    db.users.push(newUser);
    window.StorageService.saveMockDb(db);

    return {
      user: formatUserResponse(newUser),
      isNewUser: true,
      restored: false
    };
  }

  /**
   * Ghi nhận lượt bình chọn (VOTE), hủy chọn (UNVOTE) hoặc đổi lựa chọn (SWITCH).
   * Trong chế độ mock, dữ liệu được cập nhật đồng bộ cho 3 bảng: users, submissions, votes.
   */
  async function submitVote(userId, entryId, action) {
    if (config.VOTING_LOCKED) {
      throw new Error("Cổng bình chọn đã khóa, không thể thay đổi lựa chọn.");
    }

    const normalizedId = normalizeUserId(userId);
    const voteAction = action === "UNVOTE" ? "UNVOTE" : "VOTE";

    if (!config.USE_MOCK_DATA) {
      return callGoogleScript("submitVote", {
        user_id: normalizedId,
        entry_id: entryId,
        action: voteAction
      });
    }

    await delay(140);
    const db = window.StorageService.getMockDb();
    const user = findExistingUser(db.users, userId, "");
    if (!user) {
      throw new Error("Không tìm thấy tài khoản. Vui lòng đăng nhập lại.");
    }
    if (user.status === "LOCKED") {
      throw new Error("Tài khoản này đang tạm khóa bình chọn.");
    }

    const entry = db.submissions.find((item) => item.entry_id === entryId);
    if (!entry) {
      throw new Error("Không tìm thấy bài dự thi này.");
    }

    if (!Array.isArray(user.voted_ids)) {
      user.voted_ids = [];
    }

    const alreadyVoted = user.voted_ids.includes(entryId);
    const now = nowIsoString();
    let switchedFromEntry = null;

    if (voteAction === "VOTE") {
      if (alreadyVoted) {
        return {
          user: formatUserResponse(user),
          entry: Object.assign({}, entry),
          switchedFromEntry: null,
          action: "NOOP"
        };
      }

      if (user.voted_ids.length >= config.MAX_VOTES_PER_USER) {
        // Nếu giới hạn 1 lượt và bật ALLOW_SWITCH_VOTE -> tự động đổi lựa chọn sang bài mới
        if (config.MAX_VOTES_PER_USER === 1 && config.ALLOW_SWITCH_VOTE) {
          const previousId = user.voted_ids[0];
          const previousEntry = db.submissions.find((item) => item.entry_id === previousId);
          if (previousEntry) {
            previousEntry.vote_count = Math.max(0, (Number(previousEntry.vote_count) || 0) - 1);
            switchedFromEntry = Object.assign({}, previousEntry);
            db.votes.push({
              vote_id: "V-" + Date.now() + "-" + Math.floor(Math.random() * 100),
              timestamp: now,
              user_id: user.user_id,
              full_name: user.full_name,
              entry_id: previousEntry.entry_id,
              entry_title: previousEntry.title,
              action: "UNVOTE"
            });
          }
          user.voted_ids = [entryId];
          entry.vote_count = Math.max(0, (Number(entry.vote_count) || 0) + 1);
        } else {
          throw new Error("Bạn đã dùng hết " + config.MAX_VOTES_PER_USER + " lượt bình chọn.");
        }
      } else {
        user.voted_ids.push(entryId);
        entry.vote_count = Math.max(0, (Number(entry.vote_count) || 0) + 1);
      }
    } else {
      if (!config.ALLOW_UNVOTE) {
        throw new Error("Chương trình hiện không cho phép hủy bình chọn.");
      }
      if (!alreadyVoted) {
        return {
          user: formatUserResponse(user),
          entry: Object.assign({}, entry),
          switchedFromEntry: null,
          action: "NOOP"
        };
      }

      user.voted_ids = user.voted_ids.filter((id) => id !== entryId);
      entry.vote_count = Math.max(0, (Number(entry.vote_count) || 0) - 1);
    }

    user.remaining_votes = Math.max(0, config.MAX_VOTES_PER_USER - user.voted_ids.length);
    user.updated_at = now;

    // Ghi thêm 1 dòng nhật ký tương ứng tab Votes trong Google Sheets
    db.votes.push({
      vote_id: "V-" + Date.now() + "-" + Math.floor(Math.random() * 100),
      timestamp: now,
      user_id: user.user_id,
      full_name: user.full_name,
      entry_id: entry.entry_id,
      entry_title: entry.title,
      action: voteAction
    });

    window.StorageService.saveMockDb(db);

    return {
      user: formatUserResponse(user),
      entry: Object.assign({}, entry),
      switchedFromEntry: switchedFromEntry,
      action: switchedFromEntry ? "SWITCH" : voteAction
    };
  }

  return {
    fetchSubmissions,
    loginOrRegisterUser,
    submitVote
  };
})();
