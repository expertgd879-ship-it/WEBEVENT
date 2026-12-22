/**
 * Lớp giao diện (UI Rendering).
 * Chứa các hàm render thuần HTML/SVG an toàn (escapeHtml tránh chèn mã độc).
 */
window.UI = (function () {
  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getInitials(name) {
    const parts = String(name || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (parts.length === 0) return "?";
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }

  // Sinh ảnh SVG màu cơ bản gọn nhẹ cho bài dự thi khi chưa có ảnh thật
  function createPlaceholderSvg(entry) {
    const bg = (entry.placeholder && entry.placeholder.bg) || "#7f6a5f";
    const accent = (entry.placeholder && entry.placeholder.accent) || "#f5e6c8";
    const label = (entry.placeholder && entry.placeholder.label) || entry.category || "F-LensCamp";
    const code = escapeHtml(entry.entry_id || "FLC");
    const safeLabel = escapeHtml(label);

    return (
      '<svg viewBox="0 0 640 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Ảnh minh họa ' +
      escapeHtml(entry.title) +
      '">' +
      '<rect width="640" height="400" fill="' + escapeHtml(bg) + '" />' +
      '<circle cx="520" cy="90" r="130" fill="' + escapeHtml(accent) + '" fill-opacity="0.16" />' +
      '<circle cx="120" cy="340" r="150" fill="#ffffff" fill-opacity="0.08" />' +
      '<g stroke="' + escapeHtml(accent) + '" stroke-opacity="0.7" fill="none" stroke-width="5">' +
      '<circle cx="320" cy="182" r="56" />' +
      '<circle cx="320" cy="182" r="24" />' +
      '<rect x="242" y="114" width="156" height="136" rx="22" stroke-opacity="0.35" stroke-width="3" />' +
      "</g>" +
      '<text x="320" y="294" text-anchor="middle" fill="#ffffff" font-family="Segoe UI, system-ui, sans-serif" font-size="30" font-weight="700" letter-spacing="2">' +
      code +
      "</text>" +
      '<text x="320" y="328" text-anchor="middle" fill="' + escapeHtml(accent) + '" font-family="Segoe UI, system-ui, sans-serif" font-size="17" font-weight="600">' +
      safeLabel +
      "</text>" +
      "</svg>"
    );
  }

  function renderBranding() {
    const config = window.APP_CONFIG;
    document.getElementById("header-event-name").textContent = config.EVENT_NAME;
    document.getElementById("header-sub-title").textContent = config.SUB_TITLE;
    document.getElementById("max-votes-label").textContent = String(config.MAX_VOTES_PER_USER);

    const switchNote = document.getElementById("switch-vote-note");
    if (switchNote) {
      switchNote.textContent =
        config.MAX_VOTES_PER_USER === 1 && config.ALLOW_SWITCH_VOTE
          ? ", được phép đổi lựa chọn trước khi khóa cổng"
          : config.ALLOW_UNVOTE
            ? ", được phép hủy và chọn lại trước khi khóa cổng"
            : "";
    }

    const lockedBanner = document.getElementById("voting-locked-banner");
    if (lockedBanner) {
      lockedBanner.classList.toggle("hidden", !config.VOTING_LOCKED);
    }

    const modeBadge = document.getElementById("data-mode-badge");
    const resetBtn = document.getElementById("reset-mock-btn");
    if (config.USE_MOCK_DATA) {
      modeBadge.textContent = "Chế độ: Mock Data";
      modeBadge.classList.remove("is-live");
      resetBtn.classList.remove("hidden");
    } else {
      modeBadge.textContent = "Chế độ: Google Sheets";
      modeBadge.classList.add("is-live");
      resetBtn.classList.add("hidden");
    }
  }

  function renderCategoryOptions() {
    const select = document.getElementById("category-filter");
    const categories = window.APP_CONFIG.CATEGORIES || [];
    const optionsHtml =
      '<option value="ALL">Tất cả hạng mục</option>' +
      categories
        .map((cat) => '<option value="' + escapeHtml(cat) + '">' + escapeHtml(cat) + "</option>")
        .join("");
    select.innerHTML = optionsHtml;
  }

  function renderHeaderUser(currentUser) {
    const container = document.getElementById("header-user-area");
    if (!currentUser) {
      container.innerHTML =
        '<button type="button" class="btn btn-primary btn-sm" id="open-login-btn">Đăng nhập / Đăng ký</button>';
      return;
    }

    const votedCount = (currentUser.voted_ids || []).length;
    const remaining = Math.max(0, window.APP_CONFIG.MAX_VOTES_PER_USER - votedCount);

    container.innerHTML =
      '<div class="user-pill">' +
      '<span class="user-avatar" aria-hidden="true">' + escapeHtml(getInitials(currentUser.full_name)) + "</span>" +
      '<span class="user-meta">' +
      "<strong>" + escapeHtml(currentUser.full_name) + "</strong>" +
      "<small>" + escapeHtml(currentUser.user_id) + " · Còn " + remaining + " lượt</small>" +
      "</span>" +
      "</div>" +
      '<button type="button" class="btn btn-outline btn-sm" id="logout-btn">Đăng xuất</button>';
  }

  function renderStats(submissions, currentUser) {
    const totalEntries = submissions.length;
    const totalVotes = submissions.reduce((sum, item) => sum + (Number(item.vote_count) || 0), 0);
    const votedCount = currentUser ? (currentUser.voted_ids || []).length : 0;
    const remaining = currentUser
      ? Math.max(0, window.APP_CONFIG.MAX_VOTES_PER_USER - votedCount)
      : "—";

    document.getElementById("stat-total-entries").textContent = String(totalEntries);
    document.getElementById("stat-total-votes").textContent = String(totalVotes);
    document.getElementById("stat-remaining-votes").textContent = String(remaining);
    document.getElementById("voted-count-chip").textContent = String(votedCount);
  }

  function renderRestoreBanner(currentUser, restoreMessage) {
    const banner = document.getElementById("user-restore-banner");
    if (!currentUser || !restoreMessage) {
      banner.classList.add("hidden");
      banner.innerHTML = "";
      return;
    }

    const votedList = currentUser.voted_ids || [];
    const votedText = votedList.length > 0 ? votedList.join(", ") : "chưa bình chọn bài nào";

    banner.innerHTML =
      "<span><strong>" + escapeHtml(restoreMessage) + "</strong> Mã: " +
      escapeHtml(currentUser.user_id) + " · Đã chọn: " + escapeHtml(votedText) + ".</span>" +
      '<button type="button" class="btn-link" id="dismiss-banner-btn">Ẩn thông báo</button>';
    banner.classList.remove("hidden");
  }

  function renderSubmissionsGrid(filteredEntries, currentUser) {
    const grid = document.getElementById("submissions-grid");
    if (!filteredEntries.length) {
      grid.innerHTML =
        '<div class="empty-state">' +
        "<h3>Không tìm thấy bài dự thi phù hợp</h3>" +
        "<p>Hãy thử đổi từ khóa tìm kiếm hoặc bỏ bớt bộ lọc hiện tại.</p>" +
        "</div>";
      return;
    }

    const votedIds = currentUser && Array.isArray(currentUser.voted_ids) ? currentUser.voted_ids : [];
    const maxVotes = window.APP_CONFIG.MAX_VOTES_PER_USER;
    const allowUnvote = window.APP_CONFIG.ALLOW_UNVOTE;
    const allowSwitch = maxVotes === 1 && window.APP_CONFIG.ALLOW_SWITCH_VOTE;
    const isLocked = window.APP_CONFIG.VOTING_LOCKED;
    const isOutOfVotes = currentUser && votedIds.length >= maxVotes;

    grid.innerHTML = filteredEntries
      .map((entry) => {
        const isVoted = votedIds.includes(entry.entry_id);
        let voteBtnClass = "btn-primary";
        let voteBtnLabel = "Bình chọn";
        let voteBtnDisabled = "";

        if (isLocked) {
          voteBtnClass = isVoted ? "btn-voted" : "btn-outline";
          voteBtnLabel = isVoted ? "Đã bình chọn" : "Đã khóa";
          voteBtnDisabled = " disabled";
        } else if (isVoted) {
          voteBtnClass = "btn-voted";
          voteBtnLabel = allowUnvote ? "Đã chọn · Hủy" : "Đã bình chọn";
          if (!allowUnvote) voteBtnDisabled = " disabled";
        } else if (isOutOfVotes && allowSwitch) {
          voteBtnClass = "btn-switch";
          voteBtnLabel = "Đổi sang bài này";
        } else if (isOutOfVotes) {
          voteBtnClass = "btn-outline";
          voteBtnLabel = "Hết lượt";
          voteBtnDisabled = " disabled";
        }

        const mediaContent = entry.image_url
          ? '<img src="' + escapeHtml(entry.image_url) + '" alt="' + escapeHtml(entry.title) + '" loading="lazy" />'
          : createPlaceholderSvg(entry);

        return (
          '<article class="entry-card' + (isVoted ? " is-voted" : "") + '" data-entry-id="' + escapeHtml(entry.entry_id) + '">' +
          '<div class="entry-media" data-action="detail" data-entry-id="' + escapeHtml(entry.entry_id) + '">' +
          mediaContent +
          '<div class="entry-badges">' +
          '<span class="badge badge-code">' + escapeHtml(entry.entry_id) + "</span>" +
          '<span class="badge badge-category">' + escapeHtml(entry.category) + "</span>" +
          "</div>" +
          (isVoted ? '<span class="badge badge-voted">&#10003; Đã bình chọn</span>' : "") +
          "</div>" +
          '<div class="entry-body">' +
          '<h3 class="entry-title" data-action="detail" data-entry-id="' + escapeHtml(entry.entry_id) + '">' +
          escapeHtml(entry.title) +
          "</h3>" +
          '<p class="entry-author">Tác giả / Đội thi: ' + escapeHtml(entry.author_team) + "</p>" +
          '<p class="entry-desc">' + escapeHtml(entry.description) + "</p>" +
          '<div class="entry-footer">' +
          '<span class="vote-counter"><strong>' + (Number(entry.vote_count) || 0) + "</strong> lượt</span>" +
          '<div class="entry-actions">' +
          '<button type="button" class="btn btn-outline btn-sm" data-action="detail" data-entry-id="' + escapeHtml(entry.entry_id) + '">Chi tiết</button>' +
          '<button type="button" class="btn ' + voteBtnClass + ' btn-sm" data-action="vote" data-entry-id="' + escapeHtml(entry.entry_id) + '"' + voteBtnDisabled + ">" +
          voteBtnLabel +
          "</button>" +
          "</div>" +
          "</div>" +
          "</div>" +
          "</article>"
        );
      })
      .join("");
  }

  function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    modal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    modal.classList.add("hidden");

    const anyOpen = document.querySelector(".modal-backdrop:not(.hidden)");
    if (!anyOpen) {
      document.body.style.overflow = "";
    }
  }

  function renderDetailModal(entry, currentUser) {
    const body = document.getElementById("detail-modal-body");
    const votedIds = currentUser && Array.isArray(currentUser.voted_ids) ? currentUser.voted_ids : [];
    const isVoted = votedIds.includes(entry.entry_id);
    const maxVotes = window.APP_CONFIG.MAX_VOTES_PER_USER;
    const isOutOfVotes = currentUser && votedIds.length >= maxVotes;
    const allowUnvote = window.APP_CONFIG.ALLOW_UNVOTE;
    const allowSwitch = maxVotes === 1 && window.APP_CONFIG.ALLOW_SWITCH_VOTE;
    const isLocked = window.APP_CONFIG.VOTING_LOCKED;

    let btnClass = "btn-primary";
    let btnLabel = "Bình chọn tác phẩm này";
    let btnDisabled = "";

    if (isLocked) {
      btnClass = isVoted ? "btn-voted" : "btn-outline";
      btnLabel = isVoted ? "Đã bình chọn (đã khóa)" : "Cổng bình chọn đã khóa";
      btnDisabled = " disabled";
    } else if (isVoted) {
      btnClass = "btn-voted";
      btnLabel = allowUnvote ? "Đã bình chọn (nhấn để hủy)" : "Đã bình chọn";
      if (!allowUnvote) btnDisabled = " disabled";
    } else if (isOutOfVotes && allowSwitch) {
      btnClass = "btn-switch";
      btnLabel = "Đổi lựa chọn sang bài này";
    } else if (isOutOfVotes) {
      btnClass = "btn-outline";
      btnLabel = "Bạn đã dùng hết lượt bình chọn";
      btnDisabled = " disabled";
    }

    const mediaContent = entry.image_url
      ? '<img src="' + escapeHtml(entry.image_url) + '" alt="' + escapeHtml(entry.title) + '" />'
      : createPlaceholderSvg(entry);

    body.innerHTML =
      '<div class="detail-media">' + mediaContent + "</div>" +
      '<div class="detail-meta-row">' +
      '<span class="badge badge-code">' + escapeHtml(entry.entry_id) + "</span>" +
      '<span class="badge badge-category">' + escapeHtml(entry.category) + "</span>" +
      (isVoted ? '<span class="badge" style="background: var(--success-soft); color: var(--success);">Bạn đã bình chọn</span>' : "") +
      "</div>" +
      '<h2 class="detail-title" id="detail-modal-title">' + escapeHtml(entry.title) + "</h2>" +
      '<p class="detail-author">Tác giả / Đội thi: <strong>' + escapeHtml(entry.author_team) + "</strong></p>" +
      '<p class="detail-desc">' + escapeHtml(entry.description) + "</p>" +
      '<div class="detail-footer">' +
      '<span class="vote-counter"><strong>' + (Number(entry.vote_count) || 0) + "</strong> lượt bình chọn</span>" +
      '<button type="button" class="btn ' + btnClass + '" data-action="vote" data-entry-id="' + escapeHtml(entry.entry_id) + '"' + btnDisabled + ">" +
      btnLabel +
      "</button>" +
      "</div>";

    openModal("detail-modal");
  }

  function setLoginError(message) {
    const errorEl = document.getElementById("login-error");
    if (!message) {
      errorEl.textContent = "";
      errorEl.classList.add("hidden");
      return;
    }
    errorEl.textContent = message;
    errorEl.classList.remove("hidden");
  }

  function showToast(message, type) {
    const container = document.getElementById("toast-container");
    const toast = document.createElement("div");
    toast.className = "toast toast-" + (type || "info");
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 3600);
  }

  return {
    renderBranding,
    renderCategoryOptions,
    renderHeaderUser,
    renderStats,
    renderRestoreBanner,
    renderSubmissionsGrid,
    renderDetailModal,
    openModal,
    closeModal,
    setLoginError,
    showToast
  };
})();
