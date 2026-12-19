// Client-side SPA controller for Viana Industries bento layout.
// Swaps cleanly between Home View, Directory View, and Detail View without page reloads.
(function () {
  const dataEl = document.getElementById("catalog-data");
  if (!dataEl) return;

  const catalog = JSON.parse(dataEl.textContent);
  const categories = catalog.categories || {};
  const allItems = catalog.items || [];

  const viewHome = document.getElementById("view-home");
  const viewDirectory = document.getElementById("view-directory");
  const viewDetail = document.getElementById("view-detail");

  const directoryTitle = document.getElementById("directory-title");
  const directorySubtitle = document.getElementById("directory-subtitle");
  const directoryCount = document.getElementById("directory-count");
  const directoryGrid = document.getElementById("directory-grid");
  const directoryBackHome = document.getElementById("directory-back-home");

  const detailBackBtn = document.getElementById("detail-back-btn");
  const detailCategory = document.getElementById("detail-category");
  const detailTitle = document.getElementById("detail-title");
  const detailImage = document.getElementById("detail-image");
  const detailDate = document.getElementById("detail-date");
  const detailLaunchApp = document.getElementById("detail-launch-app");
  const appOverlay = document.getElementById("app-overlay");
  const appFrame = document.getElementById("app-frame");
  const appOverlayTitle = document.getElementById("app-overlay-title");
  const closeAppOverlayButton = document.getElementById("close-app-overlay");
  const detailDescription = document.getElementById("detail-description");

  const menuButtons = Array.from(document.querySelectorAll(".menu-btn[data-nav]"));

  const shopModal = document.getElementById("shop-modal");
  const openShopBtn = document.getElementById("open-shop-modal");
  const closeShopBtn = document.getElementById("close-shop-modal");

  let activeSection = "home";
  let lastView = { type: "home" };

  const formatDate = (iso) => {
    const d = new Date(`${iso}T00:00:00Z`);
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }).format(d);
  };

  const getItemsByCategory = (cat) =>
    allItems
      .filter((item) => item.category === cat)
      .sort((a, b) => b.date.localeCompare(a.date));

  const getItemById = (id) => allItems.find((item) => item.id === id);

  let appOverlayTrigger = null;
  const openApp = (item, trigger) => {
    appOverlayTitle.textContent = item.title;
    appFrame.title = item.title;
    appFrame.src = item.appUrl;
    appOverlay.hidden = false;
    document.body.classList.add("app-overlay-open");
    appOverlayTrigger = trigger;
    closeAppOverlayButton.focus();
  };

  const closeAppOverlay = () => {
    appOverlay.hidden = true;
    appFrame.src = "about:blank";
    document.body.classList.remove("app-overlay-open");
    if (appOverlayTrigger) appOverlayTrigger.focus();
    appOverlayTrigger = null;
  };

  const setActiveMenu = (navId) => {
    activeSection = navId;
    menuButtons.forEach((btn) => {
      const match = btn.dataset.nav === navId;
      btn.classList.toggle("is-active", match);
      if (match) {
        btn.setAttribute("aria-current", "page");
      } else {
        btn.removeAttribute("aria-current");
      }
    });
  };

  const hideAllViews = () => {
    viewHome.hidden = true;
    viewDirectory.hidden = true;
    viewDetail.hidden = true;
  };

  const scrollToTopIfNeeded = () => {
    if (window.scrollY > 120) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const createCardElement = (item) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "item-card";
    btn.dataset.itemId = item.id;

    const thumb = document.createElement("div");
    thumb.className = "item-thumb";

    const img = document.createElement("img");
    img.src = item.image;
    img.alt = item.title;
    img.loading = "lazy";
    thumb.appendChild(img);

    const body = document.createElement("div");
    body.className = "item-body";

    const title = document.createElement("h3");
    title.className = "item-title";
    title.textContent = item.title;

    const time = document.createElement("time");
    time.className = "item-date";
    time.dateTime = item.date;
    time.textContent = formatDate(item.date);

    body.append(title, time);
    btn.append(thumb, body);
    return btn;
  };

  const showHome = (updateHash = true) => {
    hideAllViews();
    viewHome.hidden = false;
    setActiveMenu("home");
    lastView = { type: "home" };
    document.title = "Viana Industries";
    if (updateHash && window.location.hash !== "") {
      history.pushState({ type: "home" }, "", window.location.pathname);
    }
    scrollToTopIfNeeded();
  };

  const showDirectory = (category, updateHash = true) => {
    const meta = categories[category];
    if (!meta) return showHome(updateHash);

    const items = getItemsByCategory(category);
    directoryTitle.textContent = meta.directoryTitle;
    directorySubtitle.textContent = meta.subtitle;
    directoryCount.textContent = `${items.length} ${items.length === 1 ? "item" : "items"}`;

    directoryGrid.textContent = "";
    items.forEach((item) => directoryGrid.appendChild(createCardElement(item)));

    hideAllViews();
    viewDirectory.hidden = false;
    setActiveMenu(category);
    lastView = { type: "directory", category };
    document.title = `${meta.directoryTitle} | Viana Industries`;

    if (updateHash && window.location.hash !== `#${category}`) {
      history.pushState({ type: "directory", category }, "", `#${category}`);
    }
    scrollToTopIfNeeded();
  };

  const showDetail = (itemId, origin = lastView, updateHash = true) => {
    const item = getItemById(itemId);
    if (!item) return showHome(updateHash);

    const catMeta = categories[item.category];
    lastView = origin && origin.type !== "detail" ? origin : { type: "home" };

    detailCategory.textContent = catMeta ? catMeta.label : item.category;
    detailTitle.textContent = item.title;
    detailImage.src = item.image;
    detailImage.alt = item.title;
    detailDate.dateTime = item.date;
    detailDate.textContent = formatDate(item.date);
    detailLaunchApp.href = item.appUrl || "#";
    detailLaunchApp.hidden = !item.appUrl;
    if (item.body) {
      detailDescription.innerHTML = item.body;
    } else {
      detailDescription.textContent = item.description;
    }

    hideAllViews();
    viewDetail.hidden = false;
    setActiveMenu(lastView.type === "directory" ? lastView.category : "home");
    document.title = `${item.title} | Viana Industries`;

    if (updateHash && window.location.hash !== `#item/${item.id}`) {
      history.pushState({ type: "detail", itemId: item.id, origin: lastView }, "", `#item/${item.id}`);
    }
    scrollToTopIfNeeded();
  };

  // Delegated click handler for menu items, "View all", and item cards
  document.addEventListener("click", (e) => {
    const navTrigger = e.target.closest("[data-nav]");
    if (navTrigger) {
      const target = navTrigger.dataset.nav;
      if (target === "home") {
        showHome();
      } else {
        showDirectory(target);
      }
      return;
    }

    const cardTrigger = e.target.closest("[data-item-id]");
    if (cardTrigger) {
      const item = getItemById(cardTrigger.dataset.itemId);
      if (item && item.appUrl) {
        openApp(item, cardTrigger);
        return;
      }
      const origin = viewDirectory.hidden
        ? { type: "home" }
        : { type: "directory", category: activeSection };
      showDetail(cardTrigger.dataset.itemId, origin);
    }
  });

  directoryBackHome.addEventListener("click", () => showHome());

  detailBackBtn.addEventListener("click", () => {
    if (lastView.type === "directory") {
      showDirectory(lastView.category);
    } else {
      showHome();
    }
  });

  // Handle browser back / forward navigation seamlessly
  const applyFromHash = (state) => {
    const hash = window.location.hash.replace(/^#/, "");
    if (!hash) {
      showHome(false);
    } else if (categories[hash]) {
      showDirectory(hash, false);
    } else if (hash.startsWith("item/")) {
      const id = hash.slice(5);
      const origin = state && state.origin ? state.origin : lastView;
      showDetail(id, origin, false);
    } else {
      showHome(false);
    }
  };

  window.addEventListener("popstate", (e) => applyFromHash(e.state));

  // Shop "Coming Soon" modal controls
  const openModal = () => {
    shopModal.hidden = false;
    closeShopBtn.focus();
  };

  const closeModal = () => {
    shopModal.hidden = true;
    openShopBtn.focus();
  };

  openShopBtn.addEventListener("click", openModal);
  closeShopBtn.addEventListener("click", closeModal);
  closeAppOverlayButton.addEventListener("click", closeAppOverlay);
  appOverlay.addEventListener("click", (e) => {
    if (e.target === appOverlay) closeAppOverlay();
  });
  shopModal.addEventListener("click", (e) => {
    if (e.target === shopModal) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !appOverlay.hidden) closeAppOverlay();
    if (e.key === "Escape" && !shopModal.hidden) closeModal();
  });

  // Respect initial hash on deep-link load
  if (window.location.hash) {
    applyFromHash(history.state);
  }
})();
