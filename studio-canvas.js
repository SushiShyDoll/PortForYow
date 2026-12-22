(() => {
  const studio = window.__pfStudio;
  if (!studio) return;

  const { state, renderPortfolio, triggerImageUpload, selectSection, switchDrawerPanel, escapeHtml } = studio;

  /* ==========================================================================
     1. DOM REFERENCES & INTERNAL INTERACTION STATE
     ========================================================================== */

  const pfCanvas = document.getElementById("pfCanvas");
  const sectionsRoot = document.getElementById("sectionsRoot");
  const freeLayer = document.getElementById("freeLayer");
  const elGuideV = document.getElementById("elGuideV");
  const elGuideH = document.getElementById("elGuideH");
  const measureLayer = document.getElementById("measureLayer");
  const marqueeBox = document.getElementById("marqueeBox");
  const elQuickBar = document.getElementById("elQuickBar");
  const quickLockBtn = document.getElementById("quickLockBtn");
  const quickLockShackle = document.getElementById("quickLockShackle");
  const quickDupBtn = document.getElementById("quickDupBtn");
  const quickDelBtn = document.getElementById("quickDelBtn");
  const elRotFloat = document.getElementById("elRotFloat");

  const selectionFloatBar = document.getElementById("selectionFloatBar");
  const selCountLabel = document.getElementById("selCountLabel");
  const multiAlignGroup = document.getElementById("multiAlignGroup");
  const barGroupBtn = document.getElementById("barGroupBtn");
  const barLockBtn = document.getElementById("barLockBtn");
  const barEditBtn = document.getElementById("barEditBtn");
  const barReplaceBtn = document.getElementById("barReplaceBtn");
  const barAnimateBtn = document.getElementById("barAnimateBtn");
  const barAnimateLabel = document.getElementById("barAnimateLabel");
  const barBorderBtn = document.getElementById("barBorderBtn");
  const barRadiusBtn = document.getElementById("barRadiusBtn");
  const barFlipBtn = document.getElementById("barFlipBtn");
  const barOpacityBtn = document.getElementById("barOpacityBtn");
  const barPositionBtn = document.getElementById("barPositionBtn");
  const barColorBgSwatch = document.getElementById("barColorBgSwatch");
  const barColorTextSwatch = document.getElementById("barColorTextSwatch");
  const barColorBorderSwatch = document.getElementById("barColorBorderSwatch");
  const sfbPopover = document.getElementById("sfbPopover");
  const sfbColorPopTitle = document.getElementById("sfbColorPopTitle");
  const sfbColorInput = document.getElementById("sfbColorInput");
  const sfbColorHex = document.getElementById("sfbColorHex");
  const sfbColorClearBtn = document.getElementById("sfbColorClearBtn");
  const sfbBorderWidth = document.getElementById("sfbBorderWidth");
  const sfbBorderWidthVal = document.getElementById("sfbBorderWidthVal");
  const sfbBorderClearBtn = document.getElementById("sfbBorderClearBtn");
  const sfbRadiusSlider = document.getElementById("sfbRadiusSlider");
  const sfbRadiusVal = document.getElementById("sfbRadiusVal");
  const sfbRadiusResetBtn = document.getElementById("sfbRadiusResetBtn");
  const sfbFlipHBtn = document.getElementById("sfbFlipHBtn");
  const sfbFlipVBtn = document.getElementById("sfbFlipVBtn");
  const sfbOpacitySlider = document.getElementById("sfbOpacitySlider");
  const sfbOpacityVal = document.getElementById("sfbOpacityVal");

  // Left Tab (Animation Options) & Right Tab (Current Animation) DOM Refs
  const animTargetBanner = document.getElementById("animTargetBanner");
  const animTargetLabel = document.getElementById("animTargetLabel");
  const animPresetsGrid = document.getElementById("animPresetsGrid");
  const curAnimEmpty = document.getElementById("curAnimEmpty");
  const curAnimActive = document.getElementById("curAnimActive");
  const curAnimIcon = document.getElementById("curAnimIcon");
  const curAnimName = document.getElementById("curAnimName");
  const curAnimCategory = document.getElementById("curAnimCategory");
  const curAnimReplayBtn = document.getElementById("curAnimReplayBtn");
  const curAnimChangeBtn = document.getElementById("curAnimChangeBtn");
  const curAnimRemoveBtn = document.getElementById("curAnimRemoveBtn");
  const curAnimDuration = document.getElementById("curAnimDuration");
  const curAnimDurVal = document.getElementById("curAnimDurVal");
  const curAnimDelay = document.getElementById("curAnimDelay");
  const curAnimDelayVal = document.getElementById("curAnimDelayVal");
  const curAnimEasing = document.getElementById("curAnimEasing");
  const pageAnimSummaryGroup = document.getElementById("pageAnimSummaryGroup");
  const pageAnimCount = document.getElementById("pageAnimCount");

  let activeSfbPopover = null;
  let activePopColorProp = "bg";
  let activeAnimCategory = "all";
  let isPreviewingAnim = false;

  const ANIMATION_PRESETS = [
    { id: "none", name: "None", category: "none", icon: "∅", trigger: "load", duration: 0.7, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    { id: "fade-in", name: "Fade In", category: "entrance", icon: "◐", trigger: "load", duration: 0.7, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    { id: "rise", name: "Rise", category: "entrance", icon: "↑", trigger: "load", duration: 0.7, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    { id: "pan", name: "Pan Left", category: "entrance", icon: "→", trigger: "load", duration: 0.7, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    { id: "slide-right", name: "Pan Right", category: "entrance", icon: "←", trigger: "load", duration: 0.7, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    { id: "pop", name: "Pop", category: "entrance", icon: "✦", trigger: "load", duration: 0.6, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)" },
    { id: "zoom-in", name: "Zoom In", category: "entrance", icon: "⊕", trigger: "load", duration: 0.65, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    { id: "blur-reveal", name: "Blur Reveal", category: "entrance", icon: "◌", trigger: "load", duration: 0.85, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    { id: "flip-in", name: "Flip In", category: "entrance", icon: "◫", trigger: "load", duration: 0.75, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    { id: "tumble", name: "Tumble", category: "entrance", icon: "↷", trigger: "load", duration: 0.75, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    { id: "drop-in", name: "Drop In", category: "entrance", icon: "↓", trigger: "load", duration: 0.65, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    { id: "breathe", name: "Breathe", category: "motion", icon: "◎", trigger: "loop", duration: 2.4, easing: "ease-in-out" },
    { id: "float", name: "Float", category: "motion", icon: "☁", trigger: "loop", duration: 2.6, easing: "ease-in-out" },
    { id: "pulse", name: "Pulse", category: "motion", icon: "◉", trigger: "loop", duration: 1.8, easing: "ease-in-out" },
    { id: "wiggle", name: "Wiggle", category: "motion", icon: "〰", trigger: "loop", duration: 1.4, easing: "ease-in-out" },
    { id: "glow", name: "Glow", category: "motion", icon: "✧", trigger: "loop", duration: 2.2, easing: "ease-in-out" },
    { id: "spin-slow", name: "Spin Slow", category: "motion", icon: "⟳", trigger: "loop", duration: 3.0, easing: "linear" },
  ];

  function getAnimPreset(id) {
    return ANIMATION_PRESETS.find((p) => p.id === id) || null;
  }

  const elementInspector = document.getElementById("elementInspector");
  const sectionInspector = document.getElementById("sectionInspector");
  const pageInspector = document.getElementById("pageInspector");
  const elInspBadge = document.getElementById("elInspBadge");
  const elDeviceContext = document.getElementById("elDeviceContext");

  const elOffsetX = document.getElementById("elOffsetX");
  const elOffsetY = document.getElementById("elOffsetY");
  const elRotate = document.getElementById("elRotate");
  const elScale = document.getElementById("elScale");
  const elTextColor = document.getElementById("elTextColor");
  const elBgColor = document.getElementById("elBgColor");
  const elBorderColor = document.getElementById("elBorderColor");
  let activeSwatchTarget = "bg";
  const elOpacity = document.getElementById("elOpacity");
  const elOpacityVal = document.getElementById("elOpacityVal");
  const elFontSize = document.getElementById("elFontSize");
  const elFontSizeVal = document.getElementById("elFontSizeVal");
  const elFontFamily = document.getElementById("elFontFamily");
  const elFontWeight = document.getElementById("elFontWeight");
  const elItalicBtn = document.getElementById("elItalicBtn");
  const elUpperBtn = document.getElementById("elUpperBtn");
  const elTracking = document.getElementById("elTracking");
  const elTrackingVal = document.getElementById("elTrackingVal");

  const undoBtn = document.getElementById("undoBtn");
  const redoBtn = document.getElementById("redoBtn");
  const touchSelectToggleBtn = document.getElementById("touchSelectToggleBtn");
  const mobMultiBtn = document.getElementById("mobMultiBtn");
  const mobRangeBtn = document.getElementById("mobRangeBtn");
  const mobInspectorBtn = document.getElementById("mobInspectorBtn");
  const mobUndoBtn = document.getElementById("mobUndoBtn");
  const leftPanel = document.getElementById("leftPanel");
  const rightPanel = document.getElementById("rightPanel");

  let freeIdCounter = 1;
  let selectedEls = [];
  let anchorElId = null;
  let clipboardEls = [];
  let touchMultiMode = false;
  let touchRangeMode = false;
  let inlineEditingEl = null;
  let suppressNextClick = false;
  let isCurrentlyDragging = false;
  let nudgeMeasureTimer = null;

  // Undo / Redo Snapshot History
  const historyStack = [];
  let historyIndex = -1;
  const MAX_HISTORY = 40;

  function takeSnapshot() {
    return JSON.stringify({
      sections: state.sections,
      freeElements: state.freeElements,
      elementOverrides: state.elementOverrides,
      groups: state.groups,
      sidebarData: state.sidebarData,
      theme: state.theme,
    });
  }

  function recordHistory() {
    const snap = takeSnapshot();
    if (historyIndex >= 0 && historyStack[historyIndex] === snap) return;
    historyStack.splice(historyIndex + 1);
    historyStack.push(snap);
    if (historyStack.length > MAX_HISTORY) historyStack.shift();
    historyIndex = historyStack.length - 1;
    updateHistoryButtons();
  }

  function restoreHistory(targetIndex) {
    if (targetIndex < 0 || targetIndex >= historyStack.length) return;
    historyIndex = targetIndex;
    const data = JSON.parse(historyStack[historyIndex]);
    state.sections = data.sections;
    state.freeElements = data.freeElements || [];
    state.elementOverrides = data.elementOverrides || { desktop: {}, mobile: {} };
    state.groups = data.groups || [];
    state.sidebarData = data.sidebarData || state.sidebarData;
    state.theme = data.theme || state.theme;
    if (state.selectedId && !state.sections.some((s) => s.id === state.selectedId)) {
      state.selectedId = null;
    }
    clearSelection();
    renderPortfolio();
    updateHistoryButtons();
  }

  function updateHistoryButtons() {
    undoBtn.disabled = historyIndex <= 0;
    redoBtn.disabled = historyIndex >= historyStack.length - 1;
  }

  undoBtn.addEventListener("click", () => restoreHistory(historyIndex - 1));
  redoBtn.addEventListener("click", () => restoreHistory(historyIndex + 1));
  mobUndoBtn?.addEventListener("click", () => restoreHistory(historyIndex - 1));

  /* ==========================================================================
     2. PER-DEVICE ELEMENT OVERRIDES (INDEPENDENT DESKTOP & MOBILE LAYOUTS)
     ========================================================================== */

  function activeDeviceKey() {
    return state.device === "mobile" ? "mobile" : "desktop";
  }

  function getOverride(elId) {
    const dev = activeDeviceKey();
    if (!state.elementOverrides[dev]) state.elementOverrides[dev] = {};
    return state.elementOverrides[dev][elId] || null;
  }

  function ensureOverride(elId) {
    const dev = activeDeviceKey();
    if (!state.elementOverrides[dev]) state.elementOverrides[dev] = {};
    if (!state.elementOverrides[dev][elId]) {
      state.elementOverrides[dev][elId] = { x: 0, y: 0, rot: 0, scale: 1 };
    }
    return state.elementOverrides[dev][elId];
  }

  function applyOverrideToDom(el, elId) {
    const ov = getOverride(elId);
    el.classList.remove(
      "is-el-locked",
      "is-el-hidden",
      "has-custom-font",
      "has-custom-weight",
      "has-custom-text",
      "has-custom-bg",
      "has-custom-border",
      "has-custom-border-width",
      "has-custom-radius"
    );
    el.querySelector(".el-lock-badge")?.remove();

    if (!ov) {
      el.style.transform = "";
      el.style.zIndex = "";
      el.style.opacity = "";
      el.style.fontSize = "";
      el.style.textAlign = "";
      el.style.fontStyle = "";
      el.style.textTransform = "";
      el.style.letterSpacing = "";
      el.style.removeProperty("--el-x");
      el.style.removeProperty("--el-y");
      el.style.removeProperty("--el-rot");
      el.style.removeProperty("--el-sx");
      el.style.removeProperty("--el-sy");
      el.style.removeProperty("--el-op");
      el.style.removeProperty("--el-custom-font");
      el.style.removeProperty("--el-custom-weight");
      el.style.removeProperty("--el-custom-text");
      el.style.removeProperty("--el-custom-bg");
      el.style.removeProperty("--el-custom-border");
      el.style.removeProperty("--el-custom-border-width");
      el.style.removeProperty("--el-custom-border-style");
      el.style.removeProperty("--el-custom-radius");
      el.style.removeProperty("--el-anim-dur");
      el.style.removeProperty("--el-anim-delay");
      el.style.removeProperty("--el-anim-ease");
      el.removeAttribute("data-el-anim");
      el.removeAttribute("data-anim-trigger");
      return;
    }

    const x = ov.x || 0;
    const y = ov.y || 0;
    const rot = ov.rot || 0;
    const scale = ov.scale != null ? ov.scale : 1;
    const sx = scale * (ov.flipX ? -1 : 1);
    const sy = scale * (ov.flipY ? -1 : 1);
    const op = ov.opacity != null ? ov.opacity / 100 : 1;

    el.style.setProperty("--el-x", `${x}px`);
    el.style.setProperty("--el-y", `${y}px`);
    el.style.setProperty("--el-rot", `${rot}deg`);
    el.style.setProperty("--el-sx", String(sx));
    el.style.setProperty("--el-sy", String(sy));
    el.style.setProperty("--el-op", String(op));

    if (x || y || rot || sx !== 1 || sy !== 1) {
      el.style.transform = `translate(${x}px, ${y}px) rotate(${rot}deg) scale(${sx}, ${sy})`;
    } else {
      el.style.transform = "";
    }

    el.style.zIndex = ov.z != null ? String(ov.z) : "";
    el.style.opacity = ov.opacity != null ? String(op) : "";
    el.style.fontSize = ov.fontSize ? `${ov.fontSize}px` : "";
    el.style.textAlign = ov.align || "";
    el.style.fontStyle = ov.italic ? "italic" : "";
    el.style.textTransform = ov.uppercase ? "uppercase" : "";
    el.style.letterSpacing = ov.letterSpacing != null ? `${ov.letterSpacing / 100}em` : "";

    if (ov.color) {
      el.style.setProperty("--el-custom-text", ov.color);
      el.classList.add("has-custom-text");
    } else {
      el.style.removeProperty("--el-custom-text");
    }

    if (ov.bg) {
      el.style.setProperty("--el-custom-bg", ov.bg);
      el.classList.add("has-custom-bg");
    } else {
      el.style.removeProperty("--el-custom-bg");
    }

    if (ov.border) {
      el.style.setProperty("--el-custom-border", ov.border);
      el.classList.add("has-custom-border");
    } else {
      el.style.removeProperty("--el-custom-border");
    }

    if (ov.borderWidth != null && ov.borderWidth > 0) {
      el.style.setProperty("--el-custom-border-width", `${ov.borderWidth}px`);
      el.style.setProperty("--el-custom-border-style", ov.borderStyle || "solid");
      el.classList.add("has-custom-border-width");
    } else {
      el.style.removeProperty("--el-custom-border-width");
      el.style.removeProperty("--el-custom-border-style");
    }

    if (ov.radius != null) {
      el.style.setProperty("--el-custom-radius", `${ov.radius}px`);
      el.classList.add("has-custom-radius");
    } else {
      el.style.removeProperty("--el-custom-radius");
    }

    if (ov.fontFamily) {
      el.style.setProperty("--el-custom-font", ov.fontFamily);
      el.classList.add("has-custom-font");
    } else {
      el.style.removeProperty("--el-custom-font");
    }

    if (ov.fontWeight) {
      el.style.setProperty("--el-custom-weight", ov.fontWeight);
      el.classList.add("has-custom-weight");
    } else {
      el.style.removeProperty("--el-custom-weight");
    }

    // Apply Component Animation
    if (ov.anim && ov.anim.name && ov.anim.name !== "none") {
      el.setAttribute("data-el-anim", ov.anim.name);
      el.setAttribute("data-anim-trigger", ov.anim.trigger || "load");
      el.style.setProperty("--el-anim-dur", `${ov.anim.duration != null ? ov.anim.duration : 0.7}s`);
      el.style.setProperty("--el-anim-delay", `${ov.anim.delay != null ? ov.anim.delay : 0}s`);
      el.style.setProperty("--el-anim-ease", ov.anim.easing || "cubic-bezier(0.22, 1, 0.36, 1)");
    } else {
      el.removeAttribute("data-el-anim");
      el.removeAttribute("data-anim-trigger");
      el.style.removeProperty("--el-anim-dur");
      el.style.removeProperty("--el-anim-delay");
      el.style.removeProperty("--el-anim-ease");
    }

    if (ov.locked) {
      el.classList.add("is-el-locked");
      if (state.editMode === "edit") {
        const b = document.createElement("span");
        b.className = "el-lock-badge";
        b.textContent = "🔒";
        el.appendChild(b);
      }
    }
    if (ov.hidden) {
      el.classList.add("is-el-hidden");
    }
  }

  /* ==========================================================================
     3. FREEFORM DRAGGABLE ELEMENTS (TEXT, BUTTON, CARD, BADGE, IMAGE, DIVIDER)
     ========================================================================== */

  function addFreeElement(kind, customProps = {}) {
    const isMob = state.device === "mobile";
    const id = `free_${freeIdCounter++}`;
    const count = state.freeElements.length;
    const basePos = {
      desktop: { x: 64 + (count % 4) * 32, y: 110 + (count % 5) * 36 },
      mobile: { x: 24 + (count % 3) * 16, y: 90 + (count % 5) * 36 },
    };

    const defaults = {
      text: { text: "Double-click to edit heading" },
      button: { text: "Explore Work →" },
      card: { title: "Custom Studio Card", body: "Drag me anywhere, resize, or double-click to edit." },
      badge: { text: "✦ Available for new projects" },
      image: { image: "", caption: "Click to upload image" },
      divider: { text: "SECTION NOTE" },
      cloned: { html: customProps.html || "" },
    };

    const item = {
      id,
      kind,
      pos: customProps.pos || basePos,
      data: { ...(defaults[kind] || {}), ...(customProps.data || {}) },
    };

    state.freeElements.push(item);
    studio.setEditMode("edit");
    renderPortfolio();
    selectSingleEl(id);
    recordHistory();
    return item;
  }

  function renderFreeElements() {
    freeLayer.innerHTML = "";
    const dev = activeDeviceKey();

    state.freeElements.forEach((item) => {
      const el = document.createElement("div");
      el.className = `free-el free-el-${item.kind}`;
      el.dataset.elId = item.id;
      el.dataset.elLabel = `Free ${item.kind}`;
      el.dataset.freeId = item.id;

      const pos = item.pos?.[dev] || item.pos?.desktop || { x: 60, y: 100 };
      el.style.left = `${pos.x}px`;
      el.style.top = `${pos.y}px`;

      const d = item.data;
      if (item.kind === "text") {
        el.innerHTML = `<span data-free-bind="text">${escapeHtml(d.text)}</span>`;
      } else if (item.kind === "button") {
        el.innerHTML = `<span data-free-bind="text">${escapeHtml(d.text)}</span>`;
      } else if (item.kind === "card") {
        el.innerHTML = `<h4 data-free-bind="title">${escapeHtml(d.title)}</h4><p data-free-bind="body">${escapeHtml(d.body)}</p>`;
      } else if (item.kind === "badge") {
        el.innerHTML = `<i class="pf-avail-dot"></i><span data-free-bind="text">${escapeHtml(d.text)}</span>`;
      } else if (item.kind === "image") {
        el.innerHTML = `${
          d.image ? `<img src="${d.image}" alt="Uploaded media" />` : `<span data-free-bind="caption">${escapeHtml(d.caption)}</span>`
        }<button type="button" class="pf-upload-overlay" data-free-upload="${item.id}">📷 Upload</button>`;
      } else if (item.kind === "divider") {
        el.innerHTML = `<span data-free-bind="text">${escapeHtml(d.text)}</span>`;
      } else if (item.kind === "cloned") {
        el.innerHTML = d.html || "";
      }

      // Bind upload button on free image
      const upBtn = el.querySelector("[data-free-upload]");
      if (upBtn) {
        upBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          triggerImageUpload((url) => {
            item.data.image = url;
            renderPortfolio();
            recordHistory();
          });
        });
      }

      // Sync free element inline text edits
      el.querySelectorAll("[data-free-bind]").forEach((node) => {
        node.dataset.ceReady = "true";
        node.addEventListener("input", () => {
          item.data[node.dataset.freeBind] = node.textContent.trim();
        });
      });

      freeLayer.appendChild(el);
    });
  }

  document.querySelectorAll("[data-add-free], [data-quick-free]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const kind = btn.dataset.addFree || btn.dataset.quickFree;
      addFreeElement(kind);
      closeMobileDrawers();
    });
  });

  /* ==========================================================================
     4. TAG ALL PORTFOLIO ELEMENTS (TEXTS, CARDS, BUTTONS, PHOTOS, BADGES)
     ========================================================================== */

  const ELEMENT_TARGETS = [
    { sel: ".pf-monogram", label: "Nav Logo" },
    { sel: ".pf-pill-brand", label: "Pill Brand" },
    { sel: ".pf-pill-contact", label: "Pill CTA" },
    { sel: ".pf-nav-links a", label: "Nav Button" },
    { sel: ".pf-aside-nav a", label: "Sidebar Nav" },
    { sel: ".pf-theme-toggle", label: "Theme Button" },
    { sel: ".pf-cta-pill", label: "CTA Button" },
    { sel: ".deck-status-pill", label: "Status Pill" },
    { sel: ".deck-headline", label: "Display Headline" },
    { sel: ".deck-intro", label: "Intro Copy" },
    { sel: ".deck-cta-btn", label: "Message CTA" },
    { sel: ".deck-card", label: "Deck Card" },
    { sel: ".deck-trust-bar", label: "Trust Bar" },
    { sel: ".srv-row", label: "Service Row" },
    { sel: ".srv-tool-tile", label: "Tool Tile" },
    { sel: ".faq-item", label: "FAQ Card" },
    { sel: ".faq-cta-card", label: "Inquiry Card" },
    { sel: ".sf-headline", label: "Footer Statement" },
    { sel: ".sf-wordmark", label: "Footer Wordmark" },
    { sel: ".os-window", label: "OS Window" },
    { sel: ".bs-masthead", label: "Masthead" },
    { sel: ".bs-col", label: "Editorial Column" },
    { sel: ".pf-learn-btn", label: "Learn More Btn" },
    { sel: ".pf-cert-tab", label: "Filter Button" },
    { sel: ".pf-send-btn", label: "Submit Button" },
    { sel: ".pf-copy-btn", label: "Copy Button" },
    { sel: ".pf-social-circle", label: "Social Button" },
    { sel: ".pf-hero-eyebrow", label: "Eyebrow Text" },
    { sel: ".pf-hero-name", label: "Hero Name" },
    { sel: ".pf-hero-role", label: "Role Subtitle" },
    { sel: ".pf-portrait-box", label: "Portrait Photo" },
    { sel: ".pf-typewriter-pill", label: "Typewriter Pill" },
    { sel: ".pf-hero-quote", label: "Hero Quote" },
    { sel: ".pf-socials-row", label: "Social Bar" },
    { sel: ".dual-title", label: "Split Title" },
    { sel: ".dual-desc", label: "Split Copy" },
    { sel: ".dual-center-avatar", label: "Center Avatar" },
    { sel: ".bento-tile", label: "Bento Card" },
    { sel: ".pf-sec-title", label: "Section Title" },
    { sel: ".pf-about-photo", label: "About Photo" },
    { sel: ".pf-serif-quote", label: "Pull Quote" },
    { sel: ".pf-bio-para", label: "Bio Text" },
    { sel: ".pf-story-row", label: "Story Card" },
    { sel: ".pf-timeline-item", label: "Timeline Card" },
    { sel: ".pf-masonry-card", label: "Masonry Shot" },
    { sel: ".pf-index-row", label: "Archive Row" },
    { sel: ".pf-project-card", label: "Project Card" },
    { sel: ".pf-skill-row", label: "Skill Item" },
    { sel: ".pf-tech-card", label: "Tech Card" },
    { sel: ".pf-cert-card", label: "Cert Card" },
    { sel: ".pf-contact-intro", label: "Contact Text" },
    { sel: ".pf-contact-row", label: "Contact Row" },
    { sel: ".pf-form-card", label: "Form Card" },
    { sel: ".pf-aside-name", label: "Sidebar Name" },
    { sel: ".pf-aside-role", label: "Sidebar Role" },
    { sel: ".pf-aside-bio", label: "Sidebar Bio" },
    { sel: ".pf-aside-status", label: "Status Badge" },
  ];

  function tagAndHydrateElements() {
    renderFreeElements();

    // Tag elements inside each section deterministically
    const containers = Array.from(sectionsRoot.querySelectorAll(".pf-section-wrap, .pf-sticky-aside"));
    containers.forEach((container, cIdx) => {
      const prefix = container.dataset.secId || `aside_${cIdx}`;
      ELEMENT_TARGETS.forEach(({ sel, label }) => {
        container.querySelectorAll(sel).forEach((el, idx) => {
          if (el.dataset.elId) return;
          const cleanKey = sel.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "");
          el.dataset.elId = `${prefix}__${cleanKey}_${idx}`;
          el.dataset.elLabel = label;
          if (sel === ".pf-nav-links a" || sel === ".pf-aside-nav a") {
            el.dataset.ceReady = "true";
            el.setAttribute("draggable", "false");
          }
          if (el.tagName === "A" || el.tagName === "IMG") {
            el.setAttribute("draggable", "false");
          }
        });
      });
    });

    // Convert contenteditable fields to double-click activation in Edit mode so drag is 100% smooth
    if (state.editMode === "edit") {
      pfCanvas.querySelectorAll("[contenteditable='true']").forEach((node) => {
        node.dataset.ceReady = "true";
        node.setAttribute("contenteditable", "false");
      });
    }

    // Apply per-device transforms & styles to every manipulable element
    getAllManipulableEls().forEach((el) => {
      applyOverrideToDom(el, el.dataset.elId);
    });

    refreshSelectionVisuals();
  }

  function getAllManipulableEls() {
    return Array.from(pfCanvas.querySelectorAll("[data-el-id]")).filter(
      (el) => !el.classList.contains("is-el-hidden")
    );
  }

  function getElById(id) {
    return pfCanvas.querySelector(`[data-el-id="${CSS.escape(id)}"]`);
  }

  /* ==========================================================================
     5. MULTI-SELECTION ENGINE (SINGLE, CTRL+CLICK, SHIFT+CLICK, GROUPS, MARQUEE)
     ========================================================================== */

  function expandWithGroups(id) {
    const group = state.groups.find((g) => g.includes(id));
    return group ? [...group] : [id];
  }

  function selectSingleEl(id) {
    selectedEls = expandWithGroups(id);
    anchorElId = id;
    refreshSelectionVisuals();
  }

  function toggleElSelection(id) {
    const bundle = expandWithGroups(id);
    const allIn = bundle.every((item) => selectedEls.includes(item));
    if (allIn) {
      selectedEls = selectedEls.filter((item) => !bundle.includes(item));
    } else {
      bundle.forEach((item) => {
        if (!selectedEls.includes(item)) selectedEls.push(item);
      });
    }
    anchorElId = id;
    refreshSelectionVisuals();
  }

  function rangeSelectTo(id) {
    const allIds = getAllManipulableEls().map((el) => el.dataset.elId);
    if (!anchorElId || !allIds.includes(anchorElId)) {
      toggleElSelection(id);
      return;
    }
    const startIdx = allIds.indexOf(anchorElId);
    const endIdx = allIds.indexOf(id);
    if (startIdx === -1 || endIdx === -1) {
      toggleElSelection(id);
      return;
    }
    const [lo, hi] = startIdx < endIdx ? [startIdx, endIdx] : [endIdx, startIdx];
    const rangeIds = allIds.slice(lo, hi + 1);
    rangeIds.forEach((rid) => {
      expandWithGroups(rid).forEach((gid) => {
        if (!selectedEls.includes(gid)) selectedEls.push(gid);
      });
    });
    refreshSelectionVisuals();
  }

  function clearSelection() {
    exitInlineEditing();
    closeSfbPopover();
    selectedEls = [];
    anchorElId = null;
    refreshSelectionVisuals();
  }

  function rgbToHex(rgb) {
    if (!rgb || rgb === "transparent" || rgb === "rgba(0, 0, 0, 0)") return null;
    if (rgb.startsWith("#")) return rgb;
    const m = rgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (!m) return null;
    return (
      "#" +
      [m[1], m[2], m[3]]
        .map((n) => Number(n).toString(16).padStart(2, "0"))
        .join("")
    );
  }

  function findReplaceUploadTarget(el) {
    if (!el) return null;
    return el.querySelector("[data-upload], [data-free-upload]");
  }

  function closeSfbPopover() {
    activeSfbPopover = null;
    if (sfbPopover) sfbPopover.hidden = true;
    document.querySelectorAll("[data-pop-trigger]").forEach((b) => b.classList.remove("is-open"));
  }

  function openSfbPopover(triggerKey) {
    if (!sfbPopover || !selectedEls.length) return;
    if (activeSfbPopover === triggerKey && !sfbPopover.hidden) {
      closeSfbPopover();
      return;
    }

    activeSfbPopover = triggerKey;
    sfbPopover.hidden = false;
    document.querySelectorAll("[data-pop-trigger]").forEach((b) => {
      b.classList.toggle("is-open", b.dataset.popTrigger === triggerKey);
    });

    const isColor = triggerKey.startsWith("color-");
    const panelName = isColor ? "color" : triggerKey;
    sfbPopover.querySelectorAll("[data-pop-panel]").forEach((p) => {
      p.hidden = p.dataset.popPanel !== panelName;
    });

    const ov = getOverride(selectedEls[0]) || {};
    const primaryEl = getElById(selectedEls[0]);

    if (isColor) {
      const propMap = { "color-bg": "bg", "color-text": "color", "color-border": "border" };
      const titleMap = { "color-bg": "Fill Color", "color-text": "Text Color", "color-border": "Border Color" };
      activePopColorProp = propMap[triggerKey] || "bg";
      sfbColorPopTitle.textContent = titleMap[triggerKey] || "Color";

      const cs = primaryEl ? window.getComputedStyle(primaryEl) : null;
      const computedHex =
        activePopColorProp === "bg"
          ? rgbToHex(cs?.backgroundColor)
          : activePopColorProp === "color"
          ? rgbToHex(cs?.color)
          : rgbToHex(cs?.borderColor);
      const currentVal = (ov[activePopColorProp]?.startsWith("#") ? ov[activePopColorProp] : null) || computedHex || "#4E7276";
      sfbColorInput.value = currentVal;
      sfbColorHex.textContent = currentVal.toUpperCase();
    } else if (triggerKey === "border") {
      const bw = ov.borderWidth != null ? ov.borderWidth : 0;
      const bs = ov.borderStyle || "solid";
      sfbBorderWidth.value = bw;
      sfbBorderWidthVal.textContent = `${bw}px`;
      document.querySelectorAll("#sfbBorderStyleRow .seg-btn").forEach((b) => {
        b.classList.toggle("active", b.dataset.bstyle === bs);
      });
    } else if (triggerKey === "radius") {
      const rad = ov.radius != null ? ov.radius : 12;
      sfbRadiusSlider.value = Math.min(64, rad);
      sfbRadiusVal.textContent = ov.radius != null ? `${ov.radius}px` : "Auto";
    } else if (triggerKey === "flip") {
      sfbFlipHBtn?.classList.toggle("active", Boolean(ov.flipX));
      sfbFlipVBtn?.classList.toggle("active", Boolean(ov.flipY));
    } else if (triggerKey === "opacity") {
      const opVal = ov.opacity != null ? ov.opacity : 100;
      sfbOpacitySlider.value = opVal;
      sfbOpacityVal.textContent = `${opVal}%`;
    }
  }

  function syncFloatBarState() {
    if (selectedEls.length === 0) return;
    const primaryId = selectedEls[0];
    const primaryEl = getElById(primaryId);
    const ov = getOverride(primaryId) || {};
    const cs = primaryEl ? window.getComputedStyle(primaryEl) : null;

    // Multi-select count pill
    const inGroup = selectedEls.some((id) => state.groups.some((g) => g.includes(id)));
    if (selectedEls.length > 1) {
      selCountLabel.hidden = false;
      selCountLabel.textContent = `${selectedEls.length} selected${inGroup ? " • Grouped" : ""}`;
    } else {
      selCountLabel.hidden = true;
    }

    // Contextual Replace button for image/media elements
    const hasUploadTarget = selectedEls.length === 1 && Boolean(findReplaceUploadTarget(primaryEl));
    if (barReplaceBtn) barReplaceBtn.hidden = !hasUploadTarget;

    // Color dot swatches reflect live colors
    const bgColor = ov.bg || rgbToHex(cs?.backgroundColor) || "#3B6E72";
    const textColor = ov.color || rgbToHex(cs?.color) || "#9A5226";
    const borderColor = ov.border || rgbToHex(cs?.borderColor) || "#DE5F1A";
    if (barColorBgSwatch) barColorBgSwatch.style.background = bgColor === "transparent" ? "repeating-conic-gradient(#d1d5db 0% 25%, #fff 0% 50%) 50%/8px 8px" : bgColor;
    if (barColorTextSwatch) barColorTextSwatch.style.background = textColor;
    if (barColorBorderSwatch) barColorBorderSwatch.style.background = borderColor === "transparent" ? "#DE5F1A" : borderColor;

    // Active indicators on buttons
    barBorderBtn?.classList.toggle("is-active", Boolean(ov.borderWidth && ov.borderWidth > 0));
    barRadiusBtn?.classList.toggle("is-active", ov.radius != null);
    barFlipBtn?.classList.toggle("is-active", Boolean(ov.flipX || ov.flipY));
    barOpacityBtn?.classList.toggle("is-active", ov.opacity != null && ov.opacity < 100);

    // Animate button reflects current animation
    const activeAnim = ov.anim && ov.anim.name && ov.anim.name !== "none" ? getAnimPreset(ov.anim.name) : null;
    if (barAnimateBtn && barAnimateLabel) {
      barAnimateBtn.classList.toggle("has-anim", Boolean(activeAnim));
      barAnimateLabel.textContent = activeAnim ? activeAnim.name : "Animate";
    }

    // Position popover multi-select & lock state
    multiAlignGroup.hidden = selectedEls.length < 2;
    barGroupBtn.textContent = isSelectionGrouped() ? "⊟ Ungroup Selection" : "⊞ Group Selection";
    const anyLocked = selectedEls.some((id) => getOverride(id)?.locked);
    barLockBtn.textContent = anyLocked ? "🔒 Unlock" : "🔓 Lock";
  }

  function positionSelectionOverlays() {
    if (!elQuickBar || !elRotFloat) return;
    if (state.editMode !== "edit" || selectedEls.length !== 1) {
      elQuickBar.hidden = true;
      elRotFloat.hidden = true;
      return;
    }
    const primaryEl = getElById(selectedEls[0]);
    if (!primaryEl) {
      elQuickBar.hidden = true;
      elRotFloat.hidden = true;
      return;
    }

    const canvasRect = pfCanvas.getBoundingClientRect();
    const r = primaryEl.getBoundingClientRect();
    const isLocked = primaryEl.classList.contains("is-el-locked");

    // Quick-action bar anchored cleanly above top-right corner (or below if element is near top edge)
    const spaceAbove = r.top - canvasRect.top;
    const placeBelow = spaceAbove < 42;
    const qbTop = placeBelow ? r.bottom - canvasRect.top + 8 : spaceAbove - 8;
    const qbLeft = Math.min(canvasRect.width - 8, Math.max(94, r.right - canvasRect.left));
    elQuickBar.hidden = false;
    elQuickBar.classList.toggle("is-below", placeBelow);
    elQuickBar.style.top = `${Math.round(qbTop)}px`;
    elQuickBar.style.left = `${Math.round(qbLeft)}px`;
    quickLockBtn?.classList.toggle("is-active", isLocked);
    if (quickLockShackle) {
      quickLockShackle.setAttribute("d", isLocked ? "M7 11V7a5 5 0 0 1 10 0v4" : "M7 11V7a5 5 0 0 1 9.9-1");
    }

    // Floating circular rotate handle to the right of the selected component
    if (isLocked) {
      elRotFloat.hidden = true;
    } else {
      elRotFloat.hidden = false;
      const rotLeft = Math.min(canvasRect.width - 34, r.right - canvasRect.left + 14);
      const rotTop = Math.max(20, r.top - canvasRect.top + r.height / 2);
      elRotFloat.style.left = `${Math.round(rotLeft)}px`;
      elRotFloat.style.top = `${Math.round(rotTop)}px`;
      elRotFloat.dataset.targetEl = selectedEls[0];
    }
  }

  function refreshSelectionVisuals() {
    // Strip previous selection classes & handles
    pfCanvas.querySelectorAll(".is-el-selected, .is-el-grouped").forEach((el) => {
      el.classList.remove("is-el-selected", "is-el-grouped");
    });
    pfCanvas.querySelectorAll(".el-handle").forEach((h) => h.remove());

    // Prune any stale ids
    selectedEls = selectedEls.filter((id) => Boolean(getElById(id)));

    if (state.editMode !== "edit" || selectedEls.length === 0) {
      closeSfbPopover();
      selectionFloatBar.hidden = true;
      elementInspector.hidden = true;
      positionSelectionOverlays();
      if (state.selectedId) {
        sectionInspector.hidden = false;
        pageInspector.hidden = true;
      } else {
        sectionInspector.hidden = true;
        pageInspector.hidden = false;
      }
      renderAnimationPresets();
      updatePageAnimSummary();
      return;
    }

    const inGroup = selectedEls.some((id) => state.groups.some((g) => g.includes(id)));

    selectedEls.forEach((id) => {
      const el = getElById(id);
      if (!el) return;
      el.classList.add("is-el-selected");
      if (inGroup && state.groups.some((g) => g.includes(id))) {
        el.classList.add("is-el-grouped");
      }

      // Attach corner resize handle when 1 unlocked element is selected
      if (selectedEls.length === 1 && !el.classList.contains("is-el-locked")) {
        const se = document.createElement("span");
        se.className = "el-handle h-se";
        se.title = "Drag to resize / scale";
        se.dataset.handle = "scale";
        se.dataset.targetEl = id;
        el.appendChild(se);
      }
    });

    // Update Floating Canva-style Pop-up Action Bar & Unclipped Canvas Overlays
    selectionFloatBar.hidden = false;
    syncFloatBarState();
    updateElementInspector();
    renderAnimationPresets();
    updatePageAnimSummary();
    positionSelectionOverlays();
  }

  function isSelectionGrouped() {
    if (selectedEls.length < 2) return false;
    return state.groups.some((g) => selectedEls.every((id) => g.includes(id)));
  }

  function updateElementInspector() {
    if (selectedEls.length === 0) return;
    elementInspector.hidden = false;
    sectionInspector.hidden = true;
    pageInspector.hidden = true;

    const primaryId = selectedEls[0];
    const primaryEl = getElById(primaryId);
    const ov = getOverride(primaryId) || { x: 0, y: 0, rot: 0, scale: 1 };

    elInspBadge.textContent =
      selectedEls.length === 1
        ? primaryEl?.dataset.elLabel || "Element"
        : `${selectedEls.length} Elements`;
    elDeviceContext.textContent =
      state.device === "mobile"
        ? "📱 Editing: Mobile Layout (independent)"
        : "🖥 Editing: Desktop Layout";

    elOffsetX.value = Math.round(ov.x || 0);
    elOffsetY.value = Math.round(ov.y || 0);
    elRotate.value = Math.round(ov.rot || 0);
    elScale.value = Math.round((ov.scale != null ? ov.scale : 1) * 100);
    elOpacity.value = ov.opacity != null ? ov.opacity : 100;
    elOpacityVal.textContent = `${elOpacity.value}%`;
    elFontSize.value = ov.fontSize || 16;
    elFontSizeVal.textContent = ov.fontSize ? `${ov.fontSize}px` : "Auto";
    if (elFontFamily) elFontFamily.value = ov.fontFamily || "";
    if (elFontWeight) elFontWeight.value = ov.fontWeight || "";
    elItalicBtn?.classList.toggle("active", Boolean(ov.italic));
    elUpperBtn?.classList.toggle("active", Boolean(ov.uppercase));
    if (elTracking) {
      elTracking.value = ov.letterSpacing != null ? ov.letterSpacing : 0;
      elTrackingVal.textContent = ov.letterSpacing != null ? `${(ov.letterSpacing / 100).toFixed(2)}em` : "Auto";
    }

    document.getElementById("inspElLockBtn").textContent = ov.locked ? "Unlock" : "Lock";
    updateRightAnimationPanel(ov);
  }

  /* ==========================================================================
     5B. COMPONENT ANIMATION ENGINE (LEFT TAB OPTIONS + RIGHT TAB CURRENT STATUS)
     ========================================================================== */

  function replayElementAnimation(el) {
    if (!el) return;
    const animName = el.getAttribute("data-el-anim");
    if (!animName || animName === "none") return;

    el.classList.remove("is-anim-playing");
    el.removeAttribute("data-el-anim");
    void el.offsetWidth;
    el.setAttribute("data-el-anim", animName);
    el.classList.add("is-anim-playing");

    const dur = parseFloat(el.style.getPropertyValue("--el-anim-dur")) || 0.7;
    const delay = parseFloat(el.style.getPropertyValue("--el-anim-delay")) || 0;
    const trigger = el.getAttribute("data-anim-trigger") || "load";
    clearTimeout(el._animReplayTimer);
    if (trigger !== "loop") {
      el._animReplayTimer = setTimeout(() => {
        el.classList.remove("is-anim-playing");
      }, Math.round((dur + delay) * 1000) + 120);
    }
  }

  function replayAllAnimations() {
    pfCanvas.querySelectorAll("[data-el-anim]").forEach((el) => {
      replayElementAnimation(el);
    });
  }

  function updatePageAnimSummary() {
    if (!pageAnimSummaryGroup || !pageAnimCount) return;
    const devMap = state.elementOverrides[activeDeviceKey()] || {};
    const count = Object.values(devMap).filter((ov) => ov?.anim && ov.anim.name && ov.anim.name !== "none" && !ov.hidden).length;
    pageAnimCount.textContent = String(count);
    pageAnimSummaryGroup.hidden = count === 0;
  }

  function updateRightAnimationPanel(ov) {
    if (!curAnimEmpty || !curAnimActive) return;
    const anim = ov?.anim && ov.anim.name && ov.anim.name !== "none" ? ov.anim : null;
    const preset = anim ? getAnimPreset(anim.name) : null;

    if (!anim || !preset) {
      curAnimEmpty.hidden = false;
      curAnimActive.hidden = true;
      return;
    }

    curAnimEmpty.hidden = true;
    curAnimActive.hidden = false;
    curAnimIcon.textContent = preset.icon;
    curAnimName.textContent = preset.name;
    curAnimCategory.textContent = preset.category === "motion" ? "Continuous Motion" : "Entrance Effect";

    const trigger = anim.trigger || preset.trigger || "load";
    document.querySelectorAll("#curAnimTriggerGroup .seg-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.animTrigger === trigger);
    });

    const dur = anim.duration != null ? anim.duration : preset.duration;
    const delay = anim.delay != null ? anim.delay : 0;
    const easing = anim.easing || preset.easing;

    curAnimDuration.value = String(dur);
    curAnimDurVal.textContent = `${Number(dur).toFixed(1)}s`;
    curAnimDelay.value = String(delay);
    curAnimDelayVal.textContent = `${Number(delay).toFixed(1)}s`;
    if (curAnimEasing) curAnimEasing.value = easing;
  }

  function renderAnimationPresets() {
    if (!animPresetsGrid) return;

    const hasTarget = selectedEls.length > 0;
    if (animTargetBanner && animTargetLabel) {
      animTargetBanner.classList.toggle("has-target", hasTarget);
      if (!hasTarget) {
        animTargetLabel.textContent = "Click any component on the canvas to animate";
      } else if (selectedEls.length === 1) {
        const lbl = getElById(selectedEls[0])?.dataset.elLabel || "Component";
        animTargetLabel.textContent = `Animating: ${lbl}`;
      } else {
        animTargetLabel.textContent = `Animating: ${selectedEls.length} components`;
      }
    }

    const primaryAnimId = hasTarget ? (getOverride(selectedEls[0])?.anim?.name || "none") : null;
    const filtered = ANIMATION_PRESETS.filter((p) => {
      if (p.id === "none") return true;
      if (activeAnimCategory === "all") return true;
      return p.category === activeAnimCategory;
    });

    animPresetsGrid.innerHTML = "";
    filtered.forEach((preset) => {
      const btn = document.createElement("button");
      btn.type = "button";
      const isActive = hasTarget && primaryAnimId === preset.id;
      btn.className = `anim-preset-card${isActive ? " active" : ""}${!hasTarget ? " is-disabled" : ""}`;
      btn.dataset.animPreset = preset.id;
      btn.innerHTML = `
        <span class="anim-preset-stage">${preset.icon}</span>
        <strong>${escapeHtml(preset.name)}</strong>
        <small>${preset.category === "none" ? "Clear" : preset.category}</small>
      `;

      // Hover-to-preview live on the selected canvas component
      btn.addEventListener("pointerenter", () => {
        if (!selectedEls.length || preset.id === "none") return;
        isPreviewingAnim = true;
        selectedEls.forEach((id) => {
          const el = getElById(id);
          if (!el) return;
          el.setAttribute("data-el-anim", preset.id);
          el.setAttribute("data-anim-trigger", preset.trigger);
          el.style.setProperty("--el-anim-dur", `${preset.duration}s`);
          el.style.setProperty("--el-anim-delay", "0s");
          el.style.setProperty("--el-anim-ease", preset.easing);
          replayElementAnimation(el);
        });
      });

      btn.addEventListener("pointerleave", () => {
        if (!isPreviewingAnim) return;
        isPreviewingAnim = false;
        selectedEls.forEach((id) => {
          const el = getElById(id);
          if (el) applyOverrideToDom(el, id);
        });
      });

      btn.addEventListener("click", () => {
        if (!selectedEls.length) {
          studio.showMeyuToast?.({
            pose: "encouraging",
            title: "Select a component first",
            message: "Click any heading, card, button, or photo on the canvas, then pick an animation.",
            duration: 2600,
          });
          return;
        }
        isPreviewingAnim = false;
        applyAnimationPresetToSelected(preset.id);
      });

      animPresetsGrid.appendChild(btn);
    });
  }

  function applyAnimationPresetToSelected(presetId) {
    if (!selectedEls.length) return;
    const preset = getAnimPreset(presetId);
    const activeDev = activeDeviceKey();
    const otherDev = activeDev === "desktop" ? "mobile" : "desktop";

    selectedEls.forEach((id) => {
      const ov = ensureOverride(id);
      if (!preset || preset.id === "none") {
        delete ov.anim;
        if (state.elementOverrides[otherDev]?.[id]?.anim) {
          delete state.elementOverrides[otherDev][id].anim;
        }
      } else {
        const animConfig = {
          name: preset.id,
          trigger: preset.trigger,
          duration: preset.duration,
          delay: ov.anim?.delay || 0,
          easing: preset.easing,
        };
        ov.anim = { ...animConfig };
        // Mirror animation to the other device if not independently configured yet
        if (!state.elementOverrides[otherDev]) state.elementOverrides[otherDev] = {};
        if (!state.elementOverrides[otherDev][id]) {
          state.elementOverrides[otherDev][id] = { x: 0, y: 0, rot: 0, scale: 1 };
        }
        state.elementOverrides[otherDev][id].anim = { ...animConfig };
      }

      const domEl = getElById(id);
      if (domEl) {
        applyOverrideToDom(domEl, id);
        if (preset && preset.id !== "none") {
          replayElementAnimation(domEl);
        }
      }
    });

    syncFloatBarState();
    updateElementInspector();
    renderAnimationPresets();
    updatePageAnimSummary();
    recordHistory();
  }

  function updateSelectedAnimationProps(patch, shouldReplay = true) {
    if (!selectedEls.length) return;
    const activeDev = activeDeviceKey();
    const otherDev = activeDev === "desktop" ? "mobile" : "desktop";

    selectedEls.forEach((id) => {
      const ov = ensureOverride(id);
      if (!ov.anim || ov.anim.name === "none") return;
      Object.assign(ov.anim, patch);
      if (state.elementOverrides[otherDev]?.[id]?.anim) {
        Object.assign(state.elementOverrides[otherDev][id].anim, patch);
      }
      const domEl = getElById(id);
      if (domEl) {
        applyOverrideToDom(domEl, id);
        if (shouldReplay) replayElementAnimation(domEl);
      }
    });

    updateElementInspector();
    syncFloatBarState();
  }

  // Bind Left Tab Category Filter & Replay All
  document.querySelectorAll("#animCategoryTabs .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#animCategoryTabs .seg-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeAnimCategory = btn.dataset.animCat;
      renderAnimationPresets();
    });
  });

  document.getElementById("playAllAnimsLeftBtn")?.addEventListener("click", replayAllAnimations);
  document.getElementById("playAllAnimsRightBtn")?.addEventListener("click", replayAllAnimations);

  // Bind Right Tab Current Animation Controls
  function openLeftAnimateTab() {
    switchDrawerPanel("animate");
    if (window.innerWidth <= 900 || state.device === "mobile") {
      rightPanel?.classList.remove("mob-open");
      leftPanel?.classList.add("mob-open");
    }
    renderAnimationPresets();
  }

  document.getElementById("openAnimTabBtn")?.addEventListener("click", openLeftAnimateTab);
  curAnimChangeBtn?.addEventListener("click", openLeftAnimateTab);

  curAnimReplayBtn?.addEventListener("click", () => {
    selectedEls.forEach((id) => replayElementAnimation(getElById(id)));
  });

  curAnimRemoveBtn?.addEventListener("click", () => {
    applyAnimationPresetToSelected("none");
  });

  document.querySelectorAll("#curAnimTriggerGroup .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      updateSelectedAnimationProps({ trigger: btn.dataset.animTrigger }, true);
      recordHistory();
    });
  });

  curAnimDuration?.addEventListener("input", () => {
    const val = Number(curAnimDuration.value);
    curAnimDurVal.textContent = `${val.toFixed(1)}s`;
    updateSelectedAnimationProps({ duration: val }, false);
  });
  curAnimDuration?.addEventListener("change", () => {
    selectedEls.forEach((id) => replayElementAnimation(getElById(id)));
    recordHistory();
  });

  curAnimDelay?.addEventListener("input", () => {
    const val = Number(curAnimDelay.value);
    curAnimDelayVal.textContent = `${val.toFixed(1)}s`;
    updateSelectedAnimationProps({ delay: val }, false);
  });
  curAnimDelay?.addEventListener("change", () => {
    selectedEls.forEach((id) => replayElementAnimation(getElById(id)));
    recordHistory();
  });

  curAnimEasing?.addEventListener("change", () => {
    updateSelectedAnimationProps({ easing: curAnimEasing.value }, true);
    recordHistory();
  });

  /* ==========================================================================
     6. DOUBLE-CLICK INLINE TEXT EDITING
     ========================================================================== */

  function exitInlineEditing() {
    if (!inlineEditingEl) return;
    inlineEditingEl.setAttribute("contenteditable", "false");
    inlineEditingEl.closest("[data-el-id]")?.classList.remove("is-inline-editing");
    inlineEditingEl = null;
    recordHistory();
  }

  pfCanvas.addEventListener("dblclick", (e) => {
    if (state.editMode !== "edit") return;
    const host = e.target.closest("[data-el-id]");
    if (!host) return;
    e.stopPropagation();

    let editable = e.target.closest("[data-ce-ready='true']");
    if (!editable) {
      editable = host.querySelector("[data-ce-ready='true']");
    }
    if (!editable) return;

    exitInlineEditing();
    inlineEditingEl = editable;
    editable.setAttribute("contenteditable", "true");
    host.classList.add("is-inline-editing");
    editable.focus();

    const range = document.createRange();
    range.selectNodeContents(editable);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
  });

  /* ==========================================================================
     6B. SMART ALIGNMENT LINES & LIVE PIXEL DISTANCE MEASUREMENT ENGINE
     ========================================================================== */

  function clearMeasurements() {
    if (measureLayer) measureLayer.innerHTML = "";
    elGuideV.hidden = true;
    elGuideH.hidden = true;
  }

  function addAlignLine(orientation, pos, start, end, isCenter = false) {
    if (!measureLayer) return;
    const line = document.createElement("div");
    line.className = `align-line ${orientation}${isCenter ? " center-guide" : ""}`;
    if (orientation === "v") {
      line.style.left = `${Math.round(pos)}px`;
      line.style.top = `${Math.round(start)}px`;
      line.style.height = `${Math.max(12, Math.round(end - start))}px`;
    } else {
      line.style.top = `${Math.round(pos)}px`;
      line.style.left = `${Math.round(start)}px`;
      line.style.width = `${Math.max(12, Math.round(end - start))}px`;
    }
    measureLayer.appendChild(line);
  }

  function addDistBar(orientation, x1, y1, length, pxValue) {
    if (!measureLayer || length < 4) return;
    const bar = document.createElement("div");
    bar.className = `dist-bar ${orientation}`;
    if (orientation === "h") {
      bar.style.left = `${Math.round(x1)}px`;
      bar.style.top = `${Math.round(y1)}px`;
      bar.style.width = `${Math.round(length)}px`;
    } else {
      bar.style.left = `${Math.round(x1)}px`;
      bar.style.top = `${Math.round(y1)}px`;
      bar.style.height = `${Math.round(length)}px`;
    }
    measureLayer.appendChild(bar);

    const pill = document.createElement("div");
    pill.className = `dist-pill${pxValue < 0 ? " is-overlap" : ""}`;
    pill.textContent = `${Math.round(pxValue)}px`;
    if (orientation === "h") {
      pill.style.left = `${Math.round(x1 + length / 2)}px`;
      pill.style.top = `${Math.round(y1 - 13)}px`;
    } else {
      pill.style.left = `${Math.round(x1 + 22)}px`;
      pill.style.top = `${Math.round(y1 + length / 2)}px`;
    }
    measureLayer.appendChild(pill);
  }

  function renderDistanceToTarget(a, b, canvasRect) {
    // Convert viewport rects to canvas-local coords
    const al = a.left - canvasRect.left, ar = a.right - canvasRect.left;
    const at = a.top - canvasRect.top, ab = a.bottom - canvasRect.top;
    const acx = (al + ar) / 2, acy = (at + ab) / 2;

    const bl = b.left - canvasRect.left, br = b.right - canvasRect.left;
    const bt = b.top - canvasRect.top, bb = b.bottom - canvasRect.top;
    const bcx = (bl + br) / 2, bcy = (bt + bb) / 2;

    // Horizontal gap between A and B
    if (ar <= bl) {
      const gap = bl - ar;
      const lineY = Math.max(at, bt) < Math.min(ab, bb) ? (Math.max(at, bt) + Math.min(ab, bb)) / 2 : acy;
      addDistBar("h", ar, lineY, gap, gap);
    } else if (br <= al) {
      const gap = al - br;
      const lineY = Math.max(at, bt) < Math.min(ab, bb) ? (Math.max(at, bt) + Math.min(ab, bb)) / 2 : acy;
      addDistBar("h", br, lineY, gap, gap);
    }

    // Vertical gap between A and B
    if (ab <= bt) {
      const gap = bt - ab;
      const lineX = Math.max(al, bl) < Math.min(ar, br) ? (Math.max(al, bl) + Math.min(ar, br)) / 2 : acx;
      addDistBar("v", lineX, ab, gap, gap);
    } else if (bb <= at) {
      const gap = at - bb;
      const lineX = Math.max(al, bl) < Math.min(ar, br) ? (Math.max(al, bl) + Math.min(ar, br)) / 2 : acx;
      addDistBar("v", lineX, bb, gap, gap);
    }

    // Show at most one clean vertical & one clean horizontal alignment hairline (no noisy word tags)
    if (Math.abs(acx - bcx) <= 2) addAlignLine("v", acx, Math.min(at, bt), Math.max(ab, bb), true);
    else if (Math.abs(al - bl) <= 2) addAlignLine("v", al, Math.min(at, bt), Math.max(ab, bb), false);
    else if (Math.abs(ar - br) <= 2) addAlignLine("v", ar, Math.min(at, bt), Math.max(ab, bb), false);

    if (Math.abs(acy - bcy) <= 2) addAlignLine("h", acy, Math.min(al, bl), Math.max(ar, br), true);
    else if (Math.abs(at - bt) <= 2) addAlignLine("h", at, Math.min(al, bl), Math.max(ar, br), false);
    else if (Math.abs(ab - bb) <= 2) addAlignLine("h", ab, Math.min(al, bl), Math.max(ar, br), false);
  }

  function renderFourWayGuides(activeEl, excludeIds = []) {
    clearMeasurements();
    if (!activeEl || !measureLayer) return;

    const canvasRect = pfCanvas.getBoundingClientRect();
    const a = activeEl.getBoundingClientRect();
    const al = a.left - canvasRect.left, ar = a.right - canvasRect.left;
    const at = a.top - canvasRect.top, ab = a.bottom - canvasRect.top;
    const acx = (al + ar) / 2, acy = (at + ab) / 2;

    const others = getAllManipulableEls()
      .filter((el) => !excludeIds.includes(el.dataset.elId) && !activeEl.contains(el) && !el.contains(activeEl))
      .map((el) => el.getBoundingClientRect());

    // 1. Clean hairline alignment guides against Canvas Center & nearby Siblings
    const canvasCx = canvasRect.width / 2;
    let shownVAlign = false;
    let shownHAlign = false;

    if (Math.abs(acx - canvasCx) <= 2) {
      addAlignLine("v", canvasCx, Math.max(0, at - 60), Math.min(canvasRect.height, ab + 60), true);
      shownVAlign = true;
    }

    for (const b of others) {
      const bl = b.left - canvasRect.left, br = b.right - canvasRect.left;
      const bt = b.top - canvasRect.top, bb = b.bottom - canvasRect.top;
      const bcx = (bl + br) / 2, bcy = (bt + bb) / 2;
      const closeEnough = Math.abs(acy - bcy) < 520 && Math.abs(acx - bcx) < 760;
      if (!closeEnough) continue;

      if (!shownVAlign) {
        if (Math.abs(acx - bcx) <= 2) {
          addAlignLine("v", acx, Math.min(at, bt) - 10, Math.max(ab, bb) + 10, true);
          shownVAlign = true;
        } else if (Math.abs(al - bl) <= 2) {
          addAlignLine("v", al, Math.min(at, bt) - 10, Math.max(ab, bb) + 10, false);
          shownVAlign = true;
        } else if (Math.abs(ar - br) <= 2) {
          addAlignLine("v", ar, Math.min(at, bt) - 10, Math.max(ab, bb) + 10, false);
          shownVAlign = true;
        }
      }

      if (!shownHAlign) {
        if (Math.abs(acy - bcy) <= 2) {
          addAlignLine("h", acy, Math.min(al, bl) - 10, Math.max(ar, br) + 10, true);
          shownHAlign = true;
        } else if (Math.abs(at - bt) <= 2) {
          addAlignLine("h", at, Math.min(al, bl) - 10, Math.max(ar, br) + 10, false);
          shownHAlign = true;
        } else if (Math.abs(ab - bb) <= 2) {
          addAlignLine("h", ab, Math.min(al, bl) - 10, Math.max(ar, br) + 10, false);
          shownHAlign = true;
        }
      }
    }

    // 2. Nearest-Neighbor Pixel Distance Bars in all 4 directions (Left, Right, Top, Bottom)
    let leftGap = al, leftX = 0, leftY = acy;
    let rightGap = canvasRect.width - ar, rightX = ar, rightY = acy;
    let topGap = at <= 260 ? at : Infinity, topX = acx, topY = 0;
    let bottomGap = Infinity, bottomX = acx, bottomY = ab;

    for (const b of others) {
      const bl = b.left - canvasRect.left, br = b.right - canvasRect.left;
      const bt = b.top - canvasRect.top, bb = b.bottom - canvasRect.top;

      // Vertical overlap -> candidate for Left/Right neighbor
      const vOverlap = Math.min(ab, bb) - Math.max(at, bt);
      if (vOverlap > 4) {
        const midY = (Math.max(at, bt) + Math.min(ab, bb)) / 2;
        if (br <= al + 1 && al - br < leftGap) {
          leftGap = al - br;
          leftX = br;
          leftY = midY;
        }
        if (bl >= ar - 1 && bl - ar < rightGap) {
          rightGap = bl - ar;
          rightX = ar;
          rightY = midY;
        }
      }

      // Horizontal overlap -> candidate for Top/Bottom neighbor
      const hOverlap = Math.min(ar, br) - Math.max(al, bl);
      if (hOverlap > 4) {
        const midX = (Math.max(al, bl) + Math.min(ar, br)) / 2;
        if (bb <= at + 1 && at - bb < topGap) {
          topGap = at - bb;
          topX = midX;
          topY = bb;
        }
        if (bt >= ab - 1 && bt - ab < bottomGap) {
          bottomGap = bt - ab;
          bottomX = midX;
          bottomY = ab;
        }
      }
    }

    if (leftGap >= 2 && leftGap < 600) addDistBar("h", leftX, leftY, leftGap, leftGap);
    if (rightGap >= 2 && rightGap < 600) addDistBar("h", rightX, rightY, rightGap, rightGap);
    if (topGap >= 2 && topGap < 400) addDistBar("v", topX, topY, topGap, topGap);
    if (bottomGap >= 2 && bottomGap < 400) addDistBar("v", bottomX, bottomY, bottomGap, bottomGap);
  }

  // Hover-to-Measure: when 1 element is selected, hovering any other element displays exact pixel distances & alignment!
  pfCanvas.addEventListener("pointermove", (e) => {
    if (state.editMode !== "edit" || isCurrentlyDragging || selectedEls.length !== 1) return;
    const hovered = e.target.closest("[data-el-id]");
    const selEl = getElById(selectedEls[0]);
    if (!hovered || !selEl || hovered === selEl || selEl.contains(hovered) || hovered.contains(selEl)) {
      if (!nudgeMeasureTimer) clearMeasurements();
      return;
    }
    clearMeasurements();
    renderDistanceToTarget(selEl.getBoundingClientRect(), hovered.getBoundingClientRect(), pfCanvas.getBoundingClientRect());
  });

  pfCanvas.addEventListener("pointerleave", () => {
    if (!isCurrentlyDragging && !nudgeMeasureTimer) clearMeasurements();
  });

  /* ==========================================================================
     7. POINTER DRAG (MOUSE + TOUCH), RESIZE, ROTATE & MARQUEE BOX SELECT
     ========================================================================== */

  // Prevent native browser ghost-dragging of <a> nav links and <img> elements while editing
  pfCanvas.addEventListener("dragstart", (e) => {
    if (state.editMode === "edit") e.preventDefault();
  });

  // Prevent anchor jumping & accidental clicks after dragging interactive nav/action buttons in Edit mode
  pfCanvas.addEventListener(
    "click",
    (e) => {
      if (state.editMode !== "edit") return;
      if (suppressNextClick) {
        suppressNextClick = false;
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (e.target.closest("a[data-el-id], [data-el-id] a")) {
        e.preventDefault();
      }
    },
    true
  );

  pfCanvas.addEventListener("pointerdown", (e) => {
    if (state.editMode !== "edit") return;
    if (e.button !== 0 && e.pointerType === "mouse") return;

    // Ignore clicks on section toolbars, upload overlays, quick action bar, or form text inputs
    if (
      e.target.closest(".sec-toolbar") ||
      e.target.closest(".el-quick-bar") ||
      e.target.closest("[data-upload]") ||
      e.target.closest("[data-free-upload]") ||
      e.target.closest("input, textarea")
    ) {
      return;
    }

    closeSfbPopover();

    // If currently inline editing inside this exact element, let browser place text caret
    if (inlineEditingEl && inlineEditingEl.contains(e.target)) {
      return;
    }
    exitInlineEditing();

    // A) Corner Resize or Floating Rotate Handle
    const rotFloat = e.target.closest("#elRotFloat");
    if (rotFloat && rotFloat.dataset.targetEl) {
      e.stopPropagation();
      e.preventDefault();
      startHandleTransform(e, rotFloat.dataset.targetEl, "rotate");
      return;
    }

    const handle = e.target.closest(".el-handle");
    if (handle) {
      e.stopPropagation();
      e.preventDefault();
      startHandleTransform(e, handle.dataset.targetEl, handle.dataset.handle);
      return;
    }

    // B) Clicked a Manipulable Element (Nav Buttons, Texts, Cards, Buttons, Photos, Free Elements)
    const targetEl = e.target.closest("[data-el-id]");
    if (targetEl) {
      e.stopPropagation();
      const id = targetEl.dataset.elId;
      const isCtrl = e.ctrlKey || e.metaKey || touchMultiMode;
      const isShift = e.shiftKey || touchRangeMode;

      if (isShift) {
        rangeSelectTo(id);
      } else if (isCtrl) {
        toggleElSelection(id);
      } else if (!selectedEls.includes(id)) {
        selectSingleEl(id);
      }

      // Track parent section quietly for "Section ↗" shortcut
      const parentSec = targetEl.closest(".pf-section-wrap");
      if (parentSec) state.selectedId = parentSec.dataset.secId;

      if (selectedEls.includes(id)) {
        startElementsDrag(e, id);
      }
      return;
    }

    // C) Pointerdown on empty canvas whitespace -> Rubber-Band Marquee Box Select!
    startMarqueeSelect(e);
  });

  function startElementsDrag(downEvent, leadId) {
    const movableIds = selectedEls.filter((id) => !getOverride(id)?.locked);
    if (movableIds.length === 0) return;

    const startX = downEvent.clientX;
    const startY = downEvent.clientY;
    const startOffsets = new Map();
    movableIds.forEach((id) => {
      const ov = getOverride(id);
      startOffsets.set(id, { x: ov?.x || 0, y: ov?.y || 0 });
    });

    const leadEl = getElById(leadId);
    const canvasRect = pfCanvas.getBoundingClientRect();
    const leadStartRect = leadEl.getBoundingClientRect();

    // Collect sibling rects for full 6-edge magnetic alignment snapping
    const otherRects = getAllManipulableEls()
      .filter((el) => !selectedEls.includes(el.dataset.elId) && !leadEl.contains(el) && !el.contains(leadEl))
      .map((el) => el.getBoundingClientRect());

    let dragged = false;

    const onMove = (ev) => {
      let dx = ev.clientX - startX;
      let dy = ev.clientY - startY;

      if (!dragged && Math.hypot(dx, dy) < 4) return;
      if (!dragged) {
        recordHistory(); // Always lock in the exact pre-drag state before moving!
        dragged = true;
        isCurrentlyDragging = true;
        movableIds.forEach((id) => getElById(id)?.classList.add("is-el-dragging"));
      }

      // Shift key locks drag axis strictly horizontal or vertical!
      if (ev.shiftKey) {
        if (Math.abs(dx) >= Math.abs(dy)) dy = 0;
        else dx = 0;
      }

      // 2px crisp movement precision
      dx = Math.round(dx / 2) * 2;
      dy = Math.round(dy / 2) * 2;

      // Full 6-Edge Magnetic Snap (Left, CenterX, Right, Top, MiddleY, Bottom + Canvas Center)
      const projL = leadStartRect.left + dx;
      const projR = leadStartRect.right + dx;
      const projCx = (projL + projR) / 2;
      const projT = leadStartRect.top + dy;
      const projB = leadStartRect.bottom + dy;
      const projCy = (projT + projB) / 2;

      let snappedX = false;
      let snappedY = false;
      const canvasCenterX = canvasRect.left + canvasRect.width / 2;

      if (Math.abs(projCx - canvasCenterX) <= 6) {
        dx += Math.round(canvasCenterX - projCx);
        snappedX = true;
      }

      for (const r of otherRects) {
        const rCx = (r.left + r.right) / 2;
        const rCy = (r.top + r.bottom) / 2;
        if (Math.abs(projCy - rCy) > 520 || Math.abs(projCx - rCx) > 760) continue;

        if (!snappedX) {
          if (Math.abs(projL - r.left) <= 6) { dx += Math.round(r.left - projL); snappedX = true; }
          else if (Math.abs(projCx - rCx) <= 6) { dx += Math.round(rCx - projCx); snappedX = true; }
          else if (Math.abs(projR - r.right) <= 6) { dx += Math.round(r.right - projR); snappedX = true; }
        }
        if (!snappedY) {
          if (Math.abs(projT - r.top) <= 6) { dy += Math.round(r.top - projT); snappedY = true; }
          else if (Math.abs(projCy - rCy) <= 6) { dy += Math.round(rCy - projCy); snappedY = true; }
          else if (Math.abs(projB - r.bottom) <= 6) { dy += Math.round(r.bottom - projB); snappedY = true; }
        }
        if (snappedX && snappedY) break;
      }

      // Apply delta to all selected non-locked elements in lockstep
      movableIds.forEach((id) => {
        const base = startOffsets.get(id);
        const ov = ensureOverride(id);
        ov.x = base.x + dx;
        ov.y = base.y + dy;
        const domEl = getElById(id);
        if (domEl) applyOverrideToDom(domEl, id);
      });

      // Render live alignment lines + 4-way pixel distance bars!
      renderFourWayGuides(leadEl, selectedEls);
      updateElementInspector();
      positionSelectionOverlays();
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      isCurrentlyDragging = false;
      clearMeasurements();
      movableIds.forEach((id) => getElById(id)?.classList.remove("is-el-dragging"));
      if (dragged) {
        suppressNextClick = true;
        setTimeout(() => (suppressNextClick = false), 80);
        recordHistory();
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  function startHandleTransform(downEvent, elId, mode) {
    const el = getElById(elId);
    if (!el) return;
    const ov = ensureOverride(elId);
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const startScale = ov.scale != null ? ov.scale : 1;
    const startX = downEvent.clientX;
    let changed = false;

    const onMove = (ev) => {
      if (!changed) {
        recordHistory(); // Capture exact pre-resize/rotate state first
        changed = true;
      }
      if (mode === "scale") {
        const delta = (ev.clientX - startX) / Math.max(120, rect.width);
        ov.scale = Math.round(Math.min(2.0, Math.max(0.45, startScale + delta)) * 100) / 100;
      } else if (mode === "rotate") {
        let deg = Math.round((Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180) / Math.PI + 90);
        if (ev.shiftKey) deg = Math.round(deg / 15) * 15;
        ov.rot = deg;
      }
      applyOverrideToDom(el, elId);
      updateElementInspector();
      positionSelectionOverlays();
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      if (changed) recordHistory();
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  function startMarqueeSelect(downEvent) {
    const startClientX = downEvent.clientX;
    const startClientY = downEvent.clientY;
    const additive = downEvent.ctrlKey || downEvent.metaKey || downEvent.shiftKey || touchMultiMode;
    const initialSel = additive ? [...selectedEls] : [];
    let active = false;

    const onMove = (ev) => {
      const dx = ev.clientX - startClientX;
      const dy = ev.clientY - startClientY;
      if (!active && Math.hypot(dx, dy) < 8) return;
      active = true;

      const canvasRect = pfCanvas.getBoundingClientRect();
      const left = Math.min(startClientX, ev.clientX);
      const right = Math.max(startClientX, ev.clientX);
      const top = Math.min(startClientY, ev.clientY);
      const bottom = Math.max(startClientY, ev.clientY);

      marqueeBox.hidden = false;
      marqueeBox.style.left = `${left - canvasRect.left}px`;
      marqueeBox.style.top = `${top - canvasRect.top}px`;
      marqueeBox.style.width = `${right - left}px`;
      marqueeBox.style.height = `${bottom - top}px`;

      const nextSel = [...initialSel];
      getAllManipulableEls().forEach((el) => {
        const r = el.getBoundingClientRect();
        const intersects = !(r.right < left || r.left > right || r.bottom < top || r.top > bottom);
        if (intersects) {
          expandWithGroups(el.dataset.elId).forEach((gid) => {
            if (!nextSel.includes(gid)) nextSel.push(gid);
          });
        }
      });

      selectedEls = nextSel;
      refreshSelectionVisuals();
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      marqueeBox.hidden = true;
      if (!active && !additive) {
        clearSelection();
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  /* ==========================================================================
     8. PRO ACTIONS: ALIGN, DISTRIBUTE, GROUP, DUPLICATE, COPY/PASTE, NUDGE, LOCK
     ========================================================================== */

  function alignSelected(mode) {
    if (selectedEls.length < 2) return;
    recordHistory();
    const items = selectedEls
      .filter((id) => !getOverride(id)?.locked)
      .map((id) => ({ id, el: getElById(id), rect: getElById(id)?.getBoundingClientRect() }))
      .filter((i) => i.el && i.rect);
    if (items.length < 2) return;

    const minL = Math.min(...items.map((i) => i.rect.left));
    const maxR = Math.max(...items.map((i) => i.rect.right));
    const midX = (minL + maxR) / 2;
    const minT = Math.min(...items.map((i) => i.rect.top));
    const maxB = Math.max(...items.map((i) => i.rect.bottom));
    const midY = (minT + maxB) / 2;

    if (mode === "dist-h" && items.length >= 3) {
      items.sort((a, b) => a.rect.left - b.rect.left);
      const step = (items[items.length - 1].rect.left - items[0].rect.left) / (items.length - 1);
      items.forEach((item, idx) => {
        const ov = ensureOverride(item.id);
        ov.x = Math.round((ov.x || 0) + (items[0].rect.left + idx * step - item.rect.left));
        applyOverrideToDom(item.el, item.id);
      });
    } else if (mode === "dist-v" && items.length >= 3) {
      items.sort((a, b) => a.rect.top - b.rect.top);
      const step = (items[items.length - 1].rect.top - items[0].rect.top) / (items.length - 1);
      items.forEach((item, idx) => {
        const ov = ensureOverride(item.id);
        ov.y = Math.round((ov.y || 0) + (items[0].rect.top + idx * step - item.rect.top));
        applyOverrideToDom(item.el, item.id);
      });
    } else {
      items.forEach((item) => {
        const ov = ensureOverride(item.id);
        let dx = 0;
        let dy = 0;
        if (mode === "left") dx = minL - item.rect.left;
        if (mode === "center-h") dx = midX - (item.rect.left + item.rect.width / 2);
        if (mode === "right") dx = maxR - item.rect.right;
        if (mode === "top") dy = minT - item.rect.top;
        if (mode === "center-v") dy = midY - (item.rect.top + item.rect.height / 2);
        if (mode === "bottom") dy = maxB - item.rect.bottom;
        ov.x = Math.round((ov.x || 0) + dx);
        ov.y = Math.round((ov.y || 0) + dy);
        applyOverrideToDom(item.el, item.id);
      });
    }

    updateElementInspector();
    positionSelectionOverlays();
    recordHistory();
  }

  // Bind Floating Quick-Action Bar Buttons (Lock, Duplicate, Delete)
  elQuickBar?.addEventListener("pointerdown", (e) => e.stopPropagation());
  quickLockBtn?.addEventListener("click", (e) => { e.stopPropagation(); toggleLockSelected(); });
  quickDupBtn?.addEventListener("click", (e) => { e.stopPropagation(); duplicateSelected(); });
  quickDelBtn?.addEventListener("click", (e) => { e.stopPropagation(); deleteSelected(); });
  window.addEventListener("resize", () => positionSelectionOverlays());

  function toggleGroupSelection() {
    if (selectedEls.length < 2) return;
    recordHistory();
    if (isSelectionGrouped()) {
      state.groups = state.groups.filter((g) => !selectedEls.every((id) => g.includes(id)));
    } else {
      // Remove any existing overlapping memberships, then push new group
      state.groups = state.groups
        .map((g) => g.filter((id) => !selectedEls.includes(id)))
        .filter((g) => g.length > 1);
      state.groups.push([...selectedEls]);
    }
    refreshSelectionVisuals();
    recordHistory();
  }

  function duplicateSelected(sourceIds = selectedEls) {
    if (!sourceIds.length) return;
    const canvasRect = pfCanvas.getBoundingClientRect();
    const newIds = [];

    sourceIds.forEach((id) => {
      const freeItem = state.freeElements.find((f) => f.id === id);
      if (freeItem) {
        const cloneData = JSON.parse(JSON.stringify(freeItem.data));
        const clonePos = {
          desktop: { x: (freeItem.pos.desktop?.x || 60) + 24, y: (freeItem.pos.desktop?.y || 100) + 24 },
          mobile: { x: (freeItem.pos.mobile?.x || 24) + 16, y: (freeItem.pos.mobile?.y || 90) + 24 },
        };
        const created = addFreeElement(freeItem.kind, { data: cloneData, pos: clonePos });
        newIds.push(created.id);
      } else {
        // Clone any section text/card/button as a movable freeform copy right beside it!
        const domEl = getElById(id);
        if (!domEl) return;
        const r = domEl.getBoundingClientRect();
        const clean = domEl.cloneNode(true);
        clean.querySelectorAll(".el-handle, .el-lock-badge, .el-quick-bar, .pf-upload-overlay").forEach((n) => n.remove());
        clean.removeAttribute("data-el-id");
        clean.style.transform = "";
        clean.style.width = `${Math.round(r.width)}px`;
        const posX = Math.max(12, Math.round(r.left - canvasRect.left + 24));
        const posY = Math.max(12, Math.round(r.top - canvasRect.top + 24));
        const created = addFreeElement("cloned", {
          data: { html: clean.outerHTML },
          pos: { desktop: { x: posX, y: posY }, mobile: { x: Math.min(24, posX), y: posY } },
        });
        newIds.push(created.id);
      }
    });

    if (newIds.length) {
      selectedEls = newIds;
      refreshSelectionVisuals();
      recordHistory();
    }
  }

  function nudgeSelected(dx, dy) {
    if (!selectedEls.length) return;
    recordHistory();
    selectedEls.forEach((id) => {
      const ov = ensureOverride(id);
      if (ov.locked) return;
      ov.x = (ov.x || 0) + dx;
      ov.y = (ov.y || 0) + dy;
      const domEl = getElById(id);
      if (domEl) applyOverrideToDom(domEl, id);
    });
    const leadEl = getElById(selectedEls[0]);
    if (leadEl) {
      renderFourWayGuides(leadEl, selectedEls);
      clearTimeout(nudgeMeasureTimer);
      nudgeMeasureTimer = setTimeout(() => {
        nudgeMeasureTimer = null;
        if (!isCurrentlyDragging) clearMeasurements();
      }, 1100);
    }
    updateElementInspector();
    positionSelectionOverlays();
    recordHistory();
  }

  function toggleLockSelected() {
    if (!selectedEls.length) return;
    recordHistory();
    const targetLocked = !selectedEls.some((id) => getOverride(id)?.locked);
    selectedEls.forEach((id) => {
      const ov = ensureOverride(id);
      ov.locked = targetLocked;
      const domEl = getElById(id);
      if (domEl) applyOverrideToDom(domEl, id);
    });
    refreshSelectionVisuals();
    recordHistory();
  }

  function shiftLayerSelected(delta) {
    if (!selectedEls.length) return;
    recordHistory();
    selectedEls.forEach((id) => {
      const ov = ensureOverride(id);
      ov.z = Math.max(1, (ov.z || 10) + delta);
      const domEl = getElById(id);
      if (domEl) applyOverrideToDom(domEl, id);
    });
    recordHistory();
  }

  function resetSelectedTransforms() {
    if (!selectedEls.length) return;
    recordHistory();
    const dev = activeDeviceKey();
    selectedEls.forEach((id) => {
      if (state.elementOverrides[dev]?.[id]) {
        delete state.elementOverrides[dev][id];
      }
      const domEl = getElById(id);
      if (domEl) applyOverrideToDom(domEl, id);
    });
    refreshSelectionVisuals();
    recordHistory();
  }

  function deleteSelected() {
    if (!selectedEls.length) return;
    recordHistory();
    selectedEls.forEach((id) => {
      const freeIdx = state.freeElements.findIndex((f) => f.id === id);
      if (freeIdx !== -1) {
        state.freeElements.splice(freeIdx, 1);
      } else {
        const ov = ensureOverride(id);
        ov.hidden = true;
      }
    });
    clearSelection();
    renderPortfolio();
    recordHistory();
  }

  // Bind Canva-style Floating Pop-up Toolbar & Popovers
  document.querySelectorAll("[data-pop-trigger]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      openSfbPopover(btn.dataset.popTrigger);
    });
  });

  // Close popover when clicking outside the floating bar
  document.addEventListener("pointerdown", (e) => {
    if (activeSfbPopover && !e.target.closest("#selectionFloatBar")) {
      closeSfbPopover();
    }
  });

  // Edit button: start inline text editing if editable, else focus inspector
  barEditBtn?.addEventListener("click", () => {
    closeSfbPopover();
    if (!selectedEls.length) return;
    const host = getElById(selectedEls[0]);
    if (!host) return;
    let editable = host.matches("[data-ce-ready='true']") ? host : host.querySelector("[data-ce-ready='true']");
    if (editable) {
      exitInlineEditing();
      inlineEditingEl = editable;
      editable.setAttribute("contenteditable", "true");
      host.classList.add("is-inline-editing");
      editable.focus();
      const range = document.createRange();
      range.selectNodeContents(editable);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    } else if (window.innerWidth <= 900 || state.device === "mobile") {
      leftPanel?.classList.remove("mob-open");
      rightPanel?.classList.add("mob-open");
    } else {
      elementInspector?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  });

  // Replace button (image / photo components)
  barReplaceBtn?.addEventListener("click", () => {
    closeSfbPopover();
    if (!selectedEls.length) return;
    const primaryEl = getElById(selectedEls[0]);
    const upTarget = findReplaceUploadTarget(primaryEl);
    if (upTarget) upTarget.click();
  });

  // Animate button on floating toolbar -> switches Left Tab to Animations!
  barAnimateBtn?.addEventListener("click", () => {
    closeSfbPopover();
    openLeftAnimateTab();
  });

  // Popover: Color Picker & Swatches
  sfbColorInput?.addEventListener("input", (e) => {
    const val = e.target.value;
    sfbColorHex.textContent = val.toUpperCase();
    applyColorPropToSelected(activePopColorProp, val);
    syncFloatBarState();
  });
  sfbColorInput?.addEventListener("change", () => recordHistory());

  document.querySelectorAll("#sfbPopSwatches [data-pop-swatch]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const val = btn.dataset.popSwatch;
      applyColorPropToSelected(activePopColorProp, val);
      if (val.startsWith("#")) {
        sfbColorInput.value = val;
        sfbColorHex.textContent = val.toUpperCase();
      } else {
        sfbColorHex.textContent = "NONE";
      }
      syncFloatBarState();
      recordHistory();
    });
  });

  sfbColorClearBtn?.addEventListener("click", () => {
    selectedEls.forEach((id) => {
      const ov = ensureOverride(id);
      delete ov[activePopColorProp];
      const domEl = getElById(id);
      if (domEl) applyOverrideToDom(domEl, id);
    });
    syncFloatBarState();
    recordHistory();
  });

  // Popover: Border Weight & Style
  document.querySelectorAll("#sfbBorderStyleRow .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#sfbBorderStyleRow .seg-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const styleVal = btn.dataset.bstyle;
      selectedEls.forEach((id) => {
        const ov = ensureOverride(id);
        ov.borderStyle = styleVal;
        if (!ov.borderWidth) ov.borderWidth = 2;
        const domEl = getElById(id);
        if (domEl) applyOverrideToDom(domEl, id);
      });
      if (Number(sfbBorderWidth.value) === 0) {
        sfbBorderWidth.value = "2";
        sfbBorderWidthVal.textContent = "2px";
      }
      syncFloatBarState();
      recordHistory();
    });
  });

  sfbBorderWidth?.addEventListener("input", () => {
    const w = Number(sfbBorderWidth.value);
    sfbBorderWidthVal.textContent = `${w}px`;
    selectedEls.forEach((id) => {
      const ov = ensureOverride(id);
      ov.borderWidth = w;
      if (w > 0 && !ov.borderStyle) ov.borderStyle = "solid";
      const domEl = getElById(id);
      if (domEl) applyOverrideToDom(domEl, id);
    });
    syncFloatBarState();
  });
  sfbBorderWidth?.addEventListener("change", () => recordHistory());

  sfbBorderClearBtn?.addEventListener("click", () => {
    sfbBorderWidth.value = "0";
    sfbBorderWidthVal.textContent = "0px";
    selectedEls.forEach((id) => {
      const ov = ensureOverride(id);
      delete ov.borderWidth;
      delete ov.borderStyle;
      delete ov.border;
      const domEl = getElById(id);
      if (domEl) applyOverrideToDom(domEl, id);
    });
    syncFloatBarState();
    recordHistory();
  });

  // Popover: Corner Rounding
  sfbRadiusSlider?.addEventListener("input", () => {
    const r = Number(sfbRadiusSlider.value);
    sfbRadiusVal.textContent = `${r}px`;
    selectedEls.forEach((id) => {
      const ov = ensureOverride(id);
      ov.radius = r;
      const domEl = getElById(id);
      if (domEl) applyOverrideToDom(domEl, id);
    });
    syncFloatBarState();
  });
  sfbRadiusSlider?.addEventListener("change", () => recordHistory());

  document.querySelectorAll("[data-pop-rad]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const r = Number(btn.dataset.popRad);
      sfbRadiusSlider.value = String(Math.min(64, r));
      sfbRadiusVal.textContent = `${r}px`;
      selectedEls.forEach((id) => {
        const ov = ensureOverride(id);
        ov.radius = r;
        const domEl = getElById(id);
        if (domEl) applyOverrideToDom(domEl, id);
      });
      syncFloatBarState();
      recordHistory();
    });
  });

  sfbRadiusResetBtn?.addEventListener("click", () => {
    sfbRadiusVal.textContent = "Auto";
    selectedEls.forEach((id) => {
      const ov = ensureOverride(id);
      delete ov.radius;
      const domEl = getElById(id);
      if (domEl) applyOverrideToDom(domEl, id);
    });
    syncFloatBarState();
    recordHistory();
  });

  // Popover: Flip Horizontal & Vertical
  sfbFlipHBtn?.addEventListener("click", () => {
    const nextFlip = !getOverride(selectedEls[0])?.flipX;
    selectedEls.forEach((id) => {
      const ov = ensureOverride(id);
      if (ov.locked) return;
      ov.flipX = nextFlip;
      const domEl = getElById(id);
      if (domEl) applyOverrideToDom(domEl, id);
    });
    sfbFlipHBtn.classList.toggle("active", nextFlip);
    syncFloatBarState();
    recordHistory();
  });

  sfbFlipVBtn?.addEventListener("click", () => {
    const nextFlip = !getOverride(selectedEls[0])?.flipY;
    selectedEls.forEach((id) => {
      const ov = ensureOverride(id);
      if (ov.locked) return;
      ov.flipY = nextFlip;
      const domEl = getElById(id);
      if (domEl) applyOverrideToDom(domEl, id);
    });
    sfbFlipVBtn.classList.toggle("active", nextFlip);
    syncFloatBarState();
    recordHistory();
  });

  // Popover: Transparency / Opacity
  sfbOpacitySlider?.addEventListener("input", () => {
    const val = Number(sfbOpacitySlider.value);
    sfbOpacityVal.textContent = `${val}%`;
    elOpacity.value = String(val);
    elOpacityVal.textContent = `${val}%`;
    selectedEls.forEach((id) => {
      const ov = ensureOverride(id);
      ov.opacity = val;
      const domEl = getElById(id);
      if (domEl) applyOverrideToDom(domEl, id);
    });
    syncFloatBarState();
  });
  sfbOpacitySlider?.addEventListener("change", () => recordHistory());

  // Bind Floating Action Bar Position/Layer/Align Buttons
  document.querySelectorAll("[data-align]").forEach((btn) => {
    btn.addEventListener("click", () => alignSelected(btn.dataset.align));
  });
  barGroupBtn.addEventListener("click", toggleGroupSelection);
  document.getElementById("barDuplicateBtn").addEventListener("click", () => {
    closeSfbPopover();
    duplicateSelected();
  });
  document.getElementById("barLayerUpBtn").addEventListener("click", () => shiftLayerSelected(2));
  document.getElementById("barLayerDownBtn").addEventListener("click", () => shiftLayerSelected(-2));
  barLockBtn.addEventListener("click", toggleLockSelected);
  document.getElementById("barResetPosBtn").addEventListener("click", () => {
    closeSfbPopover();
    resetSelectedTransforms();
  });
  document.getElementById("barDeleteElBtn").addEventListener("click", () => {
    closeSfbPopover();
    deleteSelected();
  });

  // Bind Element Inspector Controls
  document.getElementById("backToSectionInspBtn").addEventListener("click", () => {
    clearSelection();
    if (state.selectedId) selectSection(state.selectedId);
  });

  function bindNumericTransform(input, key, transform = (v) => v) {
    input.addEventListener("change", () => {
      selectedEls.forEach((id) => {
        const ov = ensureOverride(id);
        if (ov.locked) return;
        ov[key] = transform(Number(input.value) || 0);
        const domEl = getElById(id);
        if (domEl) applyOverrideToDom(domEl, id);
      });
      recordHistory();
    });
  }

  bindNumericTransform(elOffsetX, "x");
  bindNumericTransform(elOffsetY, "y");
  bindNumericTransform(elRotate, "rot");
  bindNumericTransform(elScale, "scale", (v) => Math.min(2, Math.max(0.4, v / 100)));

  document.querySelectorAll(".nudge-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const [dx, dy] = btn.dataset.nudge.split(",").map(Number);
      nudgeSelected(dx, dy);
    });
  });

  function applyColorPropToSelected(prop, value) {
    recordHistory();
    selectedEls.forEach((id) => {
      const ov = ensureOverride(id);
      ov[prop] = value;
      const domEl = getElById(id);
      if (domEl) applyOverrideToDom(domEl, id);
    });
  }

  elTextColor.addEventListener("input", (e) => { applyColorPropToSelected("color", e.target.value); syncFloatBarState(); });
  elTextColor.addEventListener("change", () => recordHistory());

  elBgColor.addEventListener("input", (e) => { applyColorPropToSelected("bg", e.target.value); syncFloatBarState(); });
  elBgColor.addEventListener("change", () => recordHistory());

  elBorderColor?.addEventListener("input", (e) => { applyColorPropToSelected("border", e.target.value); syncFloatBarState(); });
  elBorderColor?.addEventListener("change", () => recordHistory());

  // Swatch Target Switcher (Fill | Text | Border)
  document.querySelectorAll("#swatchTargetGroup .seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#swatchTargetGroup .seg-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeSwatchTarget = btn.dataset.swTarget;
    });
  });

  // 1-Click Quick Color Swatches
  document.querySelectorAll("#elQuickSwatches .q-swatch").forEach((btn) => {
    btn.addEventListener("click", () => {
      const val = btn.dataset.swatch;
      applyColorPropToSelected(activeSwatchTarget, val);
      if (val.startsWith("#")) {
        if (activeSwatchTarget === "color") elTextColor.value = val;
        if (activeSwatchTarget === "bg") elBgColor.value = val;
        if (activeSwatchTarget === "border" && elBorderColor) elBorderColor.value = val;
      }
      syncFloatBarState();
      recordHistory();
    });
  });

  // 1-Click Gradient Fill Swatches
  document.querySelectorAll("#elGradSwatches .g-swatch").forEach((btn) => {
    btn.addEventListener("click", () => {
      applyColorPropToSelected("bg", btn.dataset.grad);
      syncFloatBarState();
      recordHistory();
    });
  });

  document.getElementById("elClearColorsBtn").addEventListener("click", () => {
    selectedEls.forEach((id) => {
      const ov = ensureOverride(id);
      delete ov.color;
      delete ov.bg;
      delete ov.border;
      delete ov.borderWidth;
      delete ov.borderStyle;
      delete ov.radius;
      delete ov.fontSize;
      delete ov.fontFamily;
      delete ov.fontWeight;
      delete ov.italic;
      delete ov.uppercase;
      delete ov.letterSpacing;
      delete ov.align;
      ov.opacity = 100;
      const domEl = getElById(id);
      if (domEl) applyOverrideToDom(domEl, id);
    });
    syncFloatBarState();
    updateElementInspector();
    positionSelectionOverlays();
    recordHistory();
  });

  elFontFamily?.addEventListener("change", (e) => {
    selectedEls.forEach((id) => {
      const ov = ensureOverride(id);
      if (e.target.value) ov.fontFamily = e.target.value;
      else delete ov.fontFamily;
      const domEl = getElById(id);
      if (domEl) applyOverrideToDom(domEl, id);
    });
    recordHistory();
  });

  elFontWeight?.addEventListener("change", (e) => {
    selectedEls.forEach((id) => {
      const ov = ensureOverride(id);
      if (e.target.value) ov.fontWeight = e.target.value;
      else delete ov.fontWeight;
      const domEl = getElById(id);
      if (domEl) applyOverrideToDom(domEl, id);
    });
    recordHistory();
  });

  elItalicBtn?.addEventListener("click", () => {
    const nextVal = !elItalicBtn.classList.contains("active");
    elItalicBtn.classList.toggle("active", nextVal);
    selectedEls.forEach((id) => {
      const ov = ensureOverride(id);
      ov.italic = nextVal;
      const domEl = getElById(id);
      if (domEl) applyOverrideToDom(domEl, id);
    });
    recordHistory();
  });

  elUpperBtn?.addEventListener("click", () => {
    const nextVal = !elUpperBtn.classList.contains("active");
    elUpperBtn.classList.toggle("active", nextVal);
    selectedEls.forEach((id) => {
      const ov = ensureOverride(id);
      ov.uppercase = nextVal;
      const domEl = getElById(id);
      if (domEl) applyOverrideToDom(domEl, id);
    });
    recordHistory();
  });

  elTracking?.addEventListener("input", () => {
    const val = Number(elTracking.value);
    elTrackingVal.textContent = `${(val / 100).toFixed(2)}em`;
    selectedEls.forEach((id) => {
      const ov = ensureOverride(id);
      ov.letterSpacing = val;
      const domEl = getElById(id);
      if (domEl) applyOverrideToDom(domEl, id);
    });
  });
  elTracking?.addEventListener("change", () => recordHistory());

  document.querySelectorAll("[data-el-align]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedEls.forEach((id) => {
        const ov = ensureOverride(id);
        ov.align = btn.dataset.elAlign;
        const domEl = getElById(id);
        if (domEl) applyOverrideToDom(domEl, id);
      });
      recordHistory();
    });
  });

  elOpacity.addEventListener("input", () => {
    elOpacityVal.textContent = `${elOpacity.value}%`;
    selectedEls.forEach((id) => {
      const ov = ensureOverride(id);
      ov.opacity = Number(elOpacity.value);
      const domEl = getElById(id);
      if (domEl) applyOverrideToDom(domEl, id);
    });
    syncFloatBarState();
  });

  elFontSize.addEventListener("input", () => {
    elFontSizeVal.textContent = `${elFontSize.value}px`;
    selectedEls.forEach((id) => {
      const ov = ensureOverride(id);
      ov.fontSize = Number(elFontSize.value);
      const domEl = getElById(id);
      if (domEl) applyOverrideToDom(domEl, id);
    });
  });

  document.getElementById("inspElDupBtn").addEventListener("click", () => duplicateSelected());
  document.getElementById("inspElLockBtn").addEventListener("click", toggleLockSelected);
  document.getElementById("inspElResetBtn").addEventListener("click", resetSelectedTransforms);
  document.getElementById("inspElDeleteBtn").addEventListener("click", deleteSelected);

  document.getElementById("resetAllOffsetsBtn")?.addEventListener("click", () => {
    state.elementOverrides[activeDeviceKey()] = {};
    renderPortfolio();
    recordHistory();
  });

  /* ==========================================================================
     9. KEYBOARD SHORTCUTS & MOBILE TOUCH CONTROLS
     ========================================================================== */

  window.addEventListener("keydown", (e) => {
    const launcherOpen = !document.getElementById("launcherModal")?.hidden;
    if (launcherOpen || state.editMode !== "edit") return;

    const active = document.activeElement;
    const typingInField =
      active && (active.tagName === "INPUT" || active.tagName === "TEXTAREA" || active.isContentEditable);

    if (e.key === "Escape") {
      if (activeSfbPopover) closeSfbPopover();
      else if (inlineEditingEl) exitInlineEditing();
      else clearSelection();
      return;
    }

    if (typingInField) return;

    const mod = e.ctrlKey || e.metaKey;

    if (mod && e.key.toLowerCase() === "z") {
      e.preventDefault();
      if (e.shiftKey) restoreHistory(historyIndex + 1);
      else restoreHistory(historyIndex - 1);
      return;
    }
    if (mod && e.key.toLowerCase() === "y") {
      e.preventDefault();
      restoreHistory(historyIndex + 1);
      return;
    }
    if (mod && e.key.toLowerCase() === "a") {
      e.preventDefault();
      selectedEls = getAllManipulableEls().map((el) => el.dataset.elId);
      refreshSelectionVisuals();
      return;
    }
    if (mod && e.key.toLowerCase() === "d") {
      e.preventDefault();
      duplicateSelected();
      return;
    }
    if (mod && e.key.toLowerCase() === "c") {
      if (selectedEls.length) {
        e.preventDefault();
        clipboardEls = [...selectedEls];
      }
      return;
    }
    if (mod && e.key.toLowerCase() === "v") {
      if (clipboardEls.length) {
        e.preventDefault();
        duplicateSelected(clipboardEls);
      }
      return;
    }
    if (mod && e.key.toLowerCase() === "g") {
      e.preventDefault();
      toggleGroupSelection();
      return;
    }
    if (mod && e.key.toLowerCase() === "l") {
      e.preventDefault();
      toggleLockSelected();
      return;
    }

    if ((e.key === "Delete" || e.key === "Backspace") && selectedEls.length) {
      e.preventDefault();
      deleteSelected();
      return;
    }

    if (selectedEls.length && ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.preventDefault();
      const step = e.shiftKey ? 16 : 2;
      if (e.key === "ArrowUp") nudgeSelected(0, -step);
      if (e.key === "ArrowDown") nudgeSelected(0, step);
      if (e.key === "ArrowLeft") nudgeSelected(-step, 0);
      if (e.key === "ArrowRight") nudgeSelected(step, 0);
    }
  });

  // Touch Multi-Select & Range Toggles (Mobile equivalent of Ctrl+Click & Shift+Click!)
  function syncTouchModeButtons() {
    touchSelectToggleBtn?.classList.toggle("active", touchMultiMode);
    mobMultiBtn?.classList.toggle("active", touchMultiMode);
    mobRangeBtn?.classList.toggle("active", touchRangeMode);
  }

  function toggleTouchMulti() {
    touchMultiMode = !touchMultiMode;
    if (touchMultiMode) touchRangeMode = false;
    syncTouchModeButtons();
  }

  function toggleTouchRange() {
    touchRangeMode = !touchRangeMode;
    if (touchRangeMode) touchMultiMode = false;
    syncTouchModeButtons();
  }

  touchSelectToggleBtn?.addEventListener("click", toggleTouchMulti);
  mobMultiBtn?.addEventListener("click", toggleTouchMulti);
  mobRangeBtn?.addEventListener("click", toggleTouchRange);

  // Mobile Bottom Dock Slide-Over Drawers
  function closeMobileDrawers() {
    leftPanel?.classList.remove("mob-open");
    rightPanel?.classList.remove("mob-open");
  }

  document.querySelectorAll("[data-mob-drawer]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.mobDrawer;
      const alreadyOpen = leftPanel.classList.contains("mob-open");
      rightPanel.classList.remove("mob-open");
      switchDrawerPanel(target);
      if (alreadyOpen && btn.classList.contains("active")) {
        leftPanel.classList.remove("mob-open");
        btn.classList.remove("active");
      } else {
        leftPanel.classList.add("mob-open");
        document.querySelectorAll("[data-mob-drawer]").forEach((b) => b.classList.toggle("active", b === btn));
      }
    });
  });

  mobInspectorBtn?.addEventListener("click", () => {
    leftPanel.classList.remove("mob-open");
    rightPanel.classList.toggle("mob-open");
  });

  // Shortcuts Cheat Sheet Modal
  const shortcutsModal = document.getElementById("shortcutsModal");
  document.getElementById("shortcutsBtn")?.addEventListener("click", () => (shortcutsModal.hidden = false));
  document.getElementById("closeShortcutsBtn")?.addEventListener("click", () => (shortcutsModal.hidden = true));

  /* ==========================================================================
     10. RESPONSIVE EXPORT CSS (EXPORTS BOTH DESKTOP & MOBILE LAYOUT OVERRIDES!)
     ========================================================================== */

  function serializeOverrideRules(map) {
    return Object.entries(map || {})
      .map(([id, ov]) => {
        const decls = [];
        const x = ov.x || 0;
        const y = ov.y || 0;
        const rot = ov.rot || 0;
        const sc = ov.scale != null ? ov.scale : 1;
        const sx = sc * (ov.flipX ? -1 : 1);
        const sy = sc * (ov.flipY ? -1 : 1);
        const op = ov.opacity != null ? ov.opacity / 100 : 1;

        const hasAnim = Boolean(ov.anim && ov.anim.name && ov.anim.name !== "none");
        if (x) decls.push(`--el-x:${x}px`);
        if (y) decls.push(`--el-y:${y}px`);
        if (rot) decls.push(`--el-rot:${rot}deg`);
        if (sx !== 1) decls.push(`--el-sx:${sx}`);
        if (sy !== 1) decls.push(`--el-sy:${sy}`);
        if (op !== 1) decls.push(`--el-op:${op}`);
        if (x || y || rot || sx !== 1 || sy !== 1) {
          decls.push(`transform:translate(${x}px,${y}px) rotate(${rot}deg) scale(${sx},${sy})${hasAnim ? "" : "!important"}`);
        }
        if (ov.z != null) decls.push(`z-index:${ov.z}!important`);
        if (ov.color) decls.push(`--el-custom-text:${ov.color};color:${ov.color}!important`);
        if (ov.bg) decls.push(`--el-custom-bg:${ov.bg};background:${ov.bg}!important`);
        if (ov.border) decls.push(`--el-custom-border:${ov.border};border-color:${ov.border}!important;border-style:${ov.borderStyle || "solid"};border-width:${ov.borderWidth || 1.5}px`);
        if (ov.borderWidth != null && ov.borderWidth > 0) decls.push(`--el-custom-border-width:${ov.borderWidth}px;--el-custom-border-style:${ov.borderStyle || "solid"};border-width:${ov.borderWidth}px!important;border-style:${ov.borderStyle || "solid"}!important`);
        if (ov.radius != null) decls.push(`--el-custom-radius:${ov.radius}px;border-radius:${ov.radius}px!important`);
        if (ov.opacity != null && ov.opacity !== 100) decls.push(`opacity:${op}${hasAnim ? "" : "!important"}`);
        if (ov.fontSize) decls.push(`font-size:${ov.fontSize}px!important`);
        if (ov.fontFamily) decls.push(`--el-custom-font:${ov.fontFamily};font-family:${ov.fontFamily}!important`);
        if (ov.fontWeight) decls.push(`--el-custom-weight:${ov.fontWeight};font-weight:${ov.fontWeight}!important`);
        if (ov.italic) decls.push(`font-style:italic!important`);
        if (ov.uppercase) decls.push(`text-transform:uppercase!important`);
        if (ov.letterSpacing != null) decls.push(`letter-spacing:${ov.letterSpacing / 100}em!important`);
        if (ov.align) decls.push(`text-align:${ov.align}!important`);
        if (hasAnim) {
          decls.push(`--el-anim-dur:${ov.anim.duration != null ? ov.anim.duration : 0.7}s`);
          decls.push(`--el-anim-delay:${ov.anim.delay != null ? ov.anim.delay : 0}s`);
          decls.push(`--el-anim-ease:${ov.anim.easing || "cubic-bezier(0.22, 1, 0.36, 1)"}`);
        }
        if (ov.hidden) decls.push(`display:none!important`);
        return decls.length ? `.pf-canvas [data-el-id="${id}"]{${decls.join(";")}}` : "";
      })
      .filter(Boolean)
      .join("\n");
  }

  function buildExportOverridesCss() {
    const deskRules = serializeOverrideRules(state.elementOverrides.desktop);
    const mobRules = serializeOverrideRules(state.elementOverrides.mobile);
    return `
@media (min-width: 769px) { ${deskRules} }
@media (max-width: 768px) { ${mobRules} }
`;
  }

  /* ==========================================================================
     11. WIRE HOOKS INTO STUDIO ENGINE & HYDRATE INITIAL PAGE
     ========================================================================== */

  studio.afterRender = tagAndHydrateElements;
  studio.clearSelection = clearSelection;
  studio.recordHistory = recordHistory;
  studio.buildExportOverridesCss = buildExportOverridesCss;
  studio.addFreeElement = addFreeElement;
  studio.replayAllAnimations = replayAllAnimations;
  studio.undo = () => {
    if (historyIndex > 0) {
      restoreHistory(historyIndex - 1);
      return true;
    }
    return false;
  };
  studio.redo = () => {
    if (historyIndex < historyStack.length - 1) {
      restoreHistory(historyIndex + 1);
      return true;
    }
    return false;
  };
  studio.getSelectedElementIds = () => [...selectedEls];

  renderAnimationPresets();
  tagAndHydrateElements();
  recordHistory();
})();
