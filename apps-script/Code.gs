/**
 * Google Apps Script backend cho F-LensCamp · Hội Xuân.
 * Khớp 100% với js/api.js và cấu trúc 3 tab: Users, Submissions, Votes.
 *
 * Hướng dẫn nhanh:
 *   1. Mở Google Sheets -> Tiện ích mở rộng -> Apps Script -> dán toàn bộ file này.
 *   2. Chọn hàm `setupSheets` và nhấn Run (Chạy) 1 lần để tự tạo 3 tab chuẩn.
 *   3. Triển khai (Deploy) -> Web app -> Execute as: Me | Who has access: Anyone.
 *   4. Dán Web App URL vào `GOOGLE_SCRIPT_URL` trong `js/config.js` và đổi `USE_MOCK_DATA: false`.
 */

var CONFIG = {
  SHEET_USERS: "Users",
  SHEET_SUBMISSIONS: "Submissions",
  SHEET_VOTES: "Votes",
  CATEGORY_SINGLE: "Ảnh đơn",
  CATEGORY_ALBUM: "Bộ ảnh",
  ALLOW_UNVOTE: true,
  ALLOW_SWITCH_VOTE: true,
  VOTING_LOCKED: false // Đổi thành true khi khóa cổng bình chọn phía server
};

var HEADERS = {
  Users: [
    "user_id",
    "full_name",
    "email",
    "phone",
    "class_or_unit",
    "voted_single_id",
    "voted_album_id",
    "voted_favorite_id",
    "created_at",
    "updated_at",
    "status"
  ],
  Submissions: [
    "entry_id",
    "title",
    "author_team",
    "category",
    "description",
    "image_url",
    "album_images",
    "vote_count",
    "favorite_count",
    "is_visible",
    "display_order"
  ],
  Votes: [
    "vote_id",
    "timestamp",
    "user_id",
    "full_name",
    "entry_id",
    "entry_title",
    "category",
    "vote_type",
    "action"
  ]
};

/**
 * Chạy hàm này 1 lần trong Apps Script để tự khởi tạo 3 tab Users, Submissions, Votes.
 */
function setupSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(HEADERS).forEach(function (name) {
    var sheet = ss.getSheetByName(name);
    if (!sheet) {
      sheet = ss.insertSheet(name);
    }
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(HEADERS[name]);
      sheet.getRange(1, 1, 1, HEADERS[name].length).setFontWeight("bold");
      sheet.setFrozenRows(1);
    }
  });
}

function doGet() {
  return jsonResponse({
    ok: true,
    service: "F-LensCamp Voting API",
    voting_locked: CONFIG.VOTING_LOCKED
  });
}

function doPost(e) {
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    var action = body.action || "";
    var payload = body.payload || {};

    if (action === "getSubmissions") {
      return jsonResponse(handleGetSubmissions());
    }
    if (action === "loginOrRegister") {
      return withScriptLock(function () {
        return jsonResponse(handleLoginOrRegister(payload));
      });
    }
    if (action === "submitCategoryVote") {
      return withScriptLock(function () {
        return jsonResponse(handleSubmitCategoryVote(payload));
      });
    }
    if (action === "submitFavoriteVote") {
      return withScriptLock(function () {
        return jsonResponse(handleSubmitFavoriteVote(payload));
      });
    }

    return jsonResponse({ ok: false, message: "Action không hợp lệ: " + action });
  } catch (err) {
    return jsonResponse({ ok: false, message: err.message || String(err) });
  }
}

function withScriptLock(fn) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    throw new Error("Hệ thống đang bận xử lý nhiều lượt bình chọn, vui lòng thử lại sau vài giây.");
  }
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

function jsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

// --- Chuẩn hóa dữ liệu ---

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
  return String(val || "").indexOf("@") !== -1;
}

function isTrueFlag(val) {
  if (val === false) return false;
  var s = String(val === undefined || val === null ? "TRUE" : val).trim().toUpperCase();
  return s !== "FALSE" && s !== "0" && s !== "NO";
}

function parseSubmissionRow(row) {
  var imageUrl = String(row.image_url || "").trim();
  var rawAlbum = String(row.album_images || "").trim();
  var images = [];

  if (imageUrl) {
    images.push(imageUrl);
  }
  if (rawAlbum) {
    rawAlbum.split(/[\n,]+/).forEach(function (part) {
      var u = part.trim();
      if (u && images.indexOf(u) === -1) {
        images.push(u);
      }
    });
  }

  return {
    entry_id: String(row.entry_id || "").trim(),
    title: String(row.title || "").trim(),
    author_team: String(row.author_team || "").trim(),
    category: String(row.category || "").trim(),
    description: String(row.description || "").trim(),
    image_url: imageUrl,
    images: images,
    vote_count: Math.max(0, Number(row.vote_count) || 0),
    favorite_count: Math.max(0, Number(row.favorite_count) || 0),
    is_visible: isTrueFlag(row.is_visible),
    display_order: Number(row.display_order) || 0
  };
}

function formatUserRow(row) {
  return {
    user_id: String(row.user_id || "").trim(),
    full_name: String(row.full_name || "").trim(),
    email: String(row.email || "").trim(),
    phone: String(row.phone || "").trim(),
    class_or_unit: String(row.class_or_unit || "").trim(),
    voted_single_id: String(row.voted_single_id || "").trim(),
    voted_album_id: String(row.voted_album_id || "").trim(),
    voted_favorite_id: String(row.voted_favorite_id || "").trim(),
    created_at: String(row.created_at || ""),
    updated_at: String(row.updated_at || ""),
    status: String(row.status || "ACTIVE").trim().toUpperCase()
  };
}

// --- Đọc / Ghi Sheet theo header ---

function getSheetAndIndex(sheetName) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    throw new Error("Không tìm thấy tab '" + sheetName + "'. Hãy chạy setupSheets() trước.");
  }
  var values = sheet.getDataRange().getValues();
  if (values.length === 0) {
    return { sheet: sheet, headers: [], rows: [] };
  }
  var headers = values[0].map(function (h) { return String(h).trim(); });
  var rows = [];
  for (var r = 1; r < values.length; r++) {
    var obj = { _rowNumber: r + 1 };
    var hasData = false;
    for (var c = 0; c < headers.length; c++) {
      var key = headers[c];
      if (!key) continue;
      var val = values[r][c];
      if (val !== "" && val !== null && val !== undefined) hasData = true;
      obj[key] = val;
    }
    if (hasData) rows.push(obj);
  }
  return { sheet: sheet, headers: headers, rows: rows };
}

function updateRowCells(sheet, headers, rowNumber, updates) {
  Object.keys(updates).forEach(function (colName) {
    var colIdx = headers.indexOf(colName);
    if (colIdx !== -1) {
      sheet.getRange(rowNumber, colIdx + 1).setValue(updates[colName]);
    }
  });
}

function appendRowByHeaders(sheet, headers, record) {
  var row = headers.map(function (h) {
    return record.hasOwnProperty(h) ? record[h] : "";
  });
  sheet.appendRow(row);
}

function findUserRow(rows, identifier, phone) {
  var rawId = String(identifier || "").trim();
  var idKey = normalizeUserId(rawId);
  var emailKey = looksLikeEmail(rawId) ? normalizeEmail(rawId) : "";
  var phoneKey = normalizePhone(phone);

  for (var i = 0; i < rows.length; i++) {
    var u = rows[i];
    if (idKey && normalizeUserId(u.user_id) === idKey) return u;
    if (emailKey && normalizeEmail(u.email) === emailKey) return u;
    if (phoneKey && normalizePhone(u.phone) === phoneKey) return u;
  }
  return null;
}

function findSubmissionRow(rows, entryId) {
  var target = String(entryId || "").trim();
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i].entry_id || "").trim() === target) {
      return rows[i];
    }
  }
  return null;
}

function makeVoteId() {
  return "V-" + Utilities.getUuid().slice(0, 12);
}

// --- Các Action API ---

function handleGetSubmissions() {
  var data = getSheetAndIndex(CONFIG.SHEET_SUBMISSIONS);
  var list = data.rows
    .map(parseSubmissionRow)
    .filter(function (item) { return item.entry_id && item.is_visible; })
    .sort(function (a, b) { return a.display_order - b.display_order; });

  return { ok: true, submissions: list };
}

function handleLoginOrRegister(payload) {
  var rawIdentifier = String(payload.identifier || payload.user_id || "").trim();
  var fullName = String(payload.full_name || "").trim();
  var phone = normalizePhone(payload.phone);
  var classOrUnit = String(payload.class_or_unit || "").trim();
  var email = looksLikeEmail(rawIdentifier)
    ? normalizeEmail(rawIdentifier)
    : normalizeEmail(payload.email);

  if (!rawIdentifier && !phone) {
    throw new Error("Vui lòng nhập Email / MSSV hoặc Số điện thoại để định danh.");
  }
  if (!rawIdentifier && phone.length < 8) {
    throw new Error("Số điện thoại chưa hợp lệ (tối thiểu 8 chữ số).");
  }

  var usersData = getSheetAndIndex(CONFIG.SHEET_USERS);
  var existing = findUserRow(usersData.rows, rawIdentifier, phone);

  if (existing) {
    var formatted = formatUserRow(existing);
    if (formatted.status === "LOCKED") {
      throw new Error("Tài khoản này đang tạm khóa bình chọn.");
    }
    return { ok: true, user: formatted, isNewUser: false, restored: true };
  }

  if (!fullName) {
    throw new Error("Không tìm thấy dữ liệu cũ. Vui lòng nhập Họ và tên để đăng ký mới.");
  }

  var now = new Date().toISOString();
  var newUser = {
    user_id: rawIdentifier
      ? (looksLikeEmail(rawIdentifier) ? email : normalizeUserId(rawIdentifier))
      : ("SDT-" + phone),
    full_name: fullName,
    email: email,
    phone: phone,
    class_or_unit: classOrUnit,
    voted_single_id: "",
    voted_album_id: "",
    voted_favorite_id: "",
    created_at: now,
    updated_at: now,
    status: "ACTIVE"
  };

  appendRowByHeaders(usersData.sheet, usersData.headers, newUser);
  return { ok: true, user: newUser, isNewUser: true, restored: false };
}

function handleSubmitCategoryVote(payload) {
  if (CONFIG.VOTING_LOCKED) {
    throw new Error("Cổng bình chọn đã khóa, không thể thay đổi lựa chọn.");
  }

  var userId = String(payload.user_id || "").trim();
  var entryId = String(payload.entry_id || "").trim();
  var action = String(payload.action || "VOTE").trim().toUpperCase();

  var usersData = getSheetAndIndex(CONFIG.SHEET_USERS);
  var userRow = findUserRow(usersData.rows, userId, "");
  if (!userRow) throw new Error("Không tìm thấy tài khoản. Vui lòng đăng nhập lại.");

  var user = formatUserRow(userRow);
  if (user.status === "LOCKED") throw new Error("Tài khoản này đang tạm khóa.");

  var subData = getSheetAndIndex(CONFIG.SHEET_SUBMISSIONS);
  var entryRow = findSubmissionRow(subData.rows, entryId);
  if (!entryRow) throw new Error("Không tìm thấy tác phẩm.");

  var entry = parseSubmissionRow(entryRow);
  var isAlbum = entry.category === CONFIG.CATEGORY_ALBUM;
  var slotKey = isAlbum ? "voted_album_id" : "voted_single_id";
  var currentSlotId = user[slotKey] || "";
  var now = new Date().toISOString();
  var switchedFromEntry = null;
  var resultAction = action;

  var votesData = getSheetAndIndex(CONFIG.SHEET_VOTES);

  if (action === "UNVOTE") {
    if (!CONFIG.ALLOW_UNVOTE) throw new Error("Hiện không cho phép hủy bình chọn.");
    if (currentSlotId !== entryId) {
      return { ok: true, user: user, entry: entry, switchedFromEntry: null, action: "NOOP" };
    }
    user[slotKey] = "";
    entry.vote_count = Math.max(0, entry.vote_count - 1);
    updateRowCells(subData.sheet, subData.headers, entryRow._rowNumber, { vote_count: entry.vote_count });
    resultAction = "UNVOTE";
  } else {
    if (currentSlotId === entryId) {
      return { ok: true, user: user, entry: entry, switchedFromEntry: null, action: "NOOP" };
    }
    if (currentSlotId) {
      if (!CONFIG.ALLOW_SWITCH_VOTE) {
        throw new Error("Bạn đã bình chọn 1 tác phẩm ở hạng mục " + entry.category + ".");
      }
      var prevRow = findSubmissionRow(subData.rows, currentSlotId);
      if (prevRow) {
        var prevEntry = parseSubmissionRow(prevRow);
        prevEntry.vote_count = Math.max(0, prevEntry.vote_count - 1);
        updateRowCells(subData.sheet, subData.headers, prevRow._rowNumber, { vote_count: prevEntry.vote_count });
        switchedFromEntry = prevEntry;

        appendRowByHeaders(votesData.sheet, votesData.headers, {
          vote_id: makeVoteId(),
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
    entry.vote_count = entry.vote_count + 1;
    updateRowCells(subData.sheet, subData.headers, entryRow._rowNumber, { vote_count: entry.vote_count });
  }

  user.updated_at = now;
  var userUpdates = { updated_at: now };
  userUpdates[slotKey] = user[slotKey];
  updateRowCells(usersData.sheet, usersData.headers, userRow._rowNumber, userUpdates);

  appendRowByHeaders(votesData.sheet, votesData.headers, {
    vote_id: makeVoteId(),
    timestamp: now,
    user_id: user.user_id,
    full_name: user.full_name,
    entry_id: entry.entry_id,
    entry_title: entry.title,
    category: entry.category,
    vote_type: "CATEGORY",
    action: action === "UNVOTE" ? "UNVOTE" : "VOTE"
  });

  return {
    ok: true,
    user: user,
    entry: entry,
    switchedFromEntry: switchedFromEntry,
    action: resultAction
  };
}

function handleSubmitFavoriteVote(payload) {
  if (CONFIG.VOTING_LOCKED) {
    throw new Error("Cổng bình chọn đã khóa, không thể thay đổi yêu thích.");
  }

  var userId = String(payload.user_id || "").trim();
  var entryId = String(payload.entry_id || "").trim();
  var action = String(payload.action || "FAVORITE").trim().toUpperCase();

  var usersData = getSheetAndIndex(CONFIG.SHEET_USERS);
  var userRow = findUserRow(usersData.rows, userId, "");
  if (!userRow) throw new Error("Không tìm thấy tài khoản. Vui lòng đăng nhập lại.");

  var user = formatUserRow(userRow);
  if (user.status === "LOCKED") throw new Error("Tài khoản này đang tạm khóa.");

  var subData = getSheetAndIndex(CONFIG.SHEET_SUBMISSIONS);
  var entryRow = findSubmissionRow(subData.rows, entryId);
  if (!entryRow) throw new Error("Không tìm thấy tác phẩm.");

  var entry = parseSubmissionRow(entryRow);
  var currentFavId = user.voted_favorite_id || "";
  var now = new Date().toISOString();
  var switchedFromEntry = null;
  var resultAction = action;

  var votesData = getSheetAndIndex(CONFIG.SHEET_VOTES);

  if (action === "UNFAVORITE") {
    if (!CONFIG.ALLOW_UNVOTE) throw new Error("Hiện không cho phép hủy yêu thích.");
    if (currentFavId !== entryId) {
      return { ok: true, user: user, entry: entry, switchedFromEntry: null, action: "NOOP" };
    }
    user.voted_favorite_id = "";
    entry.favorite_count = Math.max(0, entry.favorite_count - 1);
    updateRowCells(subData.sheet, subData.headers, entryRow._rowNumber, { favorite_count: entry.favorite_count });
    resultAction = "UNFAVORITE";
  } else {
    if (currentFavId === entryId) {
      return { ok: true, user: user, entry: entry, switchedFromEntry: null, action: "NOOP" };
    }
    if (currentFavId) {
      if (!CONFIG.ALLOW_SWITCH_VOTE) {
        throw new Error("Bạn đã chọn 1 tác phẩm Yêu thích.");
      }
      var prevRow = findSubmissionRow(subData.rows, currentFavId);
      if (prevRow) {
        var prevEntry = parseSubmissionRow(prevRow);
        prevEntry.favorite_count = Math.max(0, prevEntry.favorite_count - 1);
        updateRowCells(subData.sheet, subData.headers, prevRow._rowNumber, { favorite_count: prevEntry.favorite_count });
        switchedFromEntry = prevEntry;

        appendRowByHeaders(votesData.sheet, votesData.headers, {
          vote_id: makeVoteId(),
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
    entry.favorite_count = entry.favorite_count + 1;
    updateRowCells(subData.sheet, subData.headers, entryRow._rowNumber, { favorite_count: entry.favorite_count });
  }

  user.updated_at = now;
  updateRowCells(usersData.sheet, usersData.headers, userRow._rowNumber, {
    voted_favorite_id: user.voted_favorite_id,
    updated_at: now
  });

  appendRowByHeaders(votesData.sheet, votesData.headers, {
    vote_id: makeVoteId(),
    timestamp: now,
    user_id: user.user_id,
    full_name: user.full_name,
    entry_id: entry.entry_id,
    entry_title: entry.title,
    category: entry.category,
    vote_type: "FAVORITE",
    action: action === "UNFAVORITE" ? "UNFAVORITE" : "FAVORITE"
  });

  return {
    ok: true,
    user: user,
    entry: entry,
    switchedFromEntry: switchedFromEntry,
    action: resultAction
  };
}
