/**
 * Lớp giao tiếp dữ liệu Bản v3.
 * Tách riêng hoàn toàn:
 *   - Bình chọn hạng mục: voted_single_id (Ảnh đơn) & voted_album_id (Bộ ảnh) -> vote_count
 *   - Bình chọn Yêu thích: voted_favorite_id -> favorite_count
 * Khi nối Google Sheets thật, chỉ cần đổi USE_MOCK_DATA = false trong js/config.js.
 */
window.ApiService = (function () {
  const config = window.APP_CONFIG;
  let voteSeq = 0;

  function generateVoteId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return "V-" + window.crypto.randomUUID().slice(0, 12);
    }
    voteSeq += 1;
    return "V-" + Date.now() + "-" + voteSeq + "-" + Math.floor(Math.random() * 1000);
  }

  // Chuẩn hóa dữ liệu tác phẩm từ Mock Data hoặc Google Sheets (hỗ trợ cả album_images chuỗi)
  function normalizeSubmission(item) {
    if (!item) return item;
    const copy = Object.assign({}, item);
    copy.vote_count = Math.max(0, Number(copy.vote_count) || 0);
    copy.favorite_count = Math.max(0, Number(copy.favorite_count) || 0);
    copy.display_order = Number(copy.display_order) || 0;

    if (!Array.isArray(copy.images) || copy.images.length === 0) {
      const urls = [];
      if (typeof copy.image_url === "string" && copy.image_url.trim()) {
        urls.push(copy.image_url.trim());
      }
      if (typeof copy.album_images === "string" && copy.album_images.trim()) {
        copy.album_images
          .split(/[\n,]+/)
          .map((u) => u.trim())
          .filter(Boolean)
          .forEach((u) => {
            if (!urls.includes(u)) urls.push(u);
          });
      }
      if (urls.length > 0) {
        copy.images = urls;
      }
    }
    return copy;
  }

  function normalizeVoteResult(result) {
    if (!result) return result;
    if (result.entry) result.entry = normalizeSubmission(result.entry);
    if (result.switchedFromEntry) result.switchedFromEntry = normalizeSubmission(result.switchedFromEntry);
    return result;
  }

  function normalizeUserId(raw) {
    return String(raw || "").trim().toUpperCase();
  }

  function normalizeEmail(raw) {
    return String(raw || "").trim().toLowerCase();
  }

  function normalizePhone(raw) {
    return String(raw || "").replace(/\D+/g, "");
  }

  function looksLikeEmail(val) {
    return String(val || "").includes("@");
  }

  function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  // Tìm người dùng khớp theo MSSV/user_id, Email hoặc Số điện thoại
  function findUser(users, identifier, phone) {
    const rawId = String(identifier || "").trim();
    const idKey = normalizeUserId(rawId);
    const emailKey = looksLikeEmail(rawId) ? normalizeEmail(rawId) : "";
    const phoneKey = normalizePhone(phone);

    return users.find((u) => {
      if (idKey && normalizeUserId(u.user_id) === idKey) return true;
      if (emailKey && normalizeEmail(u.email) === emailKey) return true;
      if (phoneKey && normalizePhone(u.phone) === phoneKey) return true;
      return false;
    });
  }

  function formatUser(user) {
    return {
      user_id: user.user_id,
      full_name: user.full_name,
      email: user.email || "",
      phone: user.phone || "",
      class_or_unit: user.class_or_unit || "",
      voted_single_id: user.voted_single_id || "",
      voted_album_id: user.voted_album_id || "",
      voted_favorite_id: user.voted_favorite_id || "",
      created_at: user.created_at || "",
      updated_at: user.updated_at || "",
      status: user.status || "ACTIVE"
    };
  }

  // Hàm gọi Google Apps Script (sẵn sàng cho bước nối Sheet thật)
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
      throw new Error("Lỗi kết nối Google Sheets (HTTP " + response.status + ").");
    }
    const data = await response.json();
    if (!data || data.ok === false) {
      throw new Error((data && data.message) || "Google Apps Script trả về lỗi.");
    }
    return data;
  }

  async function fetchSubmissions() {
    if (!config.USE_MOCK_DATA) {
      const result = await callGoogleScript("getSubmissions");
      return (result.submissions || [])
        .map(normalizeSubmission)
        .filter((item) => item.is_visible !== false)
        .sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
    }

    await delay(180);
    const db = window.StorageService.getMockDb();
    return db.submissions
      .map(normalizeSubmission)
      .filter((item) => item.is_visible !== false)
      .sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
  }

  // Đăng nhập / đăng ký: kiểm tra tồn tại -> khôi phục nguyên trạng cả 3 lựa chọn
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
        email,
        phone,
        class_or_unit: classOrUnit
      });
    }

    await delay(150);
    const db = window.StorageService.getMockDb();
    const existing = findUser(db.users, rawIdentifier, phone);

    if (existing) {
      if (existing.status === "LOCKED") {
        throw new Error("Tài khoản này đang tạm khóa bình chọn.");
      }
      return { user: formatUser(existing), isNewUser: false, restored: true };
    }

    if (!fullName) {
      throw new Error("Không tìm thấy dữ liệu cũ. Vui lòng nhập Họ và tên để đăng ký mới.");
    }

    const now = new Date().toISOString();
    const newUser = {
      user_id: rawIdentifier
        ? looksLikeEmail(rawIdentifier)
          ? email
          : normalizeUserId(rawIdentifier)
        : "SDT-" + phone,
      full_name: fullName,
      email,
      phone,
      class_or_unit: classOrUnit,
      voted_single_id: "",
      voted_album_id: "",
      voted_favorite_id: "",
      created_at: now,
      updated_at: now,
      status: "ACTIVE"
    };

    db.users.push(newUser);
    window.StorageService.saveMockDb(db);
    return { user: formatUser(newUser), isNewUser: true, restored: false };
  }

  /**
   * Bình chọn / Hủy / Đổi lựa chọn cho hạng mục Ảnh đơn hoặc Bộ ảnh (tách riêng 2 slot).
   */
  async function submitCategoryVote(userId, entryId, action) {
    if (config.VOTING_LOCKED) {
      throw new Error("Cổng bình chọn đã khóa, không thể thay đổi lựa chọn.");
    }

    if (!config.USE_MOCK_DATA) {
      const result = await callGoogleScript("submitCategoryVote", { user_id: userId, entry_id: entryId, action });
      return normalizeVoteResult(result);
    }

    await delay(130);
    const db = window.StorageService.getMockDb();
    const user = findUser(db.users, userId, "");
    if (!user) throw new Error("Không tìm thấy tài khoản. Vui lòng đăng nhập lại.");
    if (user.status === "LOCKED") throw new Error("Tài khoản này đang tạm khóa.");

    const entry = db.submissions.find((item) => item.entry_id === entryId);
    if (!entry) throw new Error("Không tìm thấy tác phẩm.");

    const isAlbum = entry.category === config.CATEGORY_ALBUM;
    const slotKey = isAlbum ? "voted_album_id" : "voted_single_id";
    const currentSlotId = user[slotKey] || "";
    const now = new Date().toISOString();
    let switchedFromEntry = null;
    let resultAction = action;

    if (action === "UNVOTE") {
      if (!config.ALLOW_UNVOTE) throw new Error("Hiện không cho phép hủy bình chọn.");
      if (currentSlotId !== entryId) {
        return { user: formatUser(user), entry: Object.assign({}, entry), switchedFromEntry: null, action: "NOOP" };
      }
      user[slotKey] = "";
      entry.vote_count = Math.max(0, (Number(entry.vote_count) || 0) - 1);
      resultAction = "UNVOTE";
    } else {
      if (currentSlotId === entryId) {
        return { user: formatUser(user), entry: Object.assign({}, entry), switchedFromEntry: null, action: "NOOP" };
      }
      if (currentSlotId) {
        if (!config.ALLOW_SWITCH_VOTE) {
          throw new Error("Bạn đã bình chọn 1 tác phẩm ở hạng mục " + entry.category + ".");
        }
        const prevEntry = db.submissions.find((item) => item.entry_id === currentSlotId);
        if (prevEntry) {
          prevEntry.vote_count = Math.max(0, (Number(prevEntry.vote_count) || 0) - 1);
          switchedFromEntry = Object.assign({}, prevEntry);
          db.votes.push({
            vote_id: generateVoteId(),
            timestamp: now,
            user_id: user.user_id,
            full_name: user.full_name,
            entry_id: prevEntry.entry_id,
            entry_title: prevEntry.title,
            category: prevEntry.category,
            vote_type: "CATEGORY",
            action: "UNVOTE"
          });
        }
        resultAction = "SWITCH";
      } else {
        resultAction = "VOTE";
      }

      user[slotKey] = entryId;
      entry.vote_count = Math.max(0, (Number(entry.vote_count) || 0) + 1);
    }

    user.updated_at = now;
    db.votes.push({
      vote_id: generateVoteId(),
      timestamp: now,
      user_id: user.user_id,
      full_name: user.full_name,
      entry_id: entry.entry_id,
      entry_title: entry.title,
      category: entry.category,
      vote_type: "CATEGORY",
      action: action === "UNVOTE" ? "UNVOTE" : "VOTE"
    });

    window.StorageService.saveMockDb(db);
    return {
      user: formatUser(user),
      entry: Object.assign({}, entry),
      switchedFromEntry,
      action: resultAction
    };
  }

  /**
   * Bình chọn / Hủy / Đổi lựa chọn cho mục Yêu thích (tách biệt hoàn toàn với vote Ảnh đơn & Bộ ảnh).
   */
  async function submitFavoriteVote(userId, entryId, action) {
    if (config.VOTING_LOCKED) {
      throw new Error("Cổng bình chọn đã khóa, không thể thay đổi yêu thích.");
    }

    if (!config.USE_MOCK_DATA) {
      const result = await callGoogleScript("submitFavoriteVote", { user_id: userId, entry_id: entryId, action });
      return normalizeVoteResult(result);
    }

    await delay(130);
    const db = window.StorageService.getMockDb();
    const user = findUser(db.users, userId, "");
    if (!user) throw new Error("Không tìm thấy tài khoản. Vui lòng đăng nhập lại.");
    if (user.status === "LOCKED") throw new Error("Tài khoản này đang tạm khóa.");

    const entry = db.submissions.find((item) => item.entry_id === entryId);
    if (!entry) throw new Error("Không tìm thấy tác phẩm.");

    const currentFavId = user.voted_favorite_id || "";
    const now = new Date().toISOString();
    let switchedFromEntry = null;
    let resultAction = action;

    if (action === "UNFAVORITE") {
      if (!config.ALLOW_UNVOTE) throw new Error("Hiện không cho phép hủy yêu thích.");
      if (currentFavId !== entryId) {
        return { user: formatUser(user), entry: Object.assign({}, entry), switchedFromEntry: null, action: "NOOP" };
      }
      user.voted_favorite_id = "";
      entry.favorite_count = Math.max(0, (Number(entry.favorite_count) || 0) - 1);
      resultAction = "UNFAVORITE";
    } else {
      if (currentFavId === entryId) {
        return { user: formatUser(user), entry: Object.assign({}, entry), switchedFromEntry: null, action: "NOOP" };
      }
      if (currentFavId) {
        if (!config.ALLOW_SWITCH_VOTE) {
          throw new Error("Bạn đã chọn 1 tác phẩm Yêu thích.");
        }
        const prevEntry = db.submissions.find((item) => item.entry_id === currentFavId);
        if (prevEntry) {
          prevEntry.favorite_count = Math.max(0, (Number(prevEntry.favorite_count) || 0) - 1);
          switchedFromEntry = Object.assign({}, prevEntry);
          db.votes.push({
            vote_id: generateVoteId(),
            timestamp: now,
            user_id: user.user_id,
            full_name: user.full_name,
            entry_id: prevEntry.entry_id,
            entry_title: prevEntry.title,
            category: prevEntry.category,
            vote_type: "FAVORITE",
            action: "UNFAVORITE"
          });
        }
        resultAction = "SWITCH_FAVORITE";
      } else {
        resultAction = "FAVORITE";
      }

      user.voted_favorite_id = entryId;
      entry.favorite_count = Math.max(0, (Number(entry.favorite_count) || 0) + 1);
    }

    user.updated_at = now;
    db.votes.push({
      vote_id: generateVoteId(),
      timestamp: now,
      user_id: user.user_id,
      full_name: user.full_name,
      entry_id: entry.entry_id,
      entry_title: entry.title,
      category: entry.category,
      vote_type: "FAVORITE",
      action: action === "UNFAVORITE" ? "UNFAVORITE" : "FAVORITE"
    });

    window.StorageService.saveMockDb(db);
    return {
      user: formatUser(user),
      entry: Object.assign({}, entry),
      switchedFromEntry,
      action: resultAction
    };
  }

  return {
    fetchSubmissions,
    loginOrRegisterUser,
    submitCategoryVote,
    submitFavoriteVote
  };
})();
