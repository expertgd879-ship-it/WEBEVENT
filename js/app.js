/**
 * Điều phối chính Bản v3 (js/app.js).
 * Quản lý: 5 tab, 3 lựa chọn độc lập (Ảnh đơn, Bộ ảnh, Yêu thích),
 * xem chi tiết Bộ ảnh với < | > và chế độ "Xem tất cả ảnh".
 */
window.App = (function () {
  const state = {
    submissions: [],
    currentUser: null,
    activeTab: "ALL",       // ALL | Ảnh đơn | Bộ ảnh | FAVORITE | MOST_VOTED
    rankFilter: "ALL",      // ALL | Ảnh đơn | Bộ ảnh (chỉ dùng trong tab MOST_VOTED)
    searchQuery: "",
    sortBy: "order",
    onlyVoted: false,
    restoreMessage: "",
    activeDetailId: "",
    activePhotoIndex: 0,
    expandedAlbum: false,
    pendingAction: null,    // { type: "vote" | "favorite", entryId }
    isBusy: false
  };

  function getFilteredEntries() {
    const query = state.searchQuery.trim().toLowerCase();
    const user = state.currentUser;

    const filtered = state.submissions.filter((entry) => {
      if ((state.activeTab === "Ảnh đơn" || state.activeTab === "Bộ ảnh") && entry.category !== state.activeTab) {
        return false;
      }
      if (state.activeTab === "MOST_VOTED" && state.rankFilter !== "ALL" && entry.category !== state.rankFilter) {
        return false;
      }
      if (state.onlyVoted && user) {
        const picked =
          user.voted_single_id === entry.entry_id ||
          user.voted_album_id === entry.entry_id ||
          user.voted_favorite_id === entry.entry_id;
        if (!picked) return false;
      }
      if (query) {
        const text = [entry.entry_id, entry.title, entry.author_team, entry.description].join(" ").toLowerCase();
        if (!text.includes(query)) return false;
      }
      return true;
    });

    const sorted = filtered.slice();
    if (state.activeTab === "MOST_VOTED") {
      sorted.sort((a, b) => (Number(b.vote_count) || 0) - (Number(a.vote_count) || 0));
    } else if (state.activeTab === "FAVORITE" && state.sortBy === "order") {
      sorted.sort((a, b) => (Number(b.favorite_count) || 0) - (Number(a.favorite_count) || 0));
    } else if (state.sortBy === "votes_desc") {
      sorted.sort((a, b) => (Number(b.vote_count) || 0) - (Number(a.vote_count) || 0));
    } else if (state.sortBy === "title_asc") {
      sorted.sort((a, b) => String(a.title).localeCompare(String(b.title), "vi"));
    } else {
      sorted.sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
    }
    return sorted;
  }

  function renderAll() {
    window.UI.renderNavTabs(state.submissions, state.activeTab);
    window.UI.renderHeaderUser(state.currentUser);
    window.UI.renderHeroStats(state.currentUser);
    window.UI.renderStepProgress(state.currentUser);
    window.UI.renderRestoreBanner(state.currentUser, state.restoreMessage);
    window.UI.renderTabSummary(state);

    const list = getFilteredEntries();
    window.UI.renderGalleryHeader(state.activeTab, list.length, state.onlyVoted);

    if (state.activeTab === "MOST_VOTED" && !state.onlyVoted) {
      window.UI.renderRankingList(list, state.currentUser);
    } else {
      window.UI.renderCards(list, state.currentUser, state.activeTab);
    }

    document.getElementById("v3-only-voted-btn").setAttribute("aria-pressed", state.onlyVoted ? "true" : "false");

    const detailModal = document.getElementById("v3-detail-modal");
    if (state.activeDetailId && !detailModal.classList.contains("hidden")) {
      const entry = state.submissions.find((item) => item.entry_id === state.activeDetailId);
      if (entry) {
        window.UI.renderDetailModal(entry, state.currentUser, state.activePhotoIndex, state.expandedAlbum);
      }
    }
  }

  function openLoginModal() {
    window.UI.setLoginError("");
    document.getElementById("v3-demo-box").classList.toggle("hidden", !window.APP_CONFIG.USE_MOCK_DATA);
    window.UI.openModal("v3-login-modal");
    document.getElementById("v3-login-identifier").focus();
  }

  function updateEntryInState(updatedEntry) {
    if (!updatedEntry) return;
    const idx = state.submissions.findIndex((item) => item.entry_id === updatedEntry.entry_id);
    if (idx !== -1) state.submissions[idx] = updatedEntry;
  }

  async function handleLoginSubmit(event) {
    event.preventDefault();
    if (state.isBusy) return;

    const btn = document.getElementById("v3-login-submit");
    state.isBusy = true;
    btn.disabled = true;
    btn.textContent = "Đang kiểm tra...";
    window.UI.setLoginError("");

    try {
      const result = await window.ApiService.loginOrRegisterUser({
        identifier: document.getElementById("v3-login-identifier").value,
        full_name: document.getElementById("v3-login-name").value,
        phone: document.getElementById("v3-login-phone").value,
        class_or_unit: document.getElementById("v3-login-unit").value
      });

      state.currentUser = result.user;
      window.StorageService.saveSessionUserId(result.user.user_id);

      if (result.restored) {
        state.restoreMessage = "Đã khôi phục nguyên trạng dữ liệu:";
        window.UI.showToast("Chào mừng trở lại, " + result.user.full_name + "!", "success");
      } else {
        state.restoreMessage = "Đăng ký mới thành công:";
        window.UI.showToast("Xin chào " + result.user.full_name + "! Bạn có 3 lượt chọn độc lập.", "success");
      }

      document.getElementById("v3-login-form").reset();
      window.UI.closeModal("v3-login-modal");
      renderAll();

      if (state.pendingAction) {
        const pending = state.pendingAction;
        state.pendingAction = null;
        if (pending.type === "favorite") await handleFavorite(pending.entryId);
        else await handleVote(pending.entryId);
      }
    } catch (error) {
      window.UI.setLoginError(error.message || "Không thể đăng nhập.");
    } finally {
      state.isBusy = false;
      btn.disabled = false;
      btn.textContent = "Tiếp tục & Kiểm tra dữ liệu";
    }
  }

  function handleLogout() {
    window.StorageService.clearSessionUserId();
    state.currentUser = null;
    state.onlyVoted = false;
    state.restoreMessage = "";
    state.pendingAction = null;
    window.UI.showToast("Đã đăng xuất. Dữ liệu vẫn giữ nguyên để khôi phục khi quay lại.", "info");
    renderAll();
  }

  async function handleVote(entryId) {
    if (state.isBusy) return;
    if (!state.currentUser) {
      state.pendingAction = { type: "vote", entryId };
      window.UI.showToast("Vui lòng đăng nhập để bình chọn tác phẩm.", "info");
      openLoginModal();
      return;
    }

    const entry = state.submissions.find((item) => item.entry_id === entryId);
    if (!entry) return;
    const currentSlot = entry.category === window.APP_CONFIG.CATEGORY_ALBUM
      ? state.currentUser.voted_album_id
      : state.currentUser.voted_single_id;
    const action = currentSlot === entryId ? "UNVOTE" : "VOTE";

    state.isBusy = true;
    try {
      const result = await window.ApiService.submitCategoryVote(state.currentUser.user_id, entryId, action);
      state.currentUser = result.user;
      updateEntryInState(result.entry);
      updateEntryInState(result.switchedFromEntry);

      if (result.action === "SWITCH" && result.switchedFromEntry) {
        window.UI.showToast(
          'Đã đổi lựa chọn ' + entry.category + ' sang "' + result.entry.title + '".',
          "success"
        );
      } else if (result.action === "VOTE") {
        window.UI.showToast('Đã bình chọn "' + result.entry.title + '" (' + entry.category + ").", "success");
      } else if (result.action === "UNVOTE") {
        window.UI.showToast('Đã hủy bình chọn "' + result.entry.title + '".', "info");
      }
      renderAll();
    } catch (error) {
      window.UI.showToast(error.message || "Không thể bình chọn.", "error");
    } finally {
      state.isBusy = false;
    }
  }

  async function handleFavorite(entryId) {
    if (state.isBusy) return;
    if (!state.currentUser) {
      state.pendingAction = { type: "favorite", entryId };
      window.UI.showToast("Vui lòng đăng nhập để chọn tác phẩm Yêu thích.", "info");
      openLoginModal();
      return;
    }

    const action = state.currentUser.voted_favorite_id === entryId ? "UNFAVORITE" : "FAVORITE";
    state.isBusy = true;
    try {
      const result = await window.ApiService.submitFavoriteVote(state.currentUser.user_id, entryId, action);
      state.currentUser = result.user;
      updateEntryInState(result.entry);
      updateEntryInState(result.switchedFromEntry);

      if (result.action === "SWITCH_FAVORITE") {
        window.UI.showToast('Đã đổi Yêu thích sang "' + result.entry.title + '".', "success");
      } else if (result.action === "FAVORITE") {
        window.UI.showToast('Đã chọn "' + result.entry.title + '" là tác phẩm Yêu thích.', "success");
      } else if (result.action === "UNFAVORITE") {
        window.UI.showToast('Đã bỏ Yêu thích "' + result.entry.title + '".', "info");
      }
      renderAll();
    } catch (error) {
      window.UI.showToast(error.message || "Không thể cập nhật Yêu thích.", "error");
    } finally {
      state.isBusy = false;
    }
  }

  function stepDetailEntry(direction) {
    const list = getFilteredEntries();
    const pool = list.length ? list : state.submissions;
    if (!pool.length) return;
    const idx = pool.findIndex((item) => item.entry_id === state.activeDetailId);
    const nextIdx = idx === -1 ? 0 : (idx + direction + pool.length) % pool.length;
    state.activeDetailId = pool[nextIdx].entry_id;
    state.activePhotoIndex = 0;
    state.expandedAlbum = false;
    window.UI.renderDetailModal(pool[nextIdx], state.currentUser, 0, false);
  }

  function stepDetailPhoto(direction) {
    const entry = state.submissions.find((item) => item.entry_id === state.activeDetailId);
    if (!entry) return;
    const total = Array.isArray(entry.images) ? entry.images.length : 1;
    if (total <= 1) return;
    state.activePhotoIndex = (state.activePhotoIndex + direction + total) % total;
    window.UI.updateCarouselPosition(entry, state.activePhotoIndex);
  }

  function goToDetailPhoto(index) {
    const entry = state.submissions.find((item) => item.entry_id === state.activeDetailId);
    if (!entry) return;
    const total = Array.isArray(entry.images) ? entry.images.length : 1;
    if (total <= 1) return;
    state.activePhotoIndex = Math.max(0, Math.min(index, total - 1));
    window.UI.updateCarouselPosition(entry, state.activePhotoIndex);
  }

  // Hỗ trợ vuốt cảm ứng / kéo chuột ngang cho carousel Bộ ảnh
  function bindCarouselSwipe() {
    const detailBody = document.getElementById("v3-detail-body");
    let startX = 0;
    let deltaX = 0;
    let dragging = false;

    detailBody.addEventListener("pointerdown", (event) => {
      const frame = event.target.closest("#v3-carousel-frame.is-album");
      if (!frame || event.target.closest("button")) return;
      dragging = true;
      startX = event.clientX;
      deltaX = 0;
      frame.classList.add("is-dragging");
      const track = document.getElementById("v3-carousel-track");
      if (track) track.classList.add("is-dragging");
    });

    window.addEventListener("pointermove", (event) => {
      if (!dragging) return;
      deltaX = event.clientX - startX;
      const track = document.getElementById("v3-carousel-track");
      if (track) {
        track.style.transform = "translateX(calc(-" + (state.activePhotoIndex * 100) + "% + " + deltaX + "px))";
      }
    });

    function finishDrag() {
      if (!dragging) return;
      dragging = false;
      const frame = document.getElementById("v3-carousel-frame");
      if (frame) frame.classList.remove("is-dragging");

      if (Math.abs(deltaX) > 45) {
        stepDetailPhoto(deltaX < 0 ? 1 : -1);
      } else {
        const entry = state.submissions.find((item) => item.entry_id === state.activeDetailId);
        if (entry) window.UI.updateCarouselPosition(entry, state.activePhotoIndex);
      }
      deltaX = 0;
    }

    window.addEventListener("pointerup", finishDrag);
    window.addEventListener("pointercancel", finishDrag);
  }

  function bindEvents() {
    document.getElementById("v3-login-form").addEventListener("submit", handleLoginSubmit);

    document.getElementById("v3-search-input").addEventListener("input", (event) => {
      state.searchQuery = event.target.value;
      renderAll();
    });

    document.getElementById("v3-sort-select").addEventListener("change", (event) => {
      state.sortBy = event.target.value;
      renderAll();
    });

    document.getElementById("v3-only-voted-btn").addEventListener("click", () => {
      if (!state.currentUser) {
        window.UI.showToast("Hãy đăng nhập để xem các tác phẩm bạn đã chọn.", "info");
        openLoginModal();
        return;
      }
      state.onlyVoted = !state.onlyVoted;
      renderAll();
    });

    document.getElementById("v3-reset-btn").addEventListener("click", () => {
      if (!window.APP_CONFIG.USE_MOCK_DATA) return;
      if (!window.confirm("Đặt lại toàn bộ dữ liệu mẫu v3 về ban đầu?")) return;
      window.StorageService.resetMockDb();
      state.currentUser = null;
      state.activeTab = "ALL";
      state.rankFilter = "ALL";
      state.onlyVoted = false;
      state.restoreMessage = "";
      init();
      window.UI.showToast("Đã đặt lại dữ liệu mẫu.", "info");
    });

    document.body.addEventListener("click", (event) => {
      const target = event.target;

      const tabBtn = target.closest("[data-tab]");
      if (tabBtn) {
        state.activeTab = tabBtn.dataset.tab || "ALL";
        state.onlyVoted = false;
        renderAll();
        document.getElementById("v3-gallery-section").scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }

      const rankFilterBtn = target.closest("[data-rank-filter]");
      if (rankFilterBtn) {
        state.rankFilter = rankFilterBtn.dataset.rankFilter || "ALL";
        renderAll();
        return;
      }

      if (
        target.closest("#v3-open-login-btn") ||
        target.closest("#v3-hero-login-btn") ||
        target.closest("#v3-footer-login-btn")
      ) {
        openLoginModal();
        return;
      }

      if (target.closest("#v3-logout-btn")) {
        handleLogout();
        return;
      }

      if (target.closest("#v3-dismiss-banner")) {
        state.restoreMessage = "";
        window.UI.renderRestoreBanner(state.currentUser, "");
        return;
      }

      const stepBtn = target.closest("[data-step-action]");
      if (stepBtn) {
        if (stepBtn.dataset.stepAction === "login") openLoginModal();
        if (stepBtn.dataset.stepAction === "browse") {
          document.getElementById("v3-gallery-section").scrollIntoView({ behavior: "smooth", block: "start" });
        }
        return;
      }

      const demoChip = target.closest(".demo-chip");
      if (demoChip) {
        document.getElementById("v3-login-identifier").value = demoChip.dataset.demoId || "";
        document.getElementById("v3-login-name").value = demoChip.dataset.demoName || "";
        document.getElementById("v3-login-phone").value = demoChip.dataset.demoPhone || "";
        window.UI.setLoginError("");
        return;
      }

      const photoNav = target.closest("[data-photo-nav]");
      if (photoNav) {
        stepDetailPhoto(photoNav.dataset.photoNav === "prev" ? -1 : 1);
        return;
      }

      const dotBtn = target.closest("[data-carousel-dot]");
      if (dotBtn) {
        goToDetailPhoto(Number(dotBtn.dataset.carouselDot) || 0);
        return;
      }

      const entryNav = target.closest("[data-entry-nav]");
      if (entryNav) {
        stepDetailEntry(entryNav.dataset.entryNav === "prev" ? -1 : 1);
        return;
      }

      const expandBtn = target.closest("[data-toggle-expand]");
      if (expandBtn) {
        state.expandedAlbum = !state.expandedAlbum;
        const entry = state.submissions.find((item) => item.entry_id === state.activeDetailId);
        if (entry) {
          window.UI.renderDetailModal(entry, state.currentUser, state.activePhotoIndex, state.expandedAlbum);
        }
        return;
      }

      const pickPhoto = target.closest("[data-pick-photo]");
      if (pickPhoto) {
        state.activePhotoIndex = Number(pickPhoto.dataset.pickPhoto) || 0;
        state.expandedAlbum = false;
        const entry = state.submissions.find((item) => item.entry_id === state.activeDetailId);
        if (entry) {
          window.UI.renderDetailModal(entry, state.currentUser, state.activePhotoIndex, false);
        }
        return;
      }

      const closeBtn = target.closest("[data-close-modal]");
      if (closeBtn) {
        const id = closeBtn.getAttribute("data-close-modal");
        window.UI.closeModal(id);
        if (id === "v3-detail-modal") {
          state.activeDetailId = "";
          state.expandedAlbum = false;
        }
        if (id === "v3-login-modal") state.pendingAction = null;
        return;
      }

      if (target.classList.contains("modal-backdrop")) {
        window.UI.closeModal(target.id);
        if (target.id === "v3-detail-modal") {
          state.activeDetailId = "";
          state.expandedAlbum = false;
        }
        if (target.id === "v3-login-modal") state.pendingAction = null;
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
            state.activePhotoIndex = 0;
            state.expandedAlbum = false;
            window.UI.renderDetailModal(entry, state.currentUser, 0, false);
          }
        } else if (action === "vote") {
          handleVote(entryId);
        } else if (action === "favorite") {
          handleFavorite(entryId);
        }
      }
    });

    document.addEventListener("keydown", (event) => {
      const detailOpen = !document.getElementById("v3-detail-modal").classList.contains("hidden");
      if (event.key === "Escape") {
        window.UI.closeModal("v3-login-modal");
        window.UI.closeModal("v3-detail-modal");
        state.activeDetailId = "";
        state.expandedAlbum = false;
        state.pendingAction = null;
      } else if (detailOpen && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
        const dir = event.key === "ArrowLeft" ? -1 : 1;
        const entry = state.submissions.find((item) => item.entry_id === state.activeDetailId);
        if (entry && Array.isArray(entry.images) && entry.images.length > 1 && !state.expandedAlbum) {
          stepDetailPhoto(dir);
        } else {
          stepDetailEntry(dir);
        }
      }
    });
  }

  async function init() {
    window.UI.renderBranding();
    window.UI.renderSkeleton();

    try {
      state.submissions = await window.ApiService.fetchSubmissions();
    } catch (error) {
      window.UI.showToast(error.message || "Không tải được danh sách tác phẩm.", "error");
    }

    const savedId = window.StorageService.getSessionUserId();
    if (savedId) {
      try {
        const result = await window.ApiService.loginOrRegisterUser({ user_id: savedId });
        state.currentUser = result.user;
        state.restoreMessage = "Đã tự động khôi phục phiên đăng nhập:";
      } catch (error) {
        window.StorageService.clearSessionUserId();
        state.currentUser = null;
      }
    }

    renderAll();
  }

  document.addEventListener("DOMContentLoaded", () => {
    bindEvents();
    bindCarouselSwipe();
    init();
  });

  return { state };
})();
