/**
 * Điều phối chính của ứng dụng F-LensCamp · Hội Xuân.
 * Quản lý trạng thái, xử lý đăng nhập & khôi phục dữ liệu, lọc/tìm kiếm và bình chọn.
 */
window.App = (function () {
  const state = {
    submissions: [],
    currentUser: null,
    searchQuery: "",
    categoryFilter: "ALL",
    sortBy: "order",
    onlyVoted: false,
    restoreMessage: "",
    activeDetailId: "",
    pendingVoteEntryId: "",
    isBusy: false
  };

  // Trả về danh sách bài dự thi sau khi áp dụng tìm kiếm, lọc và sắp xếp
  function getFilteredSubmissions() {
    const query = state.searchQuery.trim().toLowerCase();
    const votedIds =
      state.currentUser && Array.isArray(state.currentUser.voted_ids)
        ? state.currentUser.voted_ids
        : [];

    const filtered = state.submissions.filter((entry) => {
      if (state.categoryFilter !== "ALL" && entry.category !== state.categoryFilter) {
        return false;
      }
      if (state.onlyVoted && !votedIds.includes(entry.entry_id)) {
        return false;
      }
      if (query) {
        const haystack = [entry.entry_id, entry.title, entry.author_team, entry.description]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) {
          return false;
        }
      }
      return true;
    });

    const sorted = filtered.slice();
    if (state.sortBy === "votes_desc") {
      sorted.sort((a, b) => (Number(b.vote_count) || 0) - (Number(a.vote_count) || 0));
    } else if (state.sortBy === "title_asc") {
      sorted.sort((a, b) => String(a.title).localeCompare(String(b.title), "vi"));
    } else {
      sorted.sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
    }
    return sorted;
  }

  function renderAll() {
    window.UI.renderHeaderUser(state.currentUser);
    window.UI.renderStats(state.submissions, state.currentUser);
    window.UI.renderRestoreBanner(state.currentUser, state.restoreMessage);
    window.UI.renderSubmissionsGrid(getFilteredSubmissions(), state.currentUser);

    const toggleVotedBtn = document.getElementById("toggle-voted-btn");
    toggleVotedBtn.setAttribute("aria-pressed", state.onlyVoted ? "true" : "false");

    // Nếu modal chi tiết đang mở thì cập nhật luôn số phiếu & nút bình chọn bên trong
    const detailModal = document.getElementById("detail-modal");
    if (state.activeDetailId && !detailModal.classList.contains("hidden")) {
      const entry = state.submissions.find((item) => item.entry_id === state.activeDetailId);
      if (entry) {
        window.UI.renderDetailModal(entry, state.currentUser);
      }
    }
  }

  function openLoginModal() {
    window.UI.setLoginError("");
    const demoBox = document.getElementById("demo-accounts-box");
    demoBox.classList.toggle("hidden", !window.APP_CONFIG.USE_MOCK_DATA);
    window.UI.openModal("login-modal");
    document.getElementById("login-identifier").focus();
  }

  /**
   * Xử lý đăng nhập / đăng ký:
   * Khi gọi API, nếu Email / MSSV hoặc SĐT đã tồn tại thì hệ thống tự khôi phục nguyên trạng.
   */
  async function handleLoginSubmit(event) {
    event.preventDefault();
    if (state.isBusy) return;

    const payload = {
      identifier: document.getElementById("login-identifier").value,
      full_name: document.getElementById("login-full-name").value,
      phone: document.getElementById("login-phone").value,
      class_or_unit: document.getElementById("login-unit").value
    };

    const submitBtn = document.getElementById("login-submit-btn");
    state.isBusy = true;
    submitBtn.disabled = true;
    submitBtn.textContent = "Đang kiểm tra dữ liệu...";
    window.UI.setLoginError("");

    try {
      const result = await window.ApiService.loginOrRegisterUser(payload);
      state.currentUser = result.user;
      window.StorageService.saveSessionUserId(result.user.user_id);

      if (result.restored) {
        const count = (result.user.voted_ids || []).length;
        state.restoreMessage =
          "Đã khôi phục nguyên trạng dữ liệu bình chọn cũ (" + count + " bài đã chọn).";
        window.UI.showToast(
          "Chào mừng trở lại, " + result.user.full_name + "! Đã khôi phục " + count + " lượt bình chọn.",
          "success"
        );
      } else {
        state.restoreMessage = "Đăng ký mới thành công. Dữ liệu của bạn đã được lưu.";
        window.UI.showToast(
          "Xin chào " + result.user.full_name + "! Tài khoản đã sẵn sàng bình chọn.",
          "success"
        );
      }

      document.getElementById("login-form").reset();
      window.UI.closeModal("login-modal");
      renderAll();

      // Nếu người dùng vừa bấm bình chọn lúc chưa đăng nhập thì thực hiện tiếp ngay
      if (state.pendingVoteEntryId) {
        const targetId = state.pendingVoteEntryId;
        state.pendingVoteEntryId = "";
        await handleToggleVote(targetId);
      }
    } catch (error) {
      window.UI.setLoginError(error.message || "Không thể đăng nhập. Vui lòng thử lại.");
    } finally {
      state.isBusy = false;
      submitBtn.disabled = false;
      submitBtn.textContent = "Tiếp tục & Kiểm tra dữ liệu";
    }
  }

  // Đăng xuất chỉ xóa phiên local; dữ liệu trong mock DB (hoặc Sheet) vẫn giữ nguyên để khôi phục lần sau
  function handleLogout() {
    window.StorageService.clearSessionUserId();
    state.currentUser = null;
    state.onlyVoted = false;
    state.restoreMessage = "";
    state.pendingVoteEntryId = "";
    window.UI.showToast("Đã đăng xuất. Khi đăng nhập lại, dữ liệu sẽ được khôi phục.", "info");
    renderAll();
  }

  async function handleToggleVote(entryId) {
    if (state.isBusy) return;

    if (!state.currentUser) {
      state.pendingVoteEntryId = entryId;
      window.UI.showToast("Vui lòng đăng nhập để bình chọn bài dự thi.", "info");
      openLoginModal();
      return;
    }

    const votedIds = state.currentUser.voted_ids || [];
    const action = votedIds.includes(entryId) ? "UNVOTE" : "VOTE";

    state.isBusy = true;
    try {
      const result = await window.ApiService.submitVote(
        state.currentUser.user_id,
        entryId,
        action
      );

      state.currentUser = result.user;

      const updatedIdx = state.submissions.findIndex((item) => item.entry_id === entryId);
      if (updatedIdx !== -1 && result.entry) {
        state.submissions[updatedIdx] = result.entry;
      }
      if (result.switchedFromEntry) {
        const oldIdx = state.submissions.findIndex(
          (item) => item.entry_id === result.switchedFromEntry.entry_id
        );
        if (oldIdx !== -1) {
          state.submissions[oldIdx] = result.switchedFromEntry;
        }
      }

      if (result.action === "SWITCH" && result.switchedFromEntry) {
        window.UI.showToast(
          "Đã đổi bình chọn từ \"" + result.switchedFromEntry.title + "\" sang \"" + result.entry.title + "\".",
          "success"
        );
      } else if (result.action === "VOTE") {
        window.UI.showToast("Đã bình chọn cho \"" + result.entry.title + "\".", "success");
      } else if (result.action === "UNVOTE") {
        window.UI.showToast("Đã hủy bình chọn cho \"" + result.entry.title + "\".", "info");
      }

      renderAll();
    } catch (error) {
      window.UI.showToast(error.message || "Thao tác bình chọn thất bại.", "error");
    } finally {
      state.isBusy = false;
    }
  }

  function handleResetMockData() {
    if (!window.APP_CONFIG.USE_MOCK_DATA) return;
    const confirmed = window.confirm(
      "Đặt lại toàn bộ dữ liệu mẫu (mock data) về trạng thái ban đầu?"
    );
    if (!confirmed) return;

    window.StorageService.resetMockDb();
    state.currentUser = null;
    state.onlyVoted = false;
    state.restoreMessage = "";
    state.pendingVoteEntryId = "";
    initApp();
    window.UI.showToast("Đã đặt lại dữ liệu mẫu về ban đầu.", "info");
  }

  function bindEvents() {
    document.getElementById("login-form").addEventListener("submit", handleLoginSubmit);

    document.getElementById("search-input").addEventListener("input", (event) => {
      state.searchQuery = event.target.value;
      window.UI.renderSubmissionsGrid(getFilteredSubmissions(), state.currentUser);
    });

    document.getElementById("category-filter").addEventListener("change", (event) => {
      state.categoryFilter = event.target.value;
      window.UI.renderSubmissionsGrid(getFilteredSubmissions(), state.currentUser);
    });

    document.getElementById("sort-select").addEventListener("change", (event) => {
      state.sortBy = event.target.value;
      window.UI.renderSubmissionsGrid(getFilteredSubmissions(), state.currentUser);
    });

    document.getElementById("toggle-voted-btn").addEventListener("click", () => {
      if (!state.currentUser) {
        window.UI.showToast("Hãy đăng nhập để xem các bài bạn đã bình chọn.", "info");
        openLoginModal();
        return;
      }
      state.onlyVoted = !state.onlyVoted;
      renderAll();
    });

    document.getElementById("reset-mock-btn").addEventListener("click", handleResetMockData);

    // Ủy quyền sự kiện (event delegation) cho header, grid, modal và tài khoản mẫu
    document.body.addEventListener("click", (event) => {
      const target = event.target;

      if (target.closest("#open-login-btn")) {
        openLoginModal();
        return;
      }

      if (target.closest("#logout-btn")) {
        handleLogout();
        return;
      }

      if (target.closest("#dismiss-banner-btn")) {
        state.restoreMessage = "";
        window.UI.renderRestoreBanner(state.currentUser, "");
        return;
      }

      const demoChip = target.closest(".demo-chip");
      if (demoChip) {
        document.getElementById("login-identifier").value = demoChip.dataset.demoId || "";
        document.getElementById("login-full-name").value = demoChip.dataset.demoName || "";
        document.getElementById("login-phone").value = demoChip.dataset.demoPhone || "";
        window.UI.setLoginError("");
        return;
      }

      const closeBtn = target.closest("[data-close-modal]");
      if (closeBtn) {
        const modalId = closeBtn.getAttribute("data-close-modal");
        window.UI.closeModal(modalId);
        if (modalId === "detail-modal") state.activeDetailId = "";
        if (modalId === "login-modal") state.pendingVoteEntryId = "";
        return;
      }

      if (target.classList.contains("modal-backdrop")) {
        window.UI.closeModal(target.id);
        if (target.id === "detail-modal") state.activeDetailId = "";
        if (target.id === "login-modal") state.pendingVoteEntryId = "";
        return;
      }

      const actionEl = target.closest("[data-action]");
      if (actionEl) {
        const action = actionEl.getAttribute("data-action");
        const entryId = actionEl.getAttribute("data-entry-id");
        if (action === "detail") {
          const entry = state.submissions.find((item) => item.entry_id === entryId);
          if (entry) {
            state.activeDetailId = entryId;
            window.UI.renderDetailModal(entry, state.currentUser);
          }
        } else if (action === "vote") {
          handleToggleVote(entryId);
        }
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        window.UI.closeModal("login-modal");
        window.UI.closeModal("detail-modal");
        state.activeDetailId = "";
        state.pendingVoteEntryId = "";
      }
    });
  }

  /**
   * Khởi tạo ứng dụng:
   * Nạp bài dự thi và kiểm tra nếu có phiên đăng nhập cũ thì đồng bộ/khôi phục lại từ API.
   */
  async function initApp() {
    window.UI.renderBranding();
    window.UI.renderCategoryOptions();

    try {
      state.submissions = await window.ApiService.fetchSubmissions();
    } catch (error) {
      window.UI.showToast(error.message || "Không tải được danh sách bài dự thi.", "error");
    }

    const savedUserId = window.StorageService.getSessionUserId();
    if (savedUserId) {
      try {
        const result = await window.ApiService.loginOrRegisterUser({ user_id: savedUserId });
        state.currentUser = result.user;
        const count = (result.user.voted_ids || []).length;
        state.restoreMessage =
          "Đã tự động khôi phục phiên đăng nhập trước đó (" + count + " bài đã chọn).";
      } catch (error) {
        // Nếu dữ liệu cũ không còn tồn tại thì xóa phiên để tránh kẹt
        window.StorageService.clearSessionUserId();
        state.currentUser = null;
      }
    }

    renderAll();
  }

  document.addEventListener("DOMContentLoaded", () => {
    bindEvents();
    initApp();
  });

  return { state };
})();
