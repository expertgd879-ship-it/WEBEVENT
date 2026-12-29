/**
 * Lớp giao diện Bản v3 (mộc mạc, mảnh mai, giữ 2 tông Đỏ son & Vàng đồng).
 * Hỗ trợ:
 *   - 5 tab điều hướng ngay sát logo (Tất cả, Ảnh đơn, Bộ ảnh, Yêu thích, Bình chọn nhiều nhất)
 *   - Thống kê tách biệt hoàn toàn giữa Yêu thích (favorite_count) & Bình chọn (vote_count)
 *   - Xem Bộ ảnh với ảnh bìa nổi bật, mũi tên < | >, và nút "Xem tất cả ảnh" mở rộng khung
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
    const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "?";
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }

  function getEntryImages(entry) {
    if (Array.isArray(entry.images) && entry.images.length > 0) {
      return entry.images;
    }
    return [{ bg: "#8c2320", accent: "#f0ca6d", label: entry.category || "F-LensCamp" }];
  }

  // Sinh ảnh SVG placeholder mộc mạc mang họa tiết hoa mai & ống kính
  function renderPhotoMarkup(entry, imageIndex) {
    const images = getEntryImages(entry);
    const photo = images[imageIndex] || images[0];

    if (typeof photo === "string" && photo.trim()) {
      return '<img src="' + escapeHtml(photo) + '" alt="' + escapeHtml(entry.title) + '" loading="lazy" />';
    }
    if (photo && photo.url) {
      return '<img src="' + escapeHtml(photo.url) + '" alt="' + escapeHtml(photo.label || entry.title) + '" loading="lazy" />';
    }
    if (entry.image_url && imageIndex === 0) {
      return '<img src="' + escapeHtml(entry.image_url) + '" alt="' + escapeHtml(entry.title) + '" loading="lazy" />';
    }

    const bg = (photo && photo.bg) || "#8c2320";
    const accent = (photo && photo.accent) || "#f0ca6d";
    const label = (photo && photo.label) || entry.category || "F-LensCamp";
    const code = escapeHtml(entry.entry_id || "FLC");

    return (
      '<svg viewBox="0 0 640 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' +
      escapeHtml(entry.title + " - " + label) + '">' +
      '<rect width="640" height="400" fill="' + escapeHtml(bg) + '" />' +
      '<rect x="18" y="18" width="604" height="364" rx="14" fill="none" stroke="' + escapeHtml(accent) + '" stroke-opacity="0.38" stroke-width="1.5" />' +
      '<circle cx="515" cy="92" r="96" fill="' + escapeHtml(accent) + '" fill-opacity="0.14" />' +
      '<g stroke="' + escapeHtml(accent) + '" stroke-opacity="0.72" fill="none" stroke-width="4">' +
      '<circle cx="320" cy="176" r="52" />' +
      '<circle cx="320" cy="176" r="20" />' +
      "</g>" +
      '<text x="320" y="284" text-anchor="middle" fill="#fffaf0" font-family="Georgia, serif" font-size="30" font-weight="700" letter-spacing="2">' +
      code +
      "</text>" +
      '<text x="320" y="318" text-anchor="middle" fill="' + escapeHtml(accent) + '" font-family="Segoe UI, system-ui, sans-serif" font-size="16" font-weight="600">' +
      escapeHtml(label) +
      "</text>" +
      "</svg>"
    );
  }

  function isEntryCategoryVoted(entry, user) {
    if (!user) return false;
    return entry.category === window.APP_CONFIG.CATEGORY_ALBUM
      ? user.voted_album_id === entry.entry_id
      : user.voted_single_id === entry.entry_id;
  }

  function getUserCategorySlot(entry, user) {
    if (!user) return "";
    return entry.category === window.APP_CONFIG.CATEGORY_ALBUM
      ? user.voted_album_id || ""
      : user.voted_single_id || "";
  }

  function getTotalUserChoices(user) {
    if (!user) return 0;
    return (user.voted_single_id ? 1 : 0) + (user.voted_album_id ? 1 : 0) + (user.voted_favorite_id ? 1 : 0);
  }

  function renderBranding() {
    const config = window.APP_CONFIG;
    document.getElementById("v3-event-name").textContent = config.EVENT_NAME;
    document.getElementById("v3-sub-title").textContent = config.SUB_TITLE;

    const switchNote = document.getElementById("v3-switch-note");
    switchNote.textContent = config.ALLOW_SWITCH_VOTE
      ? " — có thể đổi lựa chọn trước khi khóa cổng"
      : "";

    document.getElementById("v3-locked-banner").classList.toggle("hidden", !config.VOTING_LOCKED);
    document.getElementById("v3-mode-badge").textContent = config.USE_MOCK_DATA
      ? "Chế độ: Mock Data"
      : "Chế độ: Google Sheets";
    document.getElementById("v3-reset-btn").classList.toggle("hidden", !config.USE_MOCK_DATA);
  }

  function renderNavTabs(submissions, activeTab) {
    const nav = document.getElementById("v3-category-nav");
    const tabs = window.APP_CONFIG.NAV_TABS || [];
    nav.innerHTML = tabs
      .map((tab) => {
        let countText = "";
        if (tab.key === "ALL") countText = String(submissions.length);
        else if (tab.key === "Ảnh đơn" || tab.key === "Bộ ảnh") {
          countText = String(submissions.filter((item) => item.category === tab.key).length);
        }
        const activeClass = tab.key === activeTab ? " is-active" : "";
        return (
          '<button type="button" class="cat-pill' + activeClass + '" data-tab="' + escapeHtml(tab.key) + '">' +
          escapeHtml(tab.label) +
          (countText ? '<span class="cat-count">' + countText + "</span>" : "") +
          "</button>"
        );
      })
      .join("");
  }

  function renderHeaderUser(currentUser) {
    const area = document.getElementById("v3-header-user-area");
    const guestStrip = document.getElementById("v3-guest-strip");

    if (!currentUser) {
      area.innerHTML =
        '<button type="button" class="btn btn-primary btn-sm" id="v3-open-login-btn">Đăng nhập</button>';
      guestStrip.classList.remove("hidden");
      return;
    }

    const chosen = getTotalUserChoices(currentUser);
    area.innerHTML =
      '<div class="user-pill">' +
      '<span class="user-avatar" aria-hidden="true">' + escapeHtml(getInitials(currentUser.full_name)) + "</span>" +
      '<span class="user-meta">' +
      "<strong>" + escapeHtml(currentUser.full_name) + "</strong>" +
      "<small>Đã chọn " + chosen + "/3 mục</small>" +
      "</span>" +
      "</div>" +
      '<button type="button" class="btn btn-outline btn-sm" id="v3-logout-btn">Thoát</button>';
    guestStrip.classList.add("hidden");
  }

  function renderHeroStats(currentUser) {
    document.getElementById("v3-stat-single").textContent = currentUser
      ? currentUser.voted_single_id || "Chưa"
      : "0/1";
    document.getElementById("v3-stat-album").textContent = currentUser
      ? currentUser.voted_album_id || "Chưa"
      : "0/1";
    document.getElementById("v3-stat-fav").textContent = currentUser
      ? currentUser.voted_favorite_id || "Chưa"
      : "0/1";
    document.getElementById("v3-voted-chip").textContent = String(getTotalUserChoices(currentUser));

    const cta = document.getElementById("v3-hero-cta");
    cta.innerHTML = currentUser
      ? ""
      : '<button type="button" class="btn btn-gold" id="v3-hero-login-btn">Đăng nhập để bình chọn</button>';
  }

  function renderStepProgress(currentUser) {
    const s1 = document.getElementById("v3-step-1");
    const s2 = document.getElementById("v3-step-2");
    const s3 = document.getElementById("v3-step-3");
    const chosen = getTotalUserChoices(currentUser);

    s1.className = "step-item" + (currentUser ? " is-done" : " is-active");
    s2.className = "step-item" + (currentUser && chosen === 0 ? " is-active" : currentUser ? " is-done" : "");
    s3.className = "step-item" + (chosen > 0 ? " is-done" : "");
  }

  function renderRestoreBanner(currentUser, message) {
    const banner = document.getElementById("v3-restore-banner");
    if (!currentUser || !message) {
      banner.classList.add("hidden");
      banner.innerHTML = "";
      return;
    }

    const summary =
      "Ảnh đơn: " + (currentUser.voted_single_id || "chưa chọn") +
      " · Bộ ảnh: " + (currentUser.voted_album_id || "chưa chọn") +
      " · Yêu thích: " + (currentUser.voted_favorite_id || "chưa chọn");

    banner.innerHTML =
      "<span><strong>" + escapeHtml(message) + "</strong> " + escapeHtml(summary) + "</span>" +
      '<button type="button" class="link-btn" id="v3-dismiss-banner">Ẩn</button>';
    banner.classList.remove("hidden");
  }

  function renderSkeleton() {
    const grid = document.getElementById("v3-grid");
    grid.innerHTML = Array.from({ length: 6 })
      .map(
        () =>
          '<div class="skeleton-card" aria-hidden="true">' +
          '<div class="skeleton-block skeleton-media"></div>' +
          '<div class="skeleton-block skeleton-line"></div>' +
          '<div class="skeleton-block skeleton-line-sm"></div>' +
          "</div>"
      )
      .join("");
  }

  function getCategoryButtonMeta(entry, currentUser) {
    const isLocked = window.APP_CONFIG.VOTING_LOCKED;
    const isVoted = isEntryCategoryVoted(entry, currentUser);
    const hasOtherInSlot = Boolean(getUserCategorySlot(entry, currentUser)) && !isVoted;
    const allowUnvote = window.APP_CONFIG.ALLOW_UNVOTE;
    const allowSwitch = window.APP_CONFIG.ALLOW_SWITCH_VOTE;

    if (isLocked) {
      return { cls: isVoted ? "btn-voted" : "btn-outline", label: isVoted ? "Đã chọn" : "Đã khóa", disabled: " disabled" };
    }
    if (isVoted) {
      return {
        cls: "btn-voted",
        label: allowUnvote ? "Đã chọn · Hủy" : "Đã chọn",
        disabled: allowUnvote ? "" : " disabled"
      };
    }
    if (hasOtherInSlot && allowSwitch) {
      return { cls: "btn-switch", label: "Đổi sang bài này", disabled: "" };
    }
    if (hasOtherInSlot) {
      return { cls: "btn-outline", label: "Đã đủ lượt", disabled: " disabled" };
    }
    return { cls: "btn-primary", label: "Bình chọn", disabled: "" };
  }

  function renderSpotlightCard(label, entry, statValue, statUnit, emptyMessage) {
    if (!entry) {
      return (
        '<div class="spotlight-card">' +
        '<div class="spotlight-copy">' +
        '<span class="spotlight-label">' + escapeHtml(label) + "</span>" +
        "<h3>Chưa có lựa chọn</h3>" +
        "<p>" + escapeHtml(emptyMessage) + "</p>" +
        "</div></div>"
      );
    }

    return (
      '<div class="spotlight-card">' +
      '<div class="spotlight-info">' +
      '<div class="spotlight-thumb" data-action="detail" data-entry-id="' + escapeHtml(entry.entry_id) + '" style="cursor:pointer;">' +
      renderPhotoMarkup(entry, 0) +
      "</div>" +
      '<div class="spotlight-copy">' +
      '<span class="spotlight-label">' + escapeHtml(label) + "</span>" +
      "<h3>" + escapeHtml(entry.title) + "</h3>" +
      "<p>" + escapeHtml(entry.entry_id) + " · " + escapeHtml(entry.author_team) + " · " + escapeHtml(entry.category) + "</p>" +
      "</div></div>" +
      '<div class="spotlight-stat"><strong>' + escapeHtml(statValue) + "</strong><span>" + escapeHtml(statUnit) + "</span></div>" +
      "</div>"
    );
  }

  // Render thống kê riêng cho tab "Yêu thích" và tab "Bình chọn nhiều nhất"
  function renderTabSummary(state) {
    const box = document.getElementById("v3-tab-summary");
    if (state.activeTab === "FAVORITE") {
      const userFav = state.currentUser && state.currentUser.voted_favorite_id
        ? state.submissions.find((e) => e.entry_id === state.currentUser.voted_favorite_id)
        : null;
      const topFav = state.submissions
        .slice()
        .sort((a, b) => (Number(b.favorite_count) || 0) - (Number(a.favorite_count) || 0))[0];

      box.innerHTML =
        renderSpotlightCard(
          "Tác phẩm bạn yêu thích nhất",
          userFav,
          userFav ? "♥" : "",
          userFav ? "Đã chọn" : "",
          state.currentUser
            ? "Hãy bấm nút ♥ ở tác phẩm bạn thích nhất bên dưới."
            : "Đăng nhập để lưu lại tác phẩm bạn yêu thích nhất."
        ) +
        renderSpotlightCard(
          "Top 1 được yêu thích nhiều nhất (thống kê riêng)",
          topFav,
          topFav ? String(topFav.favorite_count || 0) : "0",
          "lượt yêu thích",
          "Chưa có dữ liệu yêu thích."
        );
      box.classList.remove("hidden");
      return;
    }

    if (state.activeTab === "MOST_VOTED") {
      const scoped = state.rankFilter === "ALL"
        ? state.submissions
        : state.submissions.filter((e) => e.category === state.rankFilter);
      const topVoted = scoped
        .slice()
        .sort((a, b) => (Number(b.vote_count) || 0) - (Number(a.vote_count) || 0))[0];

      const subFilterHtml = ["ALL", "Ảnh đơn", "Bộ ảnh"]
        .map((key) => {
          const label = key === "ALL" ? "Tất cả" : key;
          const active = state.rankFilter === key ? " is-active" : "";
          return '<button type="button" class="cat-pill' + active + '" data-rank-filter="' + escapeHtml(key) + '">' + escapeHtml(label) + "</button>";
        })
        .join("");

      box.innerHTML =
        renderSpotlightCard(
          "Top 1 bình chọn nhiều nhất" + (state.rankFilter === "ALL" ? "" : " · " + state.rankFilter) + " (thống kê riêng)",
          topVoted,
          topVoted ? String(topVoted.vote_count || 0) : "0",
          "lượt bình chọn",
          "Chưa có dữ liệu bình chọn."
        ) +
        '<div class="subfilter-pills" aria-label="Lọc bảng xếp hạng">' + subFilterHtml + "</div>";
      box.classList.remove("hidden");
      return;
    }

    box.classList.add("hidden");
    box.innerHTML = "";
  }

  function renderRankingList(entries, currentUser) {
    const grid = document.getElementById("v3-grid");
    if (!entries.length) {
      grid.innerHTML = '<div class="empty-box"><h3>Chưa có tác phẩm</h3><p>Thử đổi bộ lọc hoặc từ khóa khác.</p></div>';
      return;
    }
    const maxVotes = Math.max(1, Number(entries[0].vote_count) || 0);
    const isLocked = window.APP_CONFIG.VOTING_LOCKED;

    grid.innerHTML =
      '<div class="rank-list">' +
      entries
        .map((entry, idx) => {
          const rank = idx + 1;
          const pct = Math.round(((Number(entry.vote_count) || 0) / maxVotes) * 100);
          const voteMeta = getCategoryButtonMeta(entry, currentUser);
          const isFav = currentUser && currentUser.voted_favorite_id === entry.entry_id;
          const photoCount = getEntryImages(entry).length;

          return (
            '<div class="rank-row' + (rank <= 2 ? " is-rank-" + rank : "") + '">' +
            '<span class="rank-num">' + rank + "</span>" +
            '<div class="rank-thumb" data-action="detail" data-entry-id="' + escapeHtml(entry.entry_id) + '">' +
            renderPhotoMarkup(entry, 0) +
            "</div>" +
            '<div class="rank-info">' +
            '<h3 data-action="detail" data-entry-id="' + escapeHtml(entry.entry_id) + '">' + escapeHtml(entry.title) + "</h3>" +
            "<p>" + escapeHtml(entry.entry_id) + " · " + escapeHtml(entry.author_team) + " · " + escapeHtml(entry.category) +
            (entry.category === "Bộ ảnh" ? " (" + photoCount + " ảnh)" : "") + "</p>" +
            '<div class="rank-bar-track"><div class="rank-bar-fill" style="width:' + pct + '%"></div></div>' +
            "</div>" +
            '<div class="rank-right">' +
            '<div class="rank-score"><strong>' + (Number(entry.vote_count) || 0) + "</strong><small>lượt bình chọn</small></div>" +
            '<button type="button" class="btn btn-fav btn-sm' + (isFav ? " is-active" : "") + '" data-action="favorite" data-entry-id="' + escapeHtml(entry.entry_id) + '"' + (isLocked ? " disabled" : "") + ' title="Yêu thích">' +
            (isFav ? "♥" : "♡") + " " + (Number(entry.favorite_count) || 0) +
            "</button>" +
            '<button type="button" class="btn ' + voteMeta.cls + ' btn-sm" data-action="vote" data-entry-id="' + escapeHtml(entry.entry_id) + '"' + voteMeta.disabled + ">" +
            voteMeta.label +
            "</button>" +
            "</div>" +
            "</div>"
          );
        })
        .join("") +
      "</div>";
  }

  function renderCards(entries, currentUser, activeTab) {
    const grid = document.getElementById("v3-grid");
    if (!entries.length) {
      grid.innerHTML =
        '<div class="empty-box">' +
        "<h3>Không tìm thấy tác phẩm phù hợp</h3>" +
        "<p>Hãy thử chọn hạng mục khác ngay cạnh logo hoặc đổi từ khóa tìm kiếm.</p>" +
        "</div>";
      return;
    }

    const isLocked = window.APP_CONFIG.VOTING_LOCKED;
    grid.innerHTML = entries
      .map((entry) => {
        const isVoted = isEntryCategoryVoted(entry, currentUser);
        const isFav = currentUser && currentUser.voted_favorite_id === entry.entry_id;
        const voteMeta = getCategoryButtonMeta(entry, currentUser);
        const images = getEntryImages(entry);
        const isAlbum = entry.category === window.APP_CONFIG.CATEGORY_ALBUM;

        return (
          '<article class="art-card' + (isVoted || (activeTab === "FAVORITE" && isFav) ? " is-voted" : "") + '">' +
          '<div class="card-media" data-action="detail" data-entry-id="' + escapeHtml(entry.entry_id) + '">' +
          renderPhotoMarkup(entry, 0) +
          '<div class="card-badges">' +
          '<span class="tag tag-code">' + escapeHtml(entry.entry_id) + "</span>" +
          '<span class="tag tag-cat">' + escapeHtml(entry.category) + "</span>" +
          "</div>" +
          (isAlbum ? '<span class="tag tag-photo-count">' + images.length + " ảnh</span>" : "") +
          (isVoted ? '<span class="tag tag-voted">&#10003; Đã chọn</span>' : "") +
          "</div>" +
          '<div class="card-body">' +
          '<h3 class="card-title" data-action="detail" data-entry-id="' + escapeHtml(entry.entry_id) + '">' + escapeHtml(entry.title) + "</h3>" +
          '<p class="card-author">' + escapeHtml(entry.author_team) + "</p>" +
          '<p class="card-desc">' + escapeHtml(entry.description) + "</p>" +
          '<div class="card-footer">' +
          '<div class="card-metrics">' +
          '<span class="vote-count"><strong>' + (Number(entry.vote_count) || 0) + "</strong> lượt</span>" +
          '<span class="fav-count" title="Lượt Yêu thích riêng">♥ ' + (Number(entry.favorite_count) || 0) + "</span>" +
          "</div>" +
          '<div class="card-actions">' +
          '<button type="button" class="btn btn-fav btn-sm' + (isFav ? " is-active" : "") + '" data-action="favorite" data-entry-id="' + escapeHtml(entry.entry_id) + '"' + (isLocked ? " disabled" : "") + ' aria-label="Bình chọn Yêu thích">' +
          (isFav ? "♥" : "♡") +
          "</button>" +
          '<button type="button" class="btn ' + voteMeta.cls + ' btn-sm" data-action="vote" data-entry-id="' + escapeHtml(entry.entry_id) + '"' + voteMeta.disabled + ">" +
          voteMeta.label +
          "</button>" +
          "</div>" +
          "</div>" +
          "</div>" +
          "</article>"
        );
      })
      .join("");
  }

  function renderGalleryHeader(activeTab, count, onlyVoted) {
    const titleMap = {
      ALL: "Tất cả tác phẩm",
      "Ảnh đơn": "Hạng mục: Ảnh đơn",
      "Bộ ảnh": "Hạng mục: Bộ ảnh",
      FAVORITE: "Bảng Yêu thích (thống kê riêng)",
      MOST_VOTED: "Bảng Bình chọn nhiều nhất (thống kê riêng)"
    };
    document.getElementById("v3-section-title").textContent = onlyVoted
      ? "Tác phẩm bạn đã chọn"
      : titleMap[activeTab] || "Tác phẩm";
    document.getElementById("v3-result-count").textContent = count + " tác phẩm";
  }

  function openModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function closeModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.classList.add("hidden");
    if (!document.querySelector(".modal-backdrop:not(.hidden)")) {
      document.body.style.overflow = "";
    }
  }

  // Modal xem chi tiết: có nút < | > chuyển tác phẩm, < | > chuyển ảnh Bộ ảnh, và nút "Xem tất cả ảnh"
  function renderDetailModal(entry, currentUser, photoIndex, expandedAlbum) {
    const images = getEntryImages(entry);
    const safeIdx = Math.max(0, Math.min(photoIndex || 0, images.length - 1));
    const isAlbum = entry.category === window.APP_CONFIG.CATEGORY_ALBUM && images.length > 1;
    const isVoted = isEntryCategoryVoted(entry, currentUser);
    const isFav = currentUser && currentUser.voted_favorite_id === entry.entry_id;
    const voteMeta = getCategoryButtonMeta(entry, currentUser);
    const isLocked = window.APP_CONFIG.VOTING_LOCKED;
    const currentPhoto = images[safeIdx] || {};

    const viewerHtml = expandedAlbum && isAlbum
      ? '<div class="album-grid-expanded">' +
        images
          .map(
            (_, idx) =>
              '<button type="button" class="album-grid-item' + (idx === safeIdx ? " is-current" : "") + '" data-pick-photo="' + idx + '">' +
              renderPhotoMarkup(entry, idx) +
              '<span class="album-grid-index">' + (idx + 1) + "/" + images.length + "</span>" +
              "</button>"
          )
          .join("") +
        "</div>"
      : '<div class="viewer-frame' + (isAlbum ? " is-album" : "") + '" id="v3-carousel-frame">' +
        '<div class="carousel-track" id="v3-carousel-track" style="transform: translateX(-' + (safeIdx * 100) + '%);">' +
        images
          .map((_, idx) => '<div class="carousel-slide">' + renderPhotoMarkup(entry, idx) + "</div>")
          .join("") +
        "</div>" +
        (isAlbum
          ? '<button type="button" class="viewer-arrow viewer-prev" data-photo-nav="prev" aria-label="Ảnh trước">&lt;</button>' +
            '<button type="button" class="viewer-arrow viewer-next" data-photo-nav="next" aria-label="Ảnh sau">&gt;</button>' +
            '<span class="viewer-counter" id="v3-carousel-counter">' + (safeIdx + 1) + " / " + images.length + "</span>" +
            '<div class="viewer-dots" id="v3-carousel-dots" aria-label="Chọn ảnh trong bộ">' +
            images
              .map(
                (_, idx) =>
                  '<button type="button" class="viewer-dot' +
                  (idx === safeIdx ? " is-active" : "") +
                  '" data-carousel-dot="' + idx + '" aria-label="Xem ảnh ' + (idx + 1) + '"></button>'
              )
              .join("") +
            "</div>"
          : "") +
        "</div>";

    const albumBarHtml = isAlbum
      ? '<div class="album-toolbar">' +
        '<span class="album-caption" id="v3-album-caption">' + escapeHtml(currentPhoto.label || "Ảnh " + (safeIdx + 1)) + "</span>" +
        '<button type="button" class="btn btn-outline btn-sm" data-toggle-expand="true">' +
        (expandedAlbum ? "Thu gọn khung xem" : "Xem tất cả ảnh (" + images.length + " ảnh)") +
        "</button>" +
        "</div>"
      : "";

    document.getElementById("v3-detail-body").innerHTML =
      '<div class="detail-topbar">' +
      '<div class="detail-meta">' +
      '<span class="tag tag-code">' + escapeHtml(entry.entry_id) + "</span>" +
      '<span class="tag tag-cat">' + escapeHtml(entry.category) + "</span>" +
      (isVoted ? '<span class="tag tag-top">Đã bình chọn</span>' : "") +
      (isFav ? '<span class="tag" style="background: var(--red-soft); color: var(--red-main);">♥ Yêu thích</span>' : "") +
      "</div>" +
      '<div class="entry-switcher">' +
      '<button type="button" class="btn btn-outline btn-sm" data-entry-nav="prev" aria-label="Tác phẩm trước">&lt; Bài trước</button>' +
      '<button type="button" class="btn btn-outline btn-sm" data-entry-nav="next" aria-label="Tác phẩm sau">Bài sau &gt;</button>' +
      "</div>" +
      "</div>" +
      viewerHtml +
      albumBarHtml +
      '<h2 class="detail-title" id="v3-detail-title">' + escapeHtml(entry.title) + "</h2>" +
      '<p class="detail-author">Tác giả / Đội thi: <strong>' + escapeHtml(entry.author_team) + "</strong></p>" +
      '<p class="detail-desc">' + escapeHtml(entry.description) + "</p>" +
      '<div class="detail-footer">' +
      '<div class="card-metrics">' +
      '<span class="vote-count"><strong>' + (Number(entry.vote_count) || 0) + "</strong> lượt bình chọn</span>" +
      '<span class="fav-count">♥ ' + (Number(entry.favorite_count) || 0) + " yêu thích</span>" +
      "</div>" +
      '<div class="detail-actions">' +
      '<button type="button" class="btn btn-fav' + (isFav ? " is-active" : "") + '" data-action="favorite" data-entry-id="' + escapeHtml(entry.entry_id) + '"' + (isLocked ? " disabled" : "") + ">" +
      (isFav ? "♥ Đã yêu thích" : "♡ Yêu thích") +
      "</button>" +
      '<button type="button" class="btn ' + voteMeta.cls + '" data-action="vote" data-entry-id="' + escapeHtml(entry.entry_id) + '"' + voteMeta.disabled + ">" +
      voteMeta.label +
      "</button>" +
      "</div>" +
      "</div>";

    openModal("v3-detail-modal");
  }

  // Cập nhật vị trí carousel slider mượt mà không render lại toàn bộ modal
  function updateCarouselPosition(entry, photoIndex) {
    const images = getEntryImages(entry);
    const safeIdx = Math.max(0, Math.min(photoIndex || 0, images.length - 1));
    const track = document.getElementById("v3-carousel-track");
    if (track) {
      track.classList.remove("is-dragging");
      track.style.transform = "translateX(-" + (safeIdx * 100) + "%)";
    }
    const counter = document.getElementById("v3-carousel-counter");
    if (counter) {
      counter.textContent = (safeIdx + 1) + " / " + images.length;
    }
    const caption = document.getElementById("v3-album-caption");
    if (caption) {
      const currentPhoto = images[safeIdx] || {};
      caption.textContent = currentPhoto.label || "Ảnh " + (safeIdx + 1);
    }
    const dots = document.querySelectorAll("#v3-carousel-dots .viewer-dot");
    dots.forEach((dot, idx) => {
      dot.classList.toggle("is-active", idx === safeIdx);
    });
  }

  function setLoginError(message) {
    const el = document.getElementById("v3-login-error");
    el.textContent = message || "";
    el.classList.toggle("hidden", !message);
  }

  function showToast(message, type) {
    const container = document.getElementById("v3-toast-container");
    const toast = document.createElement("div");
    toast.className = "toast toast-" + (type || "info");
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3500);
  }

  return {
    renderBranding,
    renderNavTabs,
    renderHeaderUser,
    renderHeroStats,
    renderStepProgress,
    renderRestoreBanner,
    renderSkeleton,
    renderTabSummary,
    renderRankingList,
    renderCards,
    renderGalleryHeader,
    renderDetailModal,
    updateCarouselPosition,
    openModal,
    closeModal,
    setLoginError,
    showToast
  };
})();
