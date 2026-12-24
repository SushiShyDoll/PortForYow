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
  const inlineColorBar = document.getElementById("inlineColorBar");
  const inlineSelColorInput = document.getElementById("inlineSelColorInput");
  const inlineSelColorBarPreview = document.getElementById("inlineSelColorBarPreview");
  const inlineSelColorClearBtn = document.getElementById("inlineSelColorClearBtn");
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
  const inspGroupText = document.getElementById("inspGroupText");
  const elTextColorBar = document.getElementById("elTextColorBar");
  const elTextColorTitle = document.getElementById("elTextColorTitle");
  const elTextColorHex = document.getElementById("elTextColorHex");
  const elBgColorDot = document.getElementById("elBgColorDot");
  const elBgColorHex = document.getElementById("elBgColorHex");
  const elBorderColorRing = document.getElementById("elBorderColorRing");
  const elBorderColorHex = document.getElementById("elBorderColorHex");
  let lastInspPrimaryId = null;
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
  let activeTextSelection = null; // { el, start, end } for partial word/sentence coloring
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
      richTextMap: state.richTextMap || {},
      inlineTextMap: state.inlineTextMap || {},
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
    state.richTextMap = data.richTextMap || {};
    state.inlineTextMap = data.inlineTextMap || {};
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
     3A. APP & SOCIAL ICONS CATALOG (LEFT PANEL, RIGHT INSPECTOR & LINK MODAL)
     ========================================================================== */

  const APP_ICONS = {
    facebook: {
      name: "Facebook",
      cat: "social",
      brand: "#1877F2",
      placeholder: "https://facebook.com/yourname",
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z"/></svg>',
    },
    instagram: {
      name: "Instagram",
      cat: "social",
      brand: "#E4405F",
      placeholder: "https://instagram.com/yourhandle",
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>',
    },
    github: {
      name: "GitHub",
      cat: "dev",
      brand: "#181717",
      placeholder: "https://github.com/yourhandle",
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.08 11.08 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.13 0 1.54-.01 2.78-.01 3.16 0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z"/></svg>',
    },
    gmail: {
      name: "Gmail",
      cat: "contact",
      brand: "#EA4335",
      placeholder: "hello@yourdomain.com",
      isEmail: true,
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4.25-8 5-8-5V6l8 5 8-5v2.25z"/></svg>',
    },
    reddit: {
      name: "Reddit",
      cat: "social",
      brand: "#FF4500",
      placeholder: "https://reddit.com/u/yourhandle",
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5.8 11.33c.02.16.03.33.03.5 0 2.55-2.97 4.62-6.63 4.62-3.66 0-6.63-2.07-6.63-4.62 0-.17.01-.34.04-.5a1.5 1.5 0 0 1-.86-1.35 1.51 1.51 0 0 1 2.55-1.1c1.05-.75 2.48-1.23 4.07-1.28l.85-3.98a.46.46 0 0 1 .55-.35l2.77.59a1.12 1.12 0 1 1-.16.75l-2.36-.5-.72 3.4c1.54.07 2.93.54 3.96 1.28a1.51 1.51 0 0 1 2.55 1.1c0 .59-.35 1.1-.86 1.35zM9.25 12.25a1.13 1.13 0 1 0 0 2.25 1.13 1.13 0 0 0 0-2.25zm5.5 0a1.13 1.13 0 1 0 0 2.25 1.13 1.13 0 0 0 0-2.25zm-5.22 3.6c-.18-.17-.18-.45 0-.62.17-.18.45-.18.62 0 .64.63 1.85.68 1.85.68s1.21-.05 1.85-.68a.44.44 0 0 1 .62.62c-.86.86-2.33.94-2.47.94-.14 0-1.61-.08-2.47-.94z"/></svg>',
    },
    linkedin: {
      name: "LinkedIn",
      cat: "social",
      brand: "#0A66C2",
      placeholder: "https://linkedin.com/in/yourname",
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>',
    },
    x: {
      name: "X (Twitter)",
      cat: "social",
      brand: "#0F1419",
      placeholder: "https://x.com/yourhandle",
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>',
    },
    youtube: {
      name: "YouTube",
      cat: "social",
      brand: "#FF0000",
      placeholder: "https://youtube.com/@yourchannel",
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.38.55A3.02 3.02 0 0 0 .5 6.19 31.6 31.6 0 0 0 0 12a31.6 31.6 0 0 0 .5 5.81 3.02 3.02 0 0 0 2.12 2.14c1.88.55 9.38.55 9.38.55s7.5 0 9.38-.55a3.02 3.02 0 0 0 2.12-2.14A31.6 31.6 0 0 0 24 12a31.6 31.6 0 0 0-.5-5.81zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z"/></svg>',
    },
    tiktok: {
      name: "TikTok",
      cat: "social",
      brand: "#111111",
      placeholder: "https://tiktok.com/@yourhandle",
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15.2 6.34 6.34 0 0 0 9.49 21.54a6.34 6.34 0 0 0 6.34-6.34V8.76a8.18 8.18 0 0 0 4.76 1.52V6.83a4.84 4.84 0 0 1-1-.14z"/></svg>',
    },
    discord: {
      name: "Discord",
      cat: "social",
      brand: "#5865F2",
      placeholder: "https://discord.gg/yourinvite",
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.74 19.74 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.1 13.1 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.3 12.3 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.84 19.84 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.06.06 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/></svg>',
    },
    dribbble: {
      name: "Dribbble",
      cat: "creative",
      brand: "#EA4C89",
      placeholder: "https://dribbble.com/yourhandle",
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.6 4.61a8.24 8.24 0 0 1 1.85 5.15c-.27-.05-2.97-.61-5.69-.26-.06-.14-.12-.28-.19-.43-.17-.4-.36-.8-.55-1.19 2.98-1.22 4.35-2.98 4.58-3.27zM12 3.74c2.1 0 4.02.79 5.47 2.08-.18.25-1.42 1.88-4.26 2.95-1.31-2.4-2.76-4.37-2.99-4.67.57-.23 1.17-.36 1.78-.36zm-3.66 1.04c.21.28 1.63 2.26 2.95 4.61-3.73.99-7.01.97-7.37.96a8.29 8.29 0 0 1 4.42-5.57zM3.73 12.01v-.25c.35.01 4.24.06 8.24-1.14.23.45.45.91.65 1.37-.1.03-.21.06-.31.09-4.14 1.34-6.34 4.99-6.52 5.3a8.24 8.24 0 0 1-2.06-5.37zm8.27 8.25a8.2 8.2 0 0 1-5.05-1.74c.14-.28 1.82-3.48 6.46-5.09.02-.01.04-.01.06-.02 1.15 2.99 1.63 5.51 1.76 6.23a8.24 8.24 0 0 1-3.23.62zm4.82-1.34c-.11-.65-.54-3.04-1.61-5.88 2.52-.4 4.72.25 4.99.34a8.28 8.28 0 0 1-3.38 5.54z"/></svg>',
    },
    behance: {
      name: "Behance",
      cat: "creative",
      brand: "#1769FF",
      placeholder: "https://behance.net/yourhandle",
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8.84 10.89c1.24-.56 1.94-1.52 1.94-2.85 0-2.18-1.63-3.29-4.18-3.29H2v13.5h5.04c2.85 0 4.61-1.37 4.61-3.95 0-1.65-.83-2.96-2.81-3.41zM4.6 7h1.9c1.05 0 1.72.42 1.72 1.35 0 .97-.69 1.44-1.65 1.44H4.6V7zm2.16 9H4.6v-3.5h2.25c1.19 0 2.02.49 2.02 1.75 0 1.31-.89 1.75-2.11 1.75zm11.79-9.25h-5.3V5.25h5.3v1.5zm-2.55 1.4c-3.05 0-5.1 2.27-5.1 5.23 0 3.09 2.01 5.12 5.23 5.12 2.27 0 3.96-1.01 4.67-2.93h-2.54c-.34.67-1.08 1.04-2.02 1.04-1.46 0-2.46-.83-2.61-2.36h7.39c.07-.37.1-.76.1-1.15 0-2.96-1.85-4.95-5.12-4.95zm-2.34 4.18c.18-1.36 1.03-2.19 2.34-2.19 1.34 0 2.15.83 2.28 2.19h-4.62z"/></svg>',
    },
    figma: {
      name: "Figma",
      cat: "creative",
      brand: "#A259FF",
      placeholder: "https://figma.com/@yourhandle",
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8.5 2A3.5 3.5 0 0 0 5 5.5 3.5 3.5 0 0 0 8.5 9H12V2H8.5zm0 7A3.5 3.5 0 0 0 5 12.5 3.5 3.5 0 0 0 8.5 16H12V9H8.5zm0 7A3.5 3.5 0 0 0 5 19.5 3.5 3.5 0 0 0 8.5 23a3.5 3.5 0 0 0 3.5-3.5V16H8.5zM12 2v7h3.5A3.5 3.5 0 0 0 19 5.5 3.5 3.5 0 0 0 15.5 2H12zm3.5 7A3.5 3.5 0 1 0 19 12.5 3.5 3.5 0 0 0 15.5 9z"/></svg>',
    },
    spotify: {
      name: "Spotify",
      cat: "creative",
      brand: "#1DB954",
      placeholder: "https://open.spotify.com/user/yourhandle",
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.58 14.42a.62.62 0 0 1-.86.2c-2.35-1.44-5.31-1.76-8.8-.96a.62.62 0 1 1-.28-1.21c3.82-.87 7.09-.5 9.74 1.11.29.18.38.57.2.86zm1.22-2.72a.78.78 0 0 1-1.07.26c-2.69-1.65-6.79-2.13-9.97-1.16a.78.78 0 1 1-.45-1.49c3.63-1.1 8.15-.57 11.23 1.32.37.23.48.71.26 1.07zm.11-2.83C14.68 8.95 9.37 8.78 6.29 9.71a.94.94 0 0 1-.54-1.8c3.54-1.07 9.41-.87 13.11 1.33a.94.94 0 0 1-.95 1.63z"/></svg>',
    },
    twitch: {
      name: "Twitch",
      cat: "creative",
      brand: "#9146FF",
      placeholder: "https://twitch.tv/yourhandle",
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4.265 3 3 6.236v13.223h4.502V22l2.531-2.541h3.8L19 14.294V3H4.265zm13.229 10.553-2.531 2.532h-4.501l-2.25 2.25v-2.25H5.25V4.5h12.244v9.053zM14.7 7.5h1.5v4.5h-1.5V7.5zm-4.125 0h1.5v4.5h-1.5V7.5z"/></svg>',
    },
    whatsapp: {
      name: "WhatsApp",
      cat: "contact",
      brand: "#25D366",
      placeholder: "https://wa.me/1234567890",
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2a9.94 9.94 0 0 0-8.6 14.9L2 22l5.26-1.38A9.94 9.94 0 1 0 12.04 2zm0 18.2a8.26 8.26 0 0 1-4.21-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.26 8.26 0 1 1 7.0 3.86zm4.53-6.18c-.25-.12-1.47-.72-1.7-.81-.23-.08-.39-.12-.56.13-.16.25-.64.8-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.24-.74-.66-1.24-1.47-1.39-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.13-.15.17-.25.25-.41.08-.17.04-.31-.02-.44-.06-.12-.56-1.35-.77-1.84-.2-.48-.41-.42-.56-.42h-.48c-.17 0-.43.06-.66.31-.23.25-.87.85-.87 2.07s.89 2.4 1.01 2.57c.13.17 1.75 2.67 4.24 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.08.15-1.18-.07-.1-.23-.17-.48-.29z"/></svg>',
    },
    telegram: {
      name: "Telegram",
      cat: "contact",
      brand: "#26A5E4",
      placeholder: "https://t.me/yourhandle",
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.9 4.2c.24-.97-.65-1.76-1.58-1.4L2.76 9.57c-.96.37-.92 1.74.06 2.05l4.47 1.4 1.72 5.4c.23.72 1.15.92 1.66.36l2.44-2.66 4.78 3.51c.73.54 1.78.14 1.98-.75L21.9 4.2zm-12.1 8.53 8.18-5.15c.2-.13.42.14.25.31l-6.64 6.2c-.23.21-.38.5-.42.81l-.27 2.02c-.04.27-.42.3-.5.04l-.95-3.13c-.12-.39.02-.83.35-1.1z"/></svg>',
    },
    threads: {
      name: "Threads",
      cat: "social",
      brand: "#101010",
      placeholder: "https://threads.net/@yourhandle",
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.85 13.85 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.847c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221z"/></svg>',
    },
    pinterest: {
      name: "Pinterest",
      cat: "creative",
      brand: "#E60023",
      placeholder: "https://pinterest.com/yourhandle",
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.017 2C6.486 2 2 6.486 2 12.017c0 4.242 2.636 7.868 6.357 9.327-.088-.792-.167-2.008.035-2.873.182-.781 1.175-4.978 1.175-4.978s-.3-.6-.3-1.487c0-1.392.807-2.432 1.812-2.432.854 0 1.267.641 1.267 1.41 0 .859-.547 2.143-.829 3.333-.236.996.5 1.808 1.482 1.808 1.779 0 3.146-1.876 3.146-4.584 0-2.397-1.722-4.073-4.181-4.073-2.848 0-4.52 2.136-4.52 4.345 0 .861.331 1.784.745 2.285a.3.3 0 0 1 .069.288c-.076.316-.245.996-.278 1.135-.044.183-.145.222-.335.134-1.251-.582-2.033-2.411-2.033-3.88 0-3.159 2.295-6.06 6.617-6.06 3.474 0 6.174 2.476 6.174 5.785 0 3.452-2.176 6.23-5.197 6.23-1.015 0-1.969-.527-2.295-1.15l-.624 2.38c-.226.87-.836 1.96-1.245 2.625.938.29 1.933.446 2.966.446 5.531 0 10.017-4.486 10.017-10.017C22.034 6.486 17.548 2 12.017 2z"/></svg>',
    },
    medium: {
      name: "Medium",
      cat: "creative",
      brand: "#000000",
      placeholder: "https://medium.com/@yourhandle",
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.54 12a6.8 6.8 0 0 1-6.77 6.82A6.8 6.8 0 0 1 0 12a6.8 6.8 0 0 1 6.77-6.82A6.8 6.8 0 0 1 13.54 12zm7.42 0c0 3.54-1.51 6.42-3.38 6.42-1.87 0-3.39-2.88-3.39-6.42s1.52-6.42 3.39-6.42 3.38 2.88 3.38 6.42zM24 12c0 3.17-.53 5.75-1.19 5.75-.66 0-1.19-2.58-1.19-5.75s.53-5.75 1.19-5.75C23.47 6.25 24 8.83 24 12z"/></svg>',
    },
    gitlab: {
      name: "GitLab",
      cat: "dev",
      brand: "#FC6D26",
      placeholder: "https://gitlab.com/yourhandle",
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m22.65 14.39-1.27-3.9L18.85 2.7a.55.55 0 0 0-1.05 0l-2.52 7.79H8.72L6.2 2.7a.55.55 0 0 0-1.05 0L2.62 10.49l-1.27 3.9a.89.89 0 0 0 .32 1L12 22.89l10.33-7.5a.89.89 0 0 0 .32-1z"/></svg>',
    },
    codepen: {
      name: "CodePen",
      cat: "dev",
      brand: "#1E1F26",
      placeholder: "https://codepen.io/yourhandle",
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 22 8.5 22 15.5 12 22 2 15.5 2 8.5 12 2"/><line x1="12" y1="22" x2="12" y2="15.5"/><polyline points="22 8.5 12 15.5 2 8.5"/><polyline points="2 15.5 12 8.5 22 15.5"/><line x1="12" y1="2" x2="12" y2="8.5"/></svg>',
    },
    stackoverflow: {
      name: "Stack Overflow",
      cat: "dev",
      brand: "#F48024",
      placeholder: "https://stackoverflow.com/users/yourid",
      svg: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.36 20.2v-5.38h1.79V22H3v-7.18h1.8v5.38h12.56zM6.77 14.32l.37-1.76 8.79 1.85-.37 1.76-8.79-1.85zm1.16-4.21.76-1.61 8.14 3.78-.76 1.62-8.14-3.79zm2.26-3.99 1.15-1.38 6.9 5.76-1.15 1.37-6.9-5.75zm4.45-4.25L20 9.08l-1.44 1.07-5.36-7.21 1.44-1.07zM6.59 18.41v-1.8h8.98v1.8H6.59z"/></svg>',
    },
    website: {
      name: "Website",
      cat: "contact",
      brand: "#2563EB",
      placeholder: "https://yourwebsite.com",
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
    },
  };

  let iconSearchQuery = "";
  let iconActiveCat = "all";
  let iconDefaultStyle = "circle";
  let activeLinkModalFreeId = null;

  const iconSearchInput = document.getElementById("iconSearchInput");
  const iconCatalogGrid = document.getElementById("iconCatalogGrid");
  const elIconSection = document.getElementById("elIconSection");
  const inspIconOpenLinkModalBtn = document.getElementById("inspIconOpenLinkModalBtn");
  const inspIconAppSelect = document.getElementById("inspIconAppSelect");
  const inspIconUrl = document.getElementById("inspIconUrl");
  const inspIconTestLink = document.getElementById("inspIconTestLink");
  const inspIconNewTab = document.getElementById("inspIconNewTab");
  const inspIconShapeGroup = document.getElementById("inspIconShapeGroup");
  const inspIconSize = document.getElementById("inspIconSize");
  const inspIconSizeVal = document.getElementById("inspIconSizeVal");
  const inspIconBrandColorBtn = document.getElementById("inspIconBrandColorBtn");
  const inspIconMonoColorBtn = document.getElementById("inspIconMonoColorBtn");
  const inspIconColor = document.getElementById("inspIconColor");
  const inspIconBg = document.getElementById("inspIconBg");
  const inspIconShowLabel = document.getElementById("inspIconShowLabel");
  const inspIconLabelInput = document.getElementById("inspIconLabelInput");

  const iconLinkModal = document.getElementById("iconLinkModal");
  const closeIconLinkModalBtn = document.getElementById("closeIconLinkModalBtn");
  const iconLinkPreviewGlyph = document.getElementById("iconLinkPreviewGlyph");
  const iconLinkModalTitle = document.getElementById("iconLinkModalTitle");
  const iconLinkForm = document.getElementById("iconLinkForm");
  const iconLinkUrlInput = document.getElementById("iconLinkUrlInput");
  const iconLinkHint = document.getElementById("iconLinkHint");
  const iconLinkLabelInput = document.getElementById("iconLinkLabelInput");
  const iconLinkNewTabInput = document.getElementById("iconLinkNewTabInput");
  const clearIconLinkBtn = document.getElementById("clearIconLinkBtn");

  function getAppIconMeta(appKey) {
    return APP_ICONS[appKey] || APP_ICONS.website;
  }

  function normalizeUserUrl(raw, appKey) {
    const val = String(raw || "").trim();
    if (!val) return "";
    const meta = getAppIconMeta(appKey);
    if (/^(https?:\/\/|mailto:|tel:|#|\/)/i.test(val)) return val;
    if (meta.isEmail || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
      return `mailto:${val.replace(/^mailto:/i, "")}`;
    }
    return `https://${val}`;
  }

  function getSelectedIconFreeItem() {
    if (selectedEls.length !== 1) return null;
    const item = state.freeElements.find((f) => f.id === selectedEls[0]);
    return item && item.kind === "icon" ? item : null;
  }

  function buildIconInnerHtml(item) {
    const d = item.data || {};
    const meta = getAppIconMeta(d.app);
    const shape = d.shape || "circle";
    const size = Math.max(24, Math.min(96, parseInt(d.size, 10) || 48));
    const showLabel = Boolean(d.showLabel) || shape === "pill";
    const labelText = (d.label || meta.name).trim();
    const bg = d.bg || meta.brand;
    const fg = d.fg || (shape === "bare" ? meta.brand : "#FFFFFF");
    const safeUrl = normalizeUserUrl(d.url, d.app);
    const classes = ["pf-app-icon-link"];
    if (shape === "rounded") classes.push("shape-rounded");
    else if (shape === "pill") classes.push("shape-pill");
    else if (shape === "bare") classes.push("shape-bare");
    if (showLabel && labelText) classes.push("has-label");

    const hrefAttr = safeUrl ? `href="${escapeHtml(safeUrl)}"` : "";
    const targetAttr = safeUrl && d.newTab !== false && !safeUrl.startsWith("mailto:") ? 'target="_blank" rel="noopener noreferrer"' : "";
    const titleAttr = safeUrl
      ? `${meta.name} — ${safeUrl} (Double-click to edit link)`
      : `${meta.name} — Double-click to add link`;

    return `
      <a class="${classes.join(" ")}" ${hrefAttr} ${targetAttr}
         title="${escapeHtml(titleAttr)}"
         style="--icon-box-size:${size}px;--icon-bg:${escapeHtml(bg)};--icon-fg:${escapeHtml(fg)}">
        ${meta.svg}
        ${showLabel && labelText ? `<span class="pf-app-icon-label">${escapeHtml(labelText)}</span>` : ""}
      </a>
      ${safeUrl ? `<span class="icon-linked-badge" title="Linked to ${escapeHtml(safeUrl)}">🔗</span>` : ""}
    `;
  }

  function updateIconElementDom(item) {
    if (!item) return;
    const domEl = freeLayer.querySelector(`[data-free-id="${item.id}"]`);
    if (!domEl) return;
    const meta = getAppIconMeta(item.data?.app);
    domEl.dataset.elLabel = `${meta.name} Icon`;
    // Preserve resize handle if selected
    const handle = domEl.querySelector(".el-handle");
    domEl.innerHTML = buildIconInnerHtml(item);
    if (handle) domEl.appendChild(handle);
    positionSelectionOverlays();
  }

  function addAppIconElement(appKey, customPos = null) {
    const meta = getAppIconMeta(appKey);
    const shape = iconDefaultStyle || "circle";
    const isBare = shape === "bare";
    const isPill = shape === "pill";
    const props = {
      data: {
        app: appKey,
        url: "",
        newTab: true,
        shape,
        size: 48,
        fg: isBare ? meta.brand : "#FFFFFF",
        bg: meta.brand,
        showLabel: isPill,
        label: meta.name,
      },
    };
    if (customPos) props.pos = customPos;
    const item = addFreeElement("icon", props);
    closeMobileDrawers();
    return item;
  }

  let suppressDrawerClickUntil = 0;

  function copyCanvasThemeVarsTo(el) {
    if (!el || !pfCanvas) return;
    const cs = window.getComputedStyle(pfCanvas);
    [
      "--pf-bg",
      "--pf-surface",
      "--pf-text",
      "--pf-muted",
      "--pf-accent",
      "--pf-on-accent",
      "--pf-border",
      "--pf-radius",
      "--pf-font-body",
      "--pf-font-heading",
      "--pf-font-serif",
    ].forEach((prop) => {
      const val = pfCanvas.style.getPropertyValue(prop) || cs.getPropertyValue(prop);
      if (val) el.style.setProperty(prop, val.trim());
    });
  }

  function buildFreeElementPreview(kind, customData = {}) {
    const d = { ...(getFreeElementDefaults(kind) || {}), ...(customData || {}) };
    const el = document.createElement("div");
    el.className = `free-el free-el-${kind} is-drop-preview`;
    el.setAttribute("aria-hidden", "true");

    if (kind === "text") {
      el.innerHTML = `<span>${escapeHtml(d.text)}</span>`;
    } else if (kind === "button") {
      el.innerHTML = `<span>${escapeHtml(d.text)}</span>`;
    } else if (kind === "card") {
      el.innerHTML = `<h4>${escapeHtml(d.title)}</h4><p>${escapeHtml(d.body)}</p>`;
    } else if (kind === "badge") {
      el.innerHTML = `<i class="pf-avail-dot"></i><span>${escapeHtml(d.text)}</span>`;
    } else if (kind === "image") {
      el.innerHTML = d.image
        ? `<img src="${d.image}" alt="" />`
        : `<span>${escapeHtml(d.caption)}</span>`;
    } else if (kind === "divider") {
      el.innerHTML = `<span>${escapeHtml(d.text)}</span>`;
    } else if (kind === "icon") {
      el.innerHTML = buildIconInnerHtml({ data: d });
    }
    return el;
  }

  function bindDrawerComponentDrag(btn, { label, badgeBg, badgeHtml, buildPreviewEl, onDropAtPos }) {
    btn.addEventListener("pointerdown", (e) => {
      if (e.button > 0) return;
      const startX = e.clientX;
      const startY = e.clientY;
      let dragging = false;
      let ghost = null;
      let canvasPreview = null;
      let dropBadge = null;

      const computeDropPos = (clientX, clientY) => {
        const cr = pfCanvas.getBoundingClientRect();
        const pw = canvasPreview?.offsetWidth || 140;
        const ph = canvasPreview?.offsetHeight || 48;
        const rawX = Math.round(clientX - cr.left - pw / 2);
        const rawY = Math.round(clientY - cr.top - ph / 2);
        const maxX = Math.max(12, Math.round(cr.width - pw - 12));
        const x = Math.max(12, Math.min(maxX, rawX));
        const y = Math.max(12, rawY);
        const dev = activeDeviceKey();
        return dev === "mobile"
          ? { desktop: { x, y }, mobile: { x, y } }
          : { desktop: { x, y }, mobile: { x: Math.min(x, 220), y } };
      };

      const cleanup = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
        if (ghost) {
          ghost.remove();
          ghost = null;
        }
        if (canvasPreview) {
          canvasPreview.remove();
          canvasPreview = null;
        }
        dropBadge = null;
        pfCanvas.classList.remove("is-comp-drop-ready");
      };

      const onMove = (ev) => {
        const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
        if (!dragging && dist < 6) return;
        if (!dragging) {
          dragging = true;
          if (typeof buildPreviewEl === "function") {
            // 1. Live 1:1 preview inside the canvas (inherits exact canvas theme & fonts)
            canvasPreview = buildPreviewEl();
            canvasPreview.hidden = true;
            dropBadge = document.createElement("span");
            dropBadge.className = "drop-preview-tag";
            dropBadge.textContent = label || "Drop to place";
            canvasPreview.appendChild(dropBadge);
            freeLayer.appendChild(canvasPreview);

            // 2. Floating miniature preview while still dragging over the drawer
            ghost = document.createElement("div");
            ghost.className = "comp-drag-ghost is-preview-ghost";
            copyCanvasThemeVarsTo(ghost);
            const miniWrap = document.createElement("div");
            miniWrap.className = "comp-preview-mini";
            const miniNode = buildPreviewEl();
            miniNode.classList.remove("is-drop-preview");
            miniNode.style.position = "relative";
            miniNode.style.left = "0";
            miniNode.style.top = "0";
            miniWrap.appendChild(miniNode);
            ghost.appendChild(miniWrap);
            const cap = document.createElement("span");
            cap.className = "comp-preview-caption";
            cap.textContent = label;
            ghost.appendChild(cap);
            document.body.appendChild(ghost);
          } else {
            ghost = document.createElement("div");
            ghost.className = "comp-drag-ghost";
            ghost.innerHTML = `${badgeHtml ? `<span class="comp-ghost-badge" style="background:${escapeHtml(badgeBg || "#4E7276")}">${badgeHtml}</span>` : ""}<span>${escapeHtml(label)}</span>`;
            document.body.appendChild(ghost);
          }
        }

        // Smooth viewport auto-scroll while dragging near top/bottom edge
        const vpEl = document.getElementById("canvasViewport");
        if (vpEl) {
          const vr = vpEl.getBoundingClientRect();
          if (ev.clientX >= vr.left && ev.clientX <= vr.right) {
            if (ev.clientY < vr.top + 56) vpEl.scrollTop -= 14;
            else if (ev.clientY > vr.bottom - 56) vpEl.scrollTop += 14;
          }
        }

        ghost.style.left = `${ev.clientX}px`;
        ghost.style.top = `${ev.clientY}px`;

        const cr = pfCanvas.getBoundingClientRect();
        const vp = vpEl?.getBoundingClientRect();
        const overCanvas = ev.clientX >= cr.left && ev.clientX <= cr.right && ev.clientY >= cr.top && ev.clientY <= cr.bottom;
        const overViewport = Boolean(vp && ev.clientX >= vp.left && ev.clientX <= vp.right && ev.clientY >= vp.top && ev.clientY <= vp.bottom);
        const showLivePreview = overCanvas || overViewport;

        pfCanvas.classList.toggle("is-comp-drop-ready", showLivePreview);

        if (canvasPreview) {
          if (showLivePreview) {
            canvasPreview.hidden = false;
            const pos = computeDropPos(ev.clientX, ev.clientY);
            const activePos = pos[activeDeviceKey()] || pos.desktop;
            canvasPreview.style.left = `${activePos.x}px`;
            canvasPreview.style.top = `${activePos.y}px`;
            if (dropBadge) {
              dropBadge.textContent = `Drop • ${activePos.x}, ${activePos.y}`;
            }
            ghost.style.visibility = "hidden";
            ghost.style.opacity = "0";
          } else {
            canvasPreview.hidden = true;
            ghost.style.visibility = "visible";
            ghost.style.opacity = "1";
          }
        }
      };

      const onUp = (ev) => {
        const wasDragging = dragging;
        if (!wasDragging) {
          cleanup();
          return;
        }
        suppressDrawerClickUntil = Date.now() + 350;

        const cr = pfCanvas.getBoundingClientRect();
        const vp = document.getElementById("canvasViewport")?.getBoundingClientRect();
        const inCanvas = ev.clientX >= cr.left && ev.clientX <= cr.right && ev.clientY >= cr.top && ev.clientY <= cr.bottom;
        const inViewport = vp && ev.clientX >= vp.left && ev.clientX <= vp.right && ev.clientY >= vp.top && ev.clientY <= vp.bottom;

        const pos = (inCanvas || inViewport) ? computeDropPos(ev.clientX, ev.clientY) : null;
        cleanup();
        if (!pos) return;
        onDropAtPos(pos);
      };

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    });
  }

  function renderIconCatalog() {
    if (!iconCatalogGrid) return;
    const q = iconSearchQuery.trim().toLowerCase();
    const entries = Object.entries(APP_ICONS).filter(([key, meta]) => {
      if (iconActiveCat !== "all" && meta.cat !== iconActiveCat) return false;
      if (q && !meta.name.toLowerCase().includes(q) && !key.includes(q)) return false;
      return true;
    });

    if (!entries.length) {
      iconCatalogGrid.innerHTML = `<div style="grid-column:1/-1;text-align:center;font-size:0.78rem;color:var(--ui-muted);padding:18px 8px">No matching icons found.</div>`;
      return;
    }

    iconCatalogGrid.innerHTML = entries
      .map(
        ([key, meta]) => `
        <button type="button" class="icon-pick-btn" data-add-app-icon="${key}" title="Click or drag ${escapeHtml(meta.name)} icon onto canvas">
          <span class="icon-pick-glyph" style="background:${meta.brand}">${meta.svg}</span>
          <span>${escapeHtml(meta.name)}</span>
        </button>`
      )
      .join("");

    iconCatalogGrid.querySelectorAll("[data-add-app-icon]").forEach((btn) => {
      const appKey = btn.dataset.addAppIcon;
      const meta = getAppIconMeta(appKey);
      btn.addEventListener("click", () => {
        if (Date.now() < suppressDrawerClickUntil) return;
        addAppIconElement(appKey);
      });
      bindDrawerComponentDrag(btn, {
        label: `Drop ${meta.name} Icon`,
        badgeBg: meta.brand,
        badgeHtml: meta.svg,
        buildPreviewEl: () => {
          const shape = iconDefaultStyle || "circle";
          const isBare = shape === "bare";
          const isPill = shape === "pill";
          return buildFreeElementPreview("icon", {
            app: appKey,
            url: "",
            shape,
            size: 48,
            fg: isBare ? meta.brand : "#FFFFFF",
            bg: meta.brand,
            showLabel: isPill,
            label: meta.name,
          });
        },
        onDropAtPos: (pos) => addAppIconElement(appKey, pos),
      });
    });
  }

  function populateIconSelectDropdown() {
    if (!inspIconAppSelect) return;
    inspIconAppSelect.innerHTML = Object.entries(APP_ICONS)
      .map(([key, meta]) => `<option value="${key}">${escapeHtml(meta.name)}</option>`)
      .join("");
  }

  function syncIconInspector() {
    if (!elIconSection) return;
    const item = getSelectedIconFreeItem();
    if (!item) {
      elIconSection.hidden = true;
      return;
    }
    elIconSection.hidden = false;
    const d = item.data || {};
    const meta = getAppIconMeta(d.app);
    const shape = d.shape || "circle";
    const size = Math.max(24, Math.min(96, parseInt(d.size, 10) || 48));
    const safeUrl = normalizeUserUrl(d.url, d.app);

    if (inspIconAppSelect) inspIconAppSelect.value = d.app || "website";
    if (inspIconUrl && document.activeElement !== inspIconUrl) {
      inspIconUrl.value = d.url || "";
      inspIconUrl.placeholder = meta.placeholder || "https://...";
    }
    if (inspIconTestLink) {
      inspIconTestLink.href = safeUrl || "#";
      inspIconTestLink.style.opacity = safeUrl ? "1" : "0.4";
      inspIconTestLink.style.pointerEvents = safeUrl ? "auto" : "none";
    }
    if (inspIconNewTab) inspIconNewTab.checked = d.newTab !== false;
    inspIconShapeGroup?.querySelectorAll("[data-ishape]").forEach((b) => {
      b.classList.toggle("active", b.dataset.ishape === shape);
    });
    if (inspIconSize) inspIconSize.value = size;
    if (inspIconSizeVal) inspIconSizeVal.textContent = `${size}px`;
    if (inspIconColor) inspIconColor.value = d.fg || (shape === "bare" ? meta.brand : "#FFFFFF");
    if (inspIconBg) inspIconBg.value = d.bg || meta.brand;
    if (inspIconShowLabel) inspIconShowLabel.checked = Boolean(d.showLabel) || shape === "pill";
    if (inspIconLabelInput && document.activeElement !== inspIconLabelInput) {
      inspIconLabelInput.value = d.label || meta.name;
    }
  }

  function openIconLinkModal(freeId) {
    const item = state.freeElements.find((f) => f.id === freeId && f.kind === "icon");
    if (!item || !iconLinkModal) return;
    activeLinkModalFreeId = freeId;
    const d = item.data || {};
    const meta = getAppIconMeta(d.app);

    if (iconLinkPreviewGlyph) {
      iconLinkPreviewGlyph.innerHTML = meta.svg;
      iconLinkPreviewGlyph.style.background = d.bg || meta.brand;
      iconLinkPreviewGlyph.style.color = d.shape === "bare" ? "#FFFFFF" : (d.fg || "#FFFFFF");
    }
    if (iconLinkModalTitle) iconLinkModalTitle.textContent = `Link ${meta.name} Icon`;
    if (iconLinkUrlInput) {
      iconLinkUrlInput.value = d.url || "";
      iconLinkUrlInput.placeholder = meta.placeholder || "https://...";
    }
    if (iconLinkHint) {
      iconLinkHint.textContent = meta.isEmail
        ? "Tip: Enter your email address (e.g. you@gmail.com) — we automatically add mailto:."
        : `Tip: Paste your ${meta.name} profile or page URL (e.g. ${meta.placeholder}).`;
    }
    if (iconLinkLabelInput) iconLinkLabelInput.value = d.label || meta.name;
    if (iconLinkNewTabInput) iconLinkNewTabInput.checked = d.newTab !== false;

    iconLinkModal.hidden = false;
    setTimeout(() => {
      iconLinkUrlInput?.focus();
      iconLinkUrlInput?.select();
    }, 30);
  }

  function closeIconLinkModal() {
    if (!iconLinkModal) return;
    iconLinkModal.hidden = true;
    activeLinkModalFreeId = null;
  }

  // Left Panel Icon Controls
  iconSearchInput?.addEventListener("input", () => {
    iconSearchQuery = iconSearchInput.value || "";
    renderIconCatalog();
  });

  document.querySelectorAll("#iconCatTabs [data-icon-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      iconActiveCat = btn.dataset.iconCat || "all";
      document.querySelectorAll("#iconCatTabs [data-icon-cat]").forEach((b) => b.classList.toggle("active", b === btn));
      renderIconCatalog();
    });
  });

  document.querySelectorAll("#iconDefaultStyleGroup [data-icon-style]").forEach((btn) => {
    btn.addEventListener("click", () => {
      iconDefaultStyle = btn.dataset.iconStyle || "circle";
      document.querySelectorAll("#iconDefaultStyleGroup [data-icon-style]").forEach((b) => b.classList.toggle("active", b === btn));
    });
  });

  // Right Panel Icon Inspector Controls
  inspIconOpenLinkModalBtn?.addEventListener("click", () => {
    const item = getSelectedIconFreeItem();
    if (item) openIconLinkModal(item.id);
  });

  inspIconAppSelect?.addEventListener("change", () => {
    const item = getSelectedIconFreeItem();
    if (!item) return;
    const prevMeta = getAppIconMeta(item.data.app);
    const nextKey = inspIconAppSelect.value;
    const nextMeta = getAppIconMeta(nextKey);
    const usedPrevBrandBg = (item.data.bg || "").toLowerCase() === prevMeta.brand.toLowerCase();
    const usedPrevBrandFg = (item.data.fg || "").toLowerCase() === prevMeta.brand.toLowerCase();
    const usedPrevName = !item.data.label || item.data.label === prevMeta.name;

    item.data.app = nextKey;
    if (usedPrevBrandBg) item.data.bg = nextMeta.brand;
    if (usedPrevBrandFg) item.data.fg = nextMeta.brand;
    if (usedPrevName) item.data.label = nextMeta.name;

    updateIconElementDom(item);
    updateElementInspector();
    recordHistory();
  });

  inspIconUrl?.addEventListener("input", () => {
    const item = getSelectedIconFreeItem();
    if (!item) return;
    item.data.url = inspIconUrl.value.trim();
    updateIconElementDom(item);
    const safeUrl = normalizeUserUrl(item.data.url, item.data.app);
    if (inspIconTestLink) {
      inspIconTestLink.href = safeUrl || "#";
      inspIconTestLink.style.opacity = safeUrl ? "1" : "0.4";
      inspIconTestLink.style.pointerEvents = safeUrl ? "auto" : "none";
    }
  });
  inspIconUrl?.addEventListener("change", () => {
    const item = getSelectedIconFreeItem();
    if (!item) return;
    item.data.url = normalizeUserUrl(inspIconUrl.value, item.data.app);
    inspIconUrl.value = item.data.url;
    updateIconElementDom(item);
    syncIconInspector();
    recordHistory();
  });

  inspIconNewTab?.addEventListener("change", () => {
    const item = getSelectedIconFreeItem();
    if (!item) return;
    item.data.newTab = inspIconNewTab.checked;
    updateIconElementDom(item);
    recordHistory();
  });

  inspIconShapeGroup?.querySelectorAll("[data-ishape]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = getSelectedIconFreeItem();
      if (!item) return;
      const meta = getAppIconMeta(item.data.app);
      const prevShape = item.data.shape || "circle";
      const nextShape = btn.dataset.ishape || "circle";
      item.data.shape = nextShape;
      if (nextShape === "pill") item.data.showLabel = true;
      else if (prevShape === "pill" && nextShape !== "pill") item.data.showLabel = false;

      if (nextShape === "bare" && (item.data.fg || "").toLowerCase() === "#ffffff") {
        item.data.fg = item.data.bg || meta.brand;
      } else if (prevShape === "bare" && nextShape !== "bare" && (item.data.fg || "").toLowerCase() === (item.data.bg || meta.brand).toLowerCase()) {
        item.data.fg = "#FFFFFF";
      }

      updateIconElementDom(item);
      syncIconInspector();
      recordHistory();
    });
  });

  inspIconSize?.addEventListener("input", () => {
    const item = getSelectedIconFreeItem();
    if (!item) return;
    const sz = parseInt(inspIconSize.value, 10) || 48;
    item.data.size = sz;
    if (inspIconSizeVal) inspIconSizeVal.textContent = `${sz}px`;
    updateIconElementDom(item);
  });
  inspIconSize?.addEventListener("change", () => recordHistory());

  inspIconBrandColorBtn?.addEventListener("click", () => {
    const item = getSelectedIconFreeItem();
    if (!item) return;
    const meta = getAppIconMeta(item.data.app);
    item.data.bg = meta.brand;
    item.data.fg = item.data.shape === "bare" ? meta.brand : "#FFFFFF";
    updateIconElementDom(item);
    syncIconInspector();
    recordHistory();
  });

  inspIconMonoColorBtn?.addEventListener("click", () => {
    const item = getSelectedIconFreeItem();
    if (!item) return;
    item.data.bg = "#141413";
    item.data.fg = item.data.shape === "bare" ? "#141413" : "#FFFFFF";
    updateIconElementDom(item);
    syncIconInspector();
    recordHistory();
  });

  inspIconColor?.addEventListener("input", () => {
    const item = getSelectedIconFreeItem();
    if (!item) return;
    item.data.fg = inspIconColor.value;
    updateIconElementDom(item);
  });
  inspIconColor?.addEventListener("change", () => recordHistory());

  inspIconBg?.addEventListener("input", () => {
    const item = getSelectedIconFreeItem();
    if (!item) return;
    item.data.bg = inspIconBg.value;
    updateIconElementDom(item);
  });
  inspIconBg?.addEventListener("change", () => recordHistory());

  inspIconShowLabel?.addEventListener("change", () => {
    const item = getSelectedIconFreeItem();
    if (!item) return;
    item.data.showLabel = inspIconShowLabel.checked;
    if (!inspIconShowLabel.checked && item.data.shape === "pill") {
      item.data.shape = "circle";
    }
    updateIconElementDom(item);
    syncIconInspector();
    recordHistory();
  });

  inspIconLabelInput?.addEventListener("input", () => {
    const item = getSelectedIconFreeItem();
    if (!item) return;
    item.data.label = inspIconLabelInput.value;
    updateIconElementDom(item);
  });
  inspIconLabelInput?.addEventListener("change", () => recordHistory());

  // Double-Click Link Modal Handlers
  closeIconLinkModalBtn?.addEventListener("click", closeIconLinkModal);
  iconLinkModal?.addEventListener("click", (e) => {
    if (e.target === iconLinkModal) closeIconLinkModal();
  });

  clearIconLinkBtn?.addEventListener("click", () => {
    const item = state.freeElements.find((f) => f.id === activeLinkModalFreeId && f.kind === "icon");
    if (item) {
      item.data.url = "";
      updateIconElementDom(item);
      syncIconInspector();
      recordHistory();
    }
    closeIconLinkModal();
  });

  iconLinkForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const item = state.freeElements.find((f) => f.id === activeLinkModalFreeId && f.kind === "icon");
    if (item) {
      item.data.url = normalizeUserUrl(iconLinkUrlInput?.value || "", item.data.app);
      item.data.label = (iconLinkLabelInput?.value || "").trim() || getAppIconMeta(item.data.app).name;
      item.data.newTab = iconLinkNewTabInput ? iconLinkNewTabInput.checked : true;
      updateIconElementDom(item);
      syncIconInspector();
      recordHistory();
    }
    closeIconLinkModal();
  });

  /* ==========================================================================
     3. FREEFORM DRAGGABLE ELEMENTS (TEXT, BUTTON, CARD, BADGE, IMAGE, DIVIDER)
     ========================================================================== */

  function getFreeElementDefaults(kind, customProps = {}) {
    const defaults = {
      text: { text: "Double-click to edit heading" },
      button: { text: "Explore Work →" },
      card: { title: "Custom Studio Card", body: "Drag me anywhere, resize, or double-click to edit." },
      badge: { text: "✦ Available for new projects" },
      image: { image: "", caption: "Click to upload image" },
      divider: { text: "SECTION NOTE" },
      icon: {
        app: "github",
        url: "",
        newTab: true,
        shape: "circle",
        size: 48,
        fg: "#FFFFFF",
        bg: "#181717",
        showLabel: false,
        label: "GitHub",
      },
      cloned: { html: customProps.html || "" },
    };
    return defaults[kind] || {};
  }

  function addFreeElement(kind, customProps = {}) {
    const isMob = state.device === "mobile";
    const id = `free_${freeIdCounter++}`;
    const count = state.freeElements.length;
    const basePos = {
      desktop: { x: 64 + (count % 4) * 32, y: 110 + (count % 5) * 36 },
      mobile: { x: 24 + (count % 3) * 16, y: 90 + (count % 5) * 36 },
    };

    const item = {
      id,
      kind,
      pos: customProps.pos || basePos,
      data: { ...getFreeElementDefaults(kind, customProps), ...(customProps.data || {}) },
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
      } else if (item.kind === "icon") {
        const meta = getAppIconMeta(d.app);
        el.dataset.elLabel = `${meta.name} Icon`;
        el.innerHTML = buildIconInnerHtml(item);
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
          syncInlineRichText(node);
        });
      });

      freeLayer.appendChild(el);
    });
  }

  document.querySelectorAll("[data-add-free], [data-quick-free]").forEach((btn) => {
    const kind = btn.dataset.addFree || btn.dataset.quickFree;
    const titleText = btn.querySelector("strong")?.textContent?.trim() || kind;
    const glyphText = btn.querySelector(".cat-icon")?.textContent?.trim() || "✦";
    btn.addEventListener("click", () => {
      if (Date.now() < suppressDrawerClickUntil) return;
      addFreeElement(kind);
      closeMobileDrawers();
    });
    if (btn.hasAttribute("data-add-free")) {
      bindDrawerComponentDrag(btn, {
        label: `Drop ${titleText}`,
        badgeBg: "#4E7276",
        badgeHtml: escapeHtml(glyphText),
        buildPreviewEl: () => buildFreeElementPreview(kind),
        onDropAtPos: (pos) => {
          addFreeElement(kind, { pos });
          closeMobileDrawers();
        },
      });
    }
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
    { sel: ".deck-kicker", label: "Deck Kicker" },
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
    { sel: ".os-menubar", label: "OS Menubar" },
    { sel: ".os-window", label: "OS Window" },
    { sel: ".bs-top-meta", label: "Edition Meta" },
    { sel: ".bs-masthead", label: "Masthead" },
    { sel: ".bs-col", label: "Editorial Column" },
    { sel: ".term-tab", label: "Terminal Tab" },
    { sel: ".term-shell-win", label: "Terminal Window" },
    { sel: ".term-portrait-card", label: "Terminal ID Card" },
    { sel: ".brutal-sticker", label: "Ticker Sticker" },
    { sel: ".brutal-cta-btn", label: "CTA Button" },
    { sel: ".brutal-headline", label: "Brutalist Headline" },
    { sel: ".brutal-intro", label: "Brutalist Intro" },
    { sel: ".brutal-poster-head", label: "Brutalist Header" },
    { sel: ".brutal-portrait-card", label: "Brutalist Portrait" },
    { sel: ".brutal-zine-card", label: "Zine Project Card" },
    { sel: ".zen-link", label: "Correspondence Link" },
    { sel: ".zen-vertical-text", label: "Vertical Marginalia" },
    { sel: ".zen-hanko", label: "Hanko Stamp" },
    { sel: ".zen-kicker", label: "Zen Kicker" },
    { sel: ".zen-headline", label: "Zen Headline" },
    { sel: ".zen-intro", label: "Zen Intro" },
    { sel: ".zen-author-line strong", label: "Author Name" },
    { sel: ".zen-hero-lead", label: "Zen Statement" },
    { sel: ".zen-portrait-frame", label: "Zen Portrait" },
    { sel: ".zen-study-card", label: "Zen Study Plate" },
    { sel: ".pol-kicker", label: "Desk Kicker" },
    { sel: ".pol-headline", label: "Desk Headline" },
    { sel: ".pol-note-copy", label: "Desk Note Copy" },
    { sel: ".pol-desk-note", label: "Desk Intro Note" },
    { sel: ".pol-author-card", label: "Author Polaroid" },
    { sel: ".pol-print-card", label: "Polaroid Print" },
    { sel: ".cyber-uplink-btn", label: "Uplink Button" },
    { sel: ".cyber-live-badge", label: "Live Badge" },
    { sel: ".cyber-role-tag", label: "Role Tag" },
    { sel: ".cyber-headline", label: "HUD Headline" },
    { sel: ".cyber-intro", label: "HUD Intro" },
    { sel: ".cyber-dossier-card", label: "HUD Dossier" },
    { sel: ".cyber-metric-card", label: "Telemetry Spec" },
    { sel: ".pf-learn-btn", label: "Learn More Btn" },
    { sel: ".pf-cert-tab", label: "Filter Button" },
    { sel: ".pf-send-btn", label: "Submit Button" },
    { sel: ".pf-copy-btn", label: "Copy Button" },
    { sel: ".ct-big-copy", label: "Copy Email Btn" },
    { sel: ".ct-term-run", label: "Dispatch Button" },
    { sel: ".ct-big-address", label: "Email Address" },
    { sel: ".ct-big-lead", label: "Contact Lead" },
    { sel: ".ct-post-kicker", label: "Postcard Kicker" },
    { sel: ".ct-class-stamp", label: "Desk Stamp" },
    { sel: ".ct-slip-kicker", label: "Dispatch Kicker" },
    { sel: ".pf-social-circle", label: "Social Button" },
    { sel: ".pf-find-divider", label: "Socials Label" },
    { sel: ".pf-status-badge", label: "Status Badge" },
    { sel: ".pf-cert-link", label: "View Link" },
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
    { sel: ".git-commit-card", label: "Git Commit" },
    { sel: ".roadmap-node", label: "Roadmap Node" },
    { sel: ".ledger-entry", label: "Ledger Entry" },
    { sel: ".exp-sticker-card", label: "Experience Note" },
    { sel: ".pf-masonry-card", label: "Masonry Shot" },
    { sel: ".pf-index-row", label: "Archive Row" },
    { sel: ".pf-project-card", label: "Project Card" },
    { sel: ".proj-spotlight-row", label: "Spotlight Project" },
    { sel: ".proj-bento-tile", label: "Bento Project" },
    { sel: ".proj-acc-row", label: "Accordion Project" },
    { sel: ".proj-brutal-card", label: "Zine Poster" },
    { sel: ".proj-hud-card", label: "HUD Module" },
    { sel: ".ct-terminal-box", label: "Terminal Contact" },
    { sel: ".ct-big-email", label: "Big Email Contact" },
    { sel: ".ct-classifieds", label: "Classifieds Ad" },
    { sel: ".ct-bento-card", label: "Contact Bento Card" },
    { sel: ".ct-postcard", label: "Postcard Contact" },
    { sel: ".pf-blank-brand", label: "Blank Brand" },
    { sel: ".pf-blank-cta", label: "Blank CTA" },
    { sel: ".pf-blank-kicker", label: "Blank Kicker" },
    { sel: ".pf-blank-title", label: "Blank Title" },
    { sel: ".pf-blank-sub", label: "Blank Subtitle" },
    { sel: ".pf-div-label", label: "Divider Label" },
    { sel: ".pf-blk-item", label: "Blank Block" },
    { sel: ".pf-bf-brand", label: "Footer Brand" },
    { sel: ".pf-bf-copy", label: "Footer Copy" },
    { sel: ".pf-bf-links a", label: "Footer Link" },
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

  const STUDIO_CHROME_SEL =
    ".sec-toolbar, .pf-blank-adder, .pf-blk-rm, .pf-upload-overlay, .pf-split-slot, .el-quick-bar, .el-rot-float, .el-handle, .icon-linked-badge";

  function isFallbackEditableNode(el) {
    if (!el || el.closest(STUDIO_CHROME_SEL)) return false;
    if (el.classList.contains("pf-theme-toggle") || el.classList.contains("free-el-icon")) return false;
    if (el.querySelector("input, textarea, select")) return false;
    if (el.querySelector("[data-ce-ready='true'], [contenteditable='true']")) return false;
    const text = (el.textContent || "").trim();
    if (!text) return false;
    // Allow leaf text elements, buttons, and links (avoid wrapping giant multi-card containers)
    const blockChildren = el.querySelectorAll("div, section, article, aside, header, footer, ul, ol, form, img, svg");
    if (blockChildren.length > 0 && el.tagName !== "A" && el.tagName !== "BUTTON") return false;
    return true;
  }

  function hydrateFallbackInlineTexts() {
    if (!state.inlineTextMap || typeof state.inlineTextMap !== "object") return;
    Object.entries(state.inlineTextMap).forEach(([elId, textVal]) => {
      if (typeof textVal !== "string") return;
      const domEl = getElById(elId);
      if (!domEl) return;
      if (domEl.dataset.bind || domEl.dataset.list || domEl.dataset.nested || domEl.dataset.nestedList || domEl.dataset.aside || domEl.dataset.asideSocial || domEl.dataset.freeBind) {
        return;
      }
      if (domEl.children.length === 0 || (domEl.children.length > 0 && !domEl.querySelector("img, svg, input, textarea, button"))) {
        domEl.textContent = textVal;
      }
    });
  }

  function tagAndHydrateElements() {
    renderFreeElements();

    // Tag elements inside each section deterministically
    const containers = Array.from(sectionsRoot.querySelectorAll(".pf-section-wrap, .pf-sticky-aside"));
    containers.forEach((container, cIdx) => {
      const prefix = container.dataset.secId || `aside_${cIdx}`;
      ELEMENT_TARGETS.forEach(({ sel, label }) => {
        container.querySelectorAll(sel).forEach((el, idx) => {
          if (el.dataset.elId) return;
          if (el.closest(STUDIO_CHROME_SEL)) return;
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

      // Universal catch-all: ensure ANY remaining interactive link or button in a section is also selectable & editable!
      let autoIdx = 0;
      container.querySelectorAll("a, button").forEach((el) => {
        if (el.dataset.elId) return;
        if (el.closest(STUDIO_CHROME_SEL)) return;
        if (el.classList.contains("faq-q-btn") || el.classList.contains("proj-acc-head")) return;
        el.dataset.elId = `${prefix}__auto-ctrl_${autoIdx++}`;
        el.dataset.elLabel = el.tagName === "A" ? "Link Button" : "Button";
        el.setAttribute("draggable", "false");
      });
    });

    // Convert contenteditable fields to double-click activation in Edit mode so drag is 100% smooth
    if (state.editMode === "edit") {
      pfCanvas.querySelectorAll("[contenteditable='true']").forEach((node) => {
        node.dataset.ceReady = "true";
        node.setAttribute("contenteditable", "false");
      });

      // Universal fallback: ensure EVERY tagged leaf text/button/link without an explicit data-bind is STILL inline-editable & persists!
      pfCanvas.querySelectorAll("[data-el-id]").forEach((el) => {
        if (el.dataset.ceReady === "true") return;
        if (!isFallbackEditableNode(el)) return;
        el.dataset.ceReady = "true";
        el.dataset.fallbackEditable = "true";
        if (!el.dataset.fallbackBound) {
          el.dataset.fallbackBound = "true";
          el.addEventListener("input", () => {
            if (!state.inlineTextMap || typeof state.inlineTextMap !== "object") {
              state.inlineTextMap = {};
            }
            const id = el.dataset.elId;
            if (id) state.inlineTextMap[id] = el.textContent.trim();
            syncInlineRichText(el);
          });
        }
      });
    }

    // Apply per-device transforms & styles to every manipulable element
    getAllManipulableEls().forEach((el) => {
      applyOverrideToDom(el, el.dataset.elId);
    });

    hydrateFallbackInlineTexts();
    hydrateAllRichText();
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
      const partialSel = activePopColorProp === "color" && hasActiveTextSelection();
      sfbColorPopTitle.textContent = partialSel ? "Selected Text Color" : titleMap[triggerKey] || "Color";

      const cs = primaryEl ? window.getComputedStyle(primaryEl) : null;
      const computedHex =
        activePopColorProp === "bg"
          ? rgbToHex(cs?.backgroundColor)
          : activePopColorProp === "color"
          ? (partialSel ? getSelectionColorHex() : null) || rgbToHex(cs?.color)
          : rgbToHex(cs?.borderColor);
      const currentVal = partialSel
        ? computedHex || "#DE5F1A"
        : (ov[activePopColorProp]?.startsWith("#") ? ov[activePopColorProp] : null) || computedHex || "#4E7276";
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
    const hasCssBorder = cs && parseFloat(cs.borderTopWidth || "0") > 0;
    const borderColor = ov.border || (hasCssBorder ? rgbToHex(cs?.borderColor) : null) || "#CBD5E1";
    if (barColorBgSwatch) barColorBgSwatch.style.background = bgColor === "transparent" ? "repeating-conic-gradient(#d1d5db 0% 25%, #fff 0% 50%) 50%/8px 8px" : bgColor;
    if (barColorTextSwatch) barColorTextSwatch.style.background = textColor;
    if (barColorBorderSwatch) barColorBorderSwatch.style.borderColor = borderColor === "transparent" ? "#CBD5E1" : borderColor;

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
    if (state.editMode !== "edit" || selectedEls.length !== 1 || inlineEditingEl) {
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
    const vp = document.getElementById("canvasViewport");
    const savedVpScroll = vp ? vp.scrollTop : 0;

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
      if (vp && vp.scrollTop !== savedVpScroll) vp.scrollTop = savedVpScroll;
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
    if (vp && vp.scrollTop !== savedVpScroll) vp.scrollTop = savedVpScroll;
  }

  function isSelectionGrouped() {
    if (selectedEls.length < 2) return false;
    return state.groups.some((g) => selectedEls.every((id) => g.includes(id)));
  }

  function syncInspectorColorRows(primaryEl, ov) {
    const cs = primaryEl ? window.getComputedStyle(primaryEl) : null;
    const partialSel = hasActiveTextSelection();

    // 1. Text Color Row
    const resolvedText =
      (partialSel ? getSelectionColorHex() : null) ||
      (ov.color && ov.color.startsWith("#") ? ov.color : null) ||
      rgbToHex(cs?.color) ||
      "#E8E8E8";
    if (elTextColorBar) elTextColorBar.style.background = resolvedText;
    if (elTextColorTitle) elTextColorTitle.textContent = partialSel ? "Selected text" : "Text color";
    if (elTextColorHex) {
      elTextColorHex.textContent = partialSel
        ? resolvedText.toUpperCase()
        : ov.color
        ? ov.color.toUpperCase()
        : "Auto";
    }
    if (elTextColor && resolvedText.startsWith("#")) elTextColor.value = resolvedText;
    const clearTextBtn = elementInspector?.querySelector('[data-clear-color="color"]');
    if (clearTextBtn) clearTextBtn.hidden = !(ov.color || partialSel);

    // 2. Background Fill Row
    const bgVal = ov.bg;
    const computedBg = rgbToHex(cs?.backgroundColor);
    const checker = "repeating-conic-gradient(#d1d5db 0% 25%, #fff 0% 50%) 50%/8px 8px";
    if (elBgColorDot) {
      if (bgVal === "transparent") elBgColorDot.style.background = checker;
      else if (bgVal) elBgColorDot.style.background = bgVal;
      else elBgColorDot.style.background = computedBg || checker;
    }
    if (elBgColorHex) {
      if (!bgVal) elBgColorHex.textContent = "Auto";
      else if (bgVal === "transparent") elBgColorHex.textContent = "Transparent";
      else if (bgVal.startsWith("linear-gradient")) elBgColorHex.textContent = "Gradient";
      else elBgColorHex.textContent = bgVal.toUpperCase();
    }
    if (elBgColor) {
      const hexBg = (bgVal && bgVal.startsWith("#") ? bgVal : null) || computedBg || "#1A1A1A";
      elBgColor.value = hexBg;
    }
    const clearBgBtn = elementInspector?.querySelector('[data-clear-color="bg"]');
    if (clearBgBtn) clearBgBtn.hidden = !bgVal;

    // 3. Border Color Row
    const borderVal = ov.border;
    const hasCssBorder = cs && parseFloat(cs.borderTopWidth || "0") > 0;
    const computedBorder = hasCssBorder ? rgbToHex(cs?.borderColor) : null;
    if (elBorderColorRing) {
      elBorderColorRing.style.borderColor =
        borderVal && borderVal !== "transparent" ? borderVal : computedBorder || "#CBD5E1";
    }
    if (elBorderColorHex) {
      if (!borderVal || borderVal === "transparent") elBorderColorHex.textContent = ov.borderWidth ? `${ov.borderWidth}px` : "None";
      else elBorderColorHex.textContent = borderVal.toUpperCase();
    }
    if (elBorderColor) {
      const hexBorder = (borderVal && borderVal.startsWith("#") ? borderVal : null) || computedBorder || "#4F46E5";
      elBorderColor.value = hexBorder;
    }
    const clearBorderBtn = elementInspector?.querySelector('[data-clear-color="border"]');
    if (clearBorderBtn) clearBorderBtn.hidden = !(borderVal || (ov.borderWidth && ov.borderWidth > 0));
  }

  function updateElementInspector() {
    if (selectedEls.length === 0) return;
    elementInspector.hidden = false;
    sectionInspector.hidden = true;
    pageInspector.hidden = true;

    const primaryId = selectedEls[0];
    const primaryEl = getElById(primaryId);
    const ov = getOverride(primaryId) || { x: 0, y: 0, rot: 0, scale: 1 };

    // Contextual auto-grouping when switching to a different component
    if (primaryId !== lastInspPrimaryId) {
      lastInspPrimaryId = primaryId;
      if (inspGroupText && primaryEl) {
        const isIcon = primaryEl.classList.contains("free-el-icon");
        const isPureMedia =
          primaryEl.classList.contains("free-el-image") ||
          (Boolean(findReplaceUploadTarget(primaryEl)) && !primaryEl.querySelector("[data-ce-ready='true']"));
        inspGroupText.open = !isIcon && !isPureMedia;
      }
    }

    elInspBadge.textContent =
      selectedEls.length === 1
        ? primaryEl?.dataset.elLabel || "Element"
        : `${selectedEls.length} Elements`;
    elDeviceContext.textContent =
      state.device === "mobile"
        ? "📱 Mobile Layout (independent)"
        : "🖥 Desktop Layout";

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
    document.querySelectorAll("#elAlignGroup [data-el-align]").forEach((b) => {
      b.classList.toggle("active", Boolean(ov.align && b.dataset.elAlign === ov.align));
    });
    if (elTracking) {
      elTracking.value = ov.letterSpacing != null ? ov.letterSpacing : 0;
      elTrackingVal.textContent = ov.letterSpacing != null ? `${(ov.letterSpacing / 100).toFixed(2)}em` : "Auto";
    }

    const lockBtn = document.getElementById("inspElLockBtn");
    const lockLbl = document.getElementById("inspElLockLabel");
    if (lockLbl) lockLbl.textContent = ov.locked ? "Unlock" : "Lock";
    if (lockBtn) {
      lockBtn.classList.toggle("is-active", Boolean(ov.locked));
      const ico = lockBtn.querySelector(".insp-qa-ico");
      if (ico) ico.textContent = ov.locked ? "🔒" : "🔓";
    }

    syncInspectorColorRows(primaryEl, ov);
    syncIconInspector();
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

  let isDraggingAnim = false;

  function findAnimDropTarget(clientX, clientY) {
    const hitEls = document.elementsFromPoint(clientX, clientY);
    for (const hit of hitEls) {
      if (!pfCanvas.contains(hit)) continue;
      if (hit.closest(".is-drop-preview, .sec-toolbar, .el-quick-bar, .el-rot-float")) continue;
      const target = hit.closest("[data-el-id]");
      if (target && pfCanvas.contains(target) && !target.classList.contains("is-el-hidden")) {
        return target;
      }
    }
    return null;
  }

  function bindAnimationPresetDrag(btn, preset) {
    btn.addEventListener("pointerdown", (e) => {
      if (e.button > 0) return;
      const startX = e.clientX;
      const startY = e.clientY;
      let dragging = false;
      let ghost = null;
      let ghostText = null;
      let hoveredTarget = null;

      const restoreHovered = () => {
        if (!hoveredTarget) return;
        const prevId = hoveredTarget.dataset.elId;
        hoveredTarget.classList.remove("is-anim-drop-target");
        if (prevId) applyOverrideToDom(hoveredTarget, prevId);
        hoveredTarget = null;
      };

      const cleanup = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
        isDraggingAnim = false;
        pfCanvas.classList.remove("is-anim-drag-active");
        if (ghost) {
          ghost.remove();
          ghost = null;
          ghostText = null;
        }
      };

      const onMove = (ev) => {
        const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
        if (!dragging && dist < 6) return;
        if (!dragging) {
          dragging = true;
          isDraggingAnim = true;
          if (isPreviewingAnim) {
            isPreviewingAnim = false;
            selectedEls.forEach((id) => {
              const el = getElById(id);
              if (el) applyOverrideToDom(el, id);
            });
          }
          if (window.innerWidth <= 900 || state.device === "mobile") {
            leftPanel?.classList.remove("mob-open");
          }
          pfCanvas.classList.add("is-anim-drag-active");
          ghost = document.createElement("div");
          ghost.className = "comp-drag-ghost anim-drag-ghost";
          ghost.innerHTML = `<span class="comp-ghost-badge anim-ghost-badge">${escapeHtml(preset.icon)}</span><span class="anim-ghost-label">${escapeHtml(preset.id === "none" ? "Clear Animation" : preset.name)} · Drop on element</span>`;
          ghostText = ghost.querySelector(".anim-ghost-label");
          document.body.appendChild(ghost);
        }

        ghost.style.left = `${ev.clientX}px`;
        ghost.style.top = `${ev.clientY}px`;

        // Auto-scroll canvas viewport near top/bottom edges
        const vp = document.getElementById("canvasViewport");
        if (vp) {
          const vr = vp.getBoundingClientRect();
          if (ev.clientX >= vr.left && ev.clientX <= vr.right) {
            if (ev.clientY < vr.top + 56) vp.scrollTop -= 14;
            else if (ev.clientY > vr.bottom - 56) vp.scrollTop += 14;
          }
        }

        const nextTarget = findAnimDropTarget(ev.clientX, ev.clientY);
        if (nextTarget !== hoveredTarget) {
          restoreHovered();
          hoveredTarget = nextTarget;
          if (hoveredTarget) {
            hoveredTarget.classList.add("is-anim-drop-target");
            if (preset.id === "none") {
              hoveredTarget.removeAttribute("data-el-anim");
              hoveredTarget.removeAttribute("data-anim-trigger");
            } else {
              hoveredTarget.setAttribute("data-el-anim", preset.id);
              hoveredTarget.setAttribute("data-anim-trigger", preset.trigger);
              hoveredTarget.style.setProperty("--el-anim-dur", `${preset.duration}s`);
              hoveredTarget.style.setProperty("--el-anim-delay", "0s");
              hoveredTarget.style.setProperty("--el-anim-ease", preset.easing);
              replayElementAnimation(hoveredTarget);
            }
          }
        }

        if (ghost && ghostText) {
          ghost.classList.toggle("is-over-target", Boolean(hoveredTarget));
          if (hoveredTarget) {
            const lbl = hoveredTarget.dataset.elLabel || "Component";
            ghostText.textContent =
              preset.id === "none" ? `Clear animation → ${lbl}` : `${preset.name} → ${lbl}`;
          } else {
            ghostText.textContent =
              preset.id === "none"
                ? "Clear Animation · Drop on element"
                : `${preset.name} · Drop on element`;
          }
        }
      };

      const onUp = () => {
        const wasDragging = dragging;
        const dropEl = hoveredTarget;
        restoreHovered();
        cleanup();
        if (!wasDragging) return;
        suppressDrawerClickUntil = Date.now() + 350;

        if (!dropEl || !dropEl.dataset.elId) return;
        const targetId = dropEl.dataset.elId;
        const targetIds =
          selectedEls.includes(targetId) && selectedEls.length > 1
            ? [...selectedEls]
            : [targetId];
        if (!selectedEls.includes(targetId)) {
          selectSingleEl(targetId);
        }
        applyAnimationPresetToIds(targetIds, preset.id);
      };

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    });
  }

  function renderAnimationPresets() {
    if (!animPresetsGrid) return;

    const hasTarget = selectedEls.length > 0;
    if (animTargetBanner && animTargetLabel) {
      animTargetBanner.classList.toggle("has-target", hasTarget);
      if (!hasTarget) {
        animTargetLabel.textContent = "Drag any animation onto a component, or click one to select";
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
      btn.className = `anim-preset-card${isActive ? " active" : ""}`;
      btn.dataset.animPreset = preset.id;
      btn.title = `Drag onto any component or click to apply ${preset.name}`;
      btn.innerHTML = `
        <span class="anim-preset-stage">${preset.icon}</span>
        <strong>${escapeHtml(preset.name)}</strong>
        <small>${preset.category === "none" ? "Clear" : preset.category}</small>
      `;

      // Hover-to-preview live on the selected canvas component
      btn.addEventListener("pointerenter", () => {
        if (isDraggingAnim || !selectedEls.length || preset.id === "none") return;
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
        if (isDraggingAnim || !isPreviewingAnim) return;
        isPreviewingAnim = false;
        selectedEls.forEach((id) => {
          const el = getElById(id);
          if (el) applyOverrideToDom(el, id);
        });
      });

      btn.addEventListener("click", () => {
        if (Date.now() < suppressDrawerClickUntil) return;
        if (!selectedEls.length) {
          studio.showMeyuToast?.({
            pose: "encouraging",
            title: "Drag onto a component or select one",
            message: "Drag this animation card straight onto any heading, card, button, or photo — or click a component first.",
            duration: 2800,
          });
          return;
        }
        isPreviewingAnim = false;
        applyAnimationPresetToSelected(preset.id);
      });

      bindAnimationPresetDrag(btn, preset);
      animPresetsGrid.appendChild(btn);
    });
  }

  function applyAnimationPresetToIds(targetIds, presetId) {
    if (!targetIds || !targetIds.length) return;
    const preset = getAnimPreset(presetId);
    const activeDev = activeDeviceKey();
    const otherDev = activeDev === "desktop" ? "mobile" : "desktop";

    targetIds.forEach((id) => {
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

  function applyAnimationPresetToSelected(presetId) {
    applyAnimationPresetToIds(selectedEls, presetId);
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
     6. DOUBLE-CLICK INLINE TEXT EDITING & PARTIAL TEXT SELECTION COLORING
     ========================================================================== */

  function normalizeColorHex(val) {
    if (!val) return null;
    const trimmed = String(val).trim();
    if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toUpperCase();
    if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
      const r = trimmed[1], g = trimmed[2], b = trimmed[3];
      return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
    }
    const hex = rgbToHex(trimmed);
    return hex ? hex.toUpperCase() : null;
  }

  function sanitizeRichColorHtml(rawHtml) {
    const tmp = document.createElement("div");
    tmp.innerHTML = String(rawHtml || "");
    const out = document.createElement("div");

    const walk = (node, inheritedColor) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const txt = node.nodeValue || "";
        if (!txt) return;
        if (inheritedColor) {
          const span = document.createElement("span");
          span.className = "pf-inline-color";
          span.dataset.inlineColor = inheritedColor;
          span.style.color = inheritedColor;
          span.style.setProperty("--inline-text-color", inheritedColor);
          span.textContent = txt;
          out.appendChild(span);
        } else {
          out.appendChild(document.createTextNode(txt));
        }
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      if (node.nodeName === "BR") {
        out.appendChild(document.createElement("br"));
        return;
      }
      const ownColor =
        normalizeColorHex(node.dataset?.inlineColor) ||
        normalizeColorHex(node.style?.color) ||
        normalizeColorHex(node.getAttribute?.("color")) ||
        inheritedColor;
      Array.from(node.childNodes).forEach((child) => walk(child, ownColor));
    };

    Array.from(tmp.childNodes).forEach((child) => walk(child, null));
    return out.innerHTML;
  }

  function getRichTextKey(node) {
    if (!node) return null;
    const freeEl = node.closest("[data-free-id]");
    if (freeEl && node.dataset.freeBind) {
      return `free:${freeEl.dataset.freeId}:${node.dataset.freeBind}`;
    }
    const secWrap = node.closest(".pf-section-wrap");
    const secId = secWrap?.dataset.secId;
    if (secId) {
      if (node.dataset.bind) return `sec:${secId}:bind:${node.dataset.bind}`;
      if (node.dataset.list && node.dataset.idx != null) return `sec:${secId}:list:${node.dataset.list}:${node.dataset.idx}`;
      if (node.dataset.nestedList && node.dataset.idx != null && node.dataset.field && node.dataset.subIdx != null) {
        return `sec:${secId}:nlist:${node.dataset.nestedList}:${node.dataset.idx}:${node.dataset.field}:${node.dataset.subIdx}`;
      }
      if (node.dataset.nested && node.dataset.idx != null && node.dataset.field) {
        return `sec:${secId}:nested:${node.dataset.nested}:${node.dataset.idx}:${node.dataset.field}`;
      }
      if (node.dataset.navIdx != null) return `sec:${secId}:nav:${node.dataset.navIdx}`;
    }
    if (node.dataset.aside) return `aside:${node.dataset.aside}`;
    if (node.dataset.asideSocial != null) return `aside:social:${node.dataset.asideSocial}`;
    const hostEl = node.closest("[data-el-id]");
    if (hostEl) return `el:${hostEl.dataset.elId}`;
    return null;
  }

  function syncInlineRichText(node) {
    if (!node) return;
    if (!state.richTextMap || typeof state.richTextMap !== "object") {
      state.richTextMap = {};
    }
    const key = getRichTextKey(node);
    if (!key) return;
    const hasInlineColor = Boolean(node.querySelector("[data-inline-color]"));
    if (hasInlineColor) {
      state.richTextMap[key] = {
        text: node.textContent.trim(),
        html: sanitizeRichColorHtml(node.innerHTML),
      };
    } else {
      delete state.richTextMap[key];
    }
  }

  function hydrateAllRichText() {
    if (!state.richTextMap || typeof state.richTextMap !== "object") return;
    const keys = Object.keys(state.richTextMap);
    if (!keys.length) return;
    const selector = "[data-ce-ready='true'], [data-bind], [data-list], [data-nested], [data-nested-list], [data-free-bind], [data-aside], [data-aside-social], .pf-nav-links a[data-nav-idx], [data-el-id]";
    pfCanvas.querySelectorAll(selector).forEach((node) => {
      const key = getRichTextKey(node);
      if (!key || !state.richTextMap[key]) return;
      if (key.startsWith("el:") && node.querySelector("[data-bind], [data-nested], [data-list], [data-nested-list]")) return;
      const entry = state.richTextMap[key];
      if (!entry || !entry.html) return;
      if (entry.text === node.textContent.trim()) {
        node.innerHTML = sanitizeRichColorHtml(entry.html);
      } else {
        delete state.richTextMap[key];
      }
    });
  }

  function collectEditableSegments(root) {
    const segs = [];
    const walk = (node, color) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const val = node.nodeValue || "";
        if (val.length) segs.push({ type: "text", text: val, color });
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      if (node.nodeName === "BR") {
        segs.push({ type: "br" });
        return;
      }
      const nextColor =
        normalizeColorHex(node.dataset?.inlineColor) ||
        normalizeColorHex(node.style?.color) ||
        color;
      Array.from(node.childNodes).forEach((child) => walk(child, nextColor));
    };
    Array.from(root.childNodes).forEach((child) => walk(child, null));
    return segs;
  }

  function measureCharOffset(root, targetNode, targetOffset) {
    let count = 0;
    let found = false;
    const walk = (node) => {
      if (found) return;
      if (node === targetNode) {
        if (node.nodeType === Node.TEXT_NODE) {
          count += Math.max(0, Math.min(targetOffset, (node.nodeValue || "").length));
          found = true;
          return;
        }
        if (node.nodeType === Node.ELEMENT_NODE) {
          const children = node.childNodes;
          const limit = Math.max(0, Math.min(targetOffset, children.length));
          for (let i = 0; i < limit; i++) {
            walk(children[i]);
            if (found) return;
          }
          found = true;
          return;
        }
      }
      if (node.nodeType === Node.TEXT_NODE) {
        count += (node.nodeValue || "").length;
      } else if (node.nodeName === "BR") {
        count += 1;
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        for (let i = 0; i < node.childNodes.length; i++) {
          walk(node.childNodes[i]);
          if (found) return;
        }
      }
    };
    walk(root);
    return count;
  }

  function getSelectionCharOffsets(root, range) {
    const start = measureCharOffset(root, range.startContainer, range.startOffset);
    const end = measureCharOffset(root, range.endContainer, range.endOffset);
    return start <= end ? { start, end } : { start: end, end: start };
  }

  function locateDomPoint(root, charPos) {
    let acc = 0;
    let lastText = null;
    const walk = (node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const len = (node.nodeValue || "").length;
        lastText = node;
        if (charPos <= acc + len) {
          return { node, offset: Math.max(0, charPos - acc) };
        }
        acc += len;
        return null;
      }
      if (node.nodeName === "BR") {
        const parent = node.parentNode;
        const idx = Array.prototype.indexOf.call(parent.childNodes, node);
        if (charPos <= acc) return { node: parent, offset: idx };
        acc += 1;
        if (charPos === acc) return { node: parent, offset: idx + 1 };
        return null;
      }
      if (node.nodeType === Node.ELEMENT_NODE) {
        for (let i = 0; i < node.childNodes.length; i++) {
          const res = walk(node.childNodes[i]);
          if (res) return res;
        }
      }
      return null;
    };
    const found = walk(root);
    if (found) return found;
    if (lastText) return { node: lastText, offset: (lastText.nodeValue || "").length };
    return { node: root, offset: root.childNodes.length };
  }

  function restoreSelectionCharOffsets(root, start, end) {
    try {
      const sPt = locateDomPoint(root, start);
      const ePt = locateDomPoint(root, end);
      const range = document.createRange();
      range.setStart(sPt.node, sPt.offset);
      range.setEnd(ePt.node, ePt.offset);
      const sel = window.getSelection();
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(range);
      }
      return range;
    } catch {
      return null;
    }
  }

  function hasActiveTextSelection() {
    return Boolean(
      inlineEditingEl &&
        activeTextSelection &&
        activeTextSelection.el === inlineEditingEl &&
        activeTextSelection.end > activeTextSelection.start
    );
  }

  function getSelectionColorHex() {
    if (!hasActiveTextSelection()) return null;
    const { el, start } = activeTextSelection;
    const segs = collectEditableSegments(el);
    let pos = 0;
    for (const seg of segs) {
      if (seg.type === "br") {
        pos += 1;
        continue;
      }
      const len = seg.text.length;
      if (start >= pos && start < pos + len) {
        if (seg.color) return seg.color;
        break;
      }
      pos += len;
    }
    const cs = window.getComputedStyle(el);
    return rgbToHex(cs?.color) || "#E8E8E8";
  }

  function applyInlineColorToRange(root, start, end, colorHexOrNull) {
    if (!root || end <= start) return false;
    const cleanColor = colorHexOrNull && colorHexOrNull !== "transparent" ? normalizeColorHex(colorHexOrNull) : null;
    const segs = collectEditableSegments(root);
    const nextSegs = [];
    let cursor = 0;

    segs.forEach((seg) => {
      if (seg.type === "br") {
        nextSegs.push(seg);
        cursor += 1;
        return;
      }
      const len = seg.text.length;
      const segStart = cursor;
      const segEnd = cursor + len;
      cursor = segEnd;

      if (segEnd <= start || segStart >= end) {
        nextSegs.push(seg);
        return;
      }
      if (segStart < start) {
        nextSegs.push({ type: "text", text: seg.text.slice(0, start - segStart), color: seg.color });
      }
      const midFrom = Math.max(0, start - segStart);
      const midTo = Math.min(len, end - segStart);
      if (midTo > midFrom) {
        nextSegs.push({ type: "text", text: seg.text.slice(midFrom, midTo), color: cleanColor });
      }
      if (segEnd > end) {
        nextSegs.push({ type: "text", text: seg.text.slice(end - segStart), color: seg.color });
      }
    });

    // Merge adjacent text segments sharing the exact same color
    const merged = [];
    nextSegs.forEach((seg) => {
      const prev = merged[merged.length - 1];
      if (seg.type === "text" && prev && prev.type === "text" && prev.color === seg.color) {
        prev.text += seg.text;
      } else {
        merged.push(seg);
      }
    });

    // Rebuild DOM cleanly (zero nested spans)
    const frag = document.createDocumentFragment();
    merged.forEach((seg) => {
      if (seg.type === "br") {
        frag.appendChild(document.createElement("br"));
      } else if (seg.color) {
        const span = document.createElement("span");
        span.className = "pf-inline-color";
        span.dataset.inlineColor = seg.color;
        span.style.color = seg.color;
        span.style.setProperty("--inline-text-color", seg.color);
        span.textContent = seg.text;
        frag.appendChild(span);
      } else {
        frag.appendChild(document.createTextNode(seg.text));
      }
    });

    root.innerHTML = "";
    root.appendChild(frag);
    restoreSelectionCharOffsets(root, start, end);
    activeTextSelection = { el: root, start, end };
    syncInlineRichText(root);
    updateInlineColorBarVisuals(cleanColor);
    return true;
  }

  function applyInlineColorToSelection(colorHexOrNull) {
    if (!inlineEditingEl) return false;
    // Refresh from live selection if currently inside inlineEditingEl
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
      const r = sel.getRangeAt(0);
      if (inlineEditingEl.contains(r.commonAncestorContainer)) {
        const offs = getSelectionCharOffsets(inlineEditingEl, r);
        if (offs.end > offs.start) {
          activeTextSelection = { el: inlineEditingEl, start: offs.start, end: offs.end };
        }
      }
    }
    if (!hasActiveTextSelection()) return false;
    return applyInlineColorToRange(
      activeTextSelection.el,
      activeTextSelection.start,
      activeTextSelection.end,
      colorHexOrNull
    );
  }

  function hideInlineColorBar() {
    if (inlineColorBar) inlineColorBar.hidden = true;
  }

  function updateInlineColorBarVisuals(overrideHex = null) {
    if (!inlineColorBar) return;
    const hex = overrideHex || getSelectionColorHex() || "#DE5F1A";
    if (inlineSelColorInput && hex.startsWith("#")) {
      inlineSelColorInput.value = hex;
    }
    if (inlineSelColorBarPreview) {
      inlineSelColorBarPreview.style.background = hex;
    }
  }

  function positionInlineColorBar(range) {
    if (!inlineColorBar || !inlineEditingEl) return;
    let rect = range?.getBoundingClientRect?.();
    if (!rect || (rect.width === 0 && rect.height === 0)) {
      rect = inlineEditingEl.getBoundingClientRect();
    }
    inlineColorBar.hidden = false;
    const barRect = inlineColorBar.getBoundingClientRect();
    const bw = barRect.width || 300;
    const bh = barRect.height || 38;
    const cx = rect.left + rect.width / 2;
    const left = Math.max(12, Math.min(window.innerWidth - bw - 12, Math.round(cx - bw / 2)));
    const sfbPill = !selectionFloatBar?.hidden ? selectionFloatBar.querySelector(".sfb-pill") : null;
    const sfbBottom = sfbPill ? Math.round(sfbPill.getBoundingClientRect().bottom + 8) : 64;
    const aboveTop = Math.round(rect.top - bh - 10);
    const top = aboveTop >= Math.max(64, sfbBottom) ? aboveTop : Math.round(rect.bottom + 10);
    inlineColorBar.style.left = `${left}px`;
    inlineColorBar.style.top = `${top}px`;
    updateInlineColorBarVisuals();
  }

  function refreshActiveTextSelection() {
    if (!inlineEditingEl) {
      activeTextSelection = null;
      hideInlineColorBar();
      return;
    }
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (!inlineEditingEl.contains(range.commonAncestorContainer)) {
      // Selection moved outside inlineEditingEl (e.g. user clicked a color picker input) — keep activeTextSelection intact
      return;
    }
    if (sel.isCollapsed) {
      activeTextSelection = null;
      hideInlineColorBar();
      return;
    }
    const { start, end } = getSelectionCharOffsets(inlineEditingEl, range);
    if (end > start) {
      activeTextSelection = { el: inlineEditingEl, start, end };
      positionInlineColorBar(range);
      if (selectedEls.length) syncInspectorColorRows(getElById(selectedEls[0]), getOverride(selectedEls[0]) || {});
    } else {
      activeTextSelection = null;
      hideInlineColorBar();
      if (selectedEls.length) syncInspectorColorRows(getElById(selectedEls[0]), getOverride(selectedEls[0]) || {});
    }
  }

  document.addEventListener("selectionchange", () => {
    if (!inlineEditingEl) return;
    refreshActiveTextSelection();
  });

  document.getElementById("canvasViewport")?.addEventListener("scroll", () => {
    if (!hasActiveTextSelection()) return;
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
      const r = sel.getRangeAt(0);
      if (inlineEditingEl && inlineEditingEl.contains(r.commonAncestorContainer)) {
        positionInlineColorBar(r);
      }
    }
  });

  // Prevent clicking inline color bar buttons from collapsing the text selection highlight
  inlineColorBar?.addEventListener("pointerdown", (e) => {
    e.stopPropagation();
    if (e.target.tagName !== "INPUT") {
      e.preventDefault();
    }
  });

  inlineSelColorInput?.addEventListener("input", (e) => {
    applyInlineColorToSelection(e.target.value);
  });
  inlineSelColorInput?.addEventListener("change", () => {
    if (hasActiveTextSelection()) recordHistory();
  });

  document.querySelectorAll("#inlineSelSwatches [data-inline-swatch]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const val = btn.dataset.inlineSwatch;
      if (applyInlineColorToSelection(val)) {
        recordHistory();
      }
    });
  });

  inlineSelColorClearBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    if (applyInlineColorToSelection(null)) {
      recordHistory();
    }
  });

  function exitInlineEditing() {
    if (!inlineEditingEl) return;
    syncInlineRichText(inlineEditingEl);
    inlineEditingEl.setAttribute("contenteditable", "false");
    inlineEditingEl.closest("[data-el-id]")?.classList.remove("is-inline-editing");
    inlineEditingEl = null;
    activeTextSelection = null;
    hideInlineColorBar();
    positionSelectionOverlays();
    recordHistory();
  }

  function getEditablePlainText(root) {
    return collectEditableSegments(root)
      .map((seg) => (seg.type === "br" ? "\n" : seg.text))
      .join("");
  }

  function findWordBoundsAt(text, rawIdx) {
    if (!text) return { start: 0, end: 0 };
    if (!/\s/.test(text)) return { start: 0, end: text.length };

    let idx = Math.max(0, Math.min(text.length, rawIdx));
    if (idx === text.length && idx > 0) idx = text.length - 1;

    if (/\s/.test(text[idx])) {
      if (idx > 0 && !/\s/.test(text[idx - 1])) {
        idx -= 1;
      } else {
        let fwd = idx;
        while (fwd < text.length && /\s/.test(text[fwd])) fwd++;
        if (fwd < text.length) {
          idx = fwd;
        } else {
          let bwd = idx;
          while (bwd > 0 && /\s/.test(text[bwd])) bwd--;
          idx = bwd;
        }
      }
    }

    let start = idx;
    let end = idx + 1;
    while (start > 0 && !/\s/.test(text[start - 1])) start--;
    while (end < text.length && !/\s/.test(text[end])) end++;
    return { start, end };
  }

  function getCharOffsetFromPoint(root, clientX, clientY) {
    let node = null;
    let offset = 0;
    if (typeof document.caretPositionFromPoint === "function") {
      const pos = document.caretPositionFromPoint(clientX, clientY);
      if (pos && pos.offsetNode && root.contains(pos.offsetNode)) {
        node = pos.offsetNode;
        offset = pos.offset;
      }
    }
    if (!node && typeof document.caretRangeFromPoint === "function") {
      const range = document.caretRangeFromPoint(clientX, clientY);
      if (range && range.startContainer && root.contains(range.startContainer)) {
        node = range.startContainer;
        offset = range.startOffset;
      }
    }
    if (node) {
      return measureCharOffset(root, node, offset);
    }
    const r = root.getBoundingClientRect();
    const textLen = getEditablePlainText(root).length;
    if (r.width > 0) {
      const ratio = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
      return Math.round(ratio * textLen);
    }
    return 0;
  }

  function enterInlineEditMode(editable, host) {
    const vp = document.getElementById("canvasViewport");
    const savedVpScroll = vp ? vp.scrollTop : 0;
    if (inlineEditingEl !== editable) {
      exitInlineEditing();
      inlineEditingEl = editable;
      editable.setAttribute("contenteditable", "true");
      host?.classList.add("is-inline-editing");
      positionSelectionOverlays();
    }
    editable.focus({ preventScroll: true });
    if (vp && vp.scrollTop !== savedVpScroll) vp.scrollTop = savedVpScroll;
  }

  function selectAllInEditable(editable) {
    const fullText = getEditablePlainText(editable);
    if (fullText.length > 0) {
      restoreSelectionCharOffsets(editable, 0, fullText.length);
    } else {
      const range = document.createRange();
      range.selectNodeContents(editable);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    }
    refreshActiveTextSelection();
  }

  function selectWordAtPoint(editable, clientX, clientY) {
    const fullText = getEditablePlainText(editable);
    if (!fullText.length) return;
    if (!/\s/.test(fullText)) {
      selectAllInEditable(editable);
      return;
    }
    const clickIdx = getCharOffsetFromPoint(editable, clientX, clientY);
    const { start, end } = findWordBoundsAt(fullText, clickIdx);
    restoreSelectionCharOffsets(editable, start, end);
    refreshActiveTextSelection();
  }

  pfCanvas.addEventListener("dblclick", (e) => {
    if (state.editMode !== "edit") return;
    const host = e.target.closest("[data-el-id]");
    if (!host) return;
    e.preventDefault();
    e.stopPropagation();

    if (host.classList.contains("free-el-icon")) {
      exitInlineEditing();
      selectSingleEl(host.dataset.elId);
      openIconLinkModal(host.dataset.elId);
      return;
    }

    let editable = e.target.closest("[data-ce-ready='true']");
    if (!editable) {
      editable = host.querySelector("[data-ce-ready='true']");
    }
    if (!editable) return;

    enterInlineEditMode(editable, host);
    selectWordAtPoint(editable, e.clientX, e.clientY);
  });

  // Prevent browser's default triple-click from selecting outside editable span
  pfCanvas.addEventListener("mousedown", (e) => {
    if (state.editMode !== "edit" || e.detail < 3) return;
    const host = e.target.closest("[data-el-id]");
    if (!host) return;
    const editable =
      (inlineEditingEl && inlineEditingEl.contains(e.target) ? inlineEditingEl : null) ||
      e.target.closest("[data-ce-ready='true']") ||
      host.querySelector("[data-ce-ready='true']");
    if (!editable) return;
    e.preventDefault();
  });

  // Triple-click selects the entire text of the editable element
  pfCanvas.addEventListener("click", (e) => {
    if (state.editMode !== "edit" || e.detail < 3) return;
    const host = e.target.closest("[data-el-id]");
    if (!host || host.classList.contains("free-el-icon")) return;
    const editable =
      (inlineEditingEl && inlineEditingEl.contains(e.target) ? inlineEditingEl : null) ||
      e.target.closest("[data-ce-ready='true']") ||
      host.querySelector("[data-ce-ready='true']");
    if (!editable) return;
    e.preventDefault();
    e.stopPropagation();
    enterInlineEditMode(editable, host);
    selectAllInEditable(editable);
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
      if (e.target.closest("a")) {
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
        if (state.richTextMap) {
          const oldPrefix = `free:${freeItem.id}:`;
          const newPrefix = `free:${created.id}:`;
          Object.keys(state.richTextMap).forEach((k) => {
            if (k.startsWith(oldPrefix)) {
              state.richTextMap[newPrefix + k.slice(oldPrefix.length)] = JSON.parse(
                JSON.stringify(state.richTextMap[k])
              );
            }
          });
        }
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
    btn.addEventListener("pointerdown", (e) => {
      if (btn.dataset.popTrigger === "color-text" && hasActiveTextSelection()) {
        e.preventDefault();
      }
    });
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
      enterInlineEditMode(editable, host);
      selectAllInEditable(editable);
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
    if (activePopColorProp === "color" && hasActiveTextSelection()) {
      applyInlineColorToSelection(val);
      return;
    }
    applyColorPropToSelected(activePopColorProp, val);
    syncFloatBarState();
  });
  sfbColorInput?.addEventListener("change", () => recordHistory());

  document.querySelectorAll("#sfbPopSwatches [data-pop-swatch]").forEach((btn) => {
    btn.addEventListener("pointerdown", (e) => {
      if (activePopColorProp === "color" && hasActiveTextSelection()) e.preventDefault();
    });
    btn.addEventListener("click", () => {
      const val = btn.dataset.popSwatch;
      if (activePopColorProp === "color" && hasActiveTextSelection()) {
        applyInlineColorToSelection(val === "transparent" ? null : val);
        if (val.startsWith("#")) {
          sfbColorInput.value = val;
          sfbColorHex.textContent = val.toUpperCase();
        } else {
          sfbColorHex.textContent = "NONE";
        }
        recordHistory();
        return;
      }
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

  sfbColorClearBtn?.addEventListener("pointerdown", (e) => {
    if (activePopColorProp === "color" && hasActiveTextSelection()) e.preventDefault();
  });
  sfbColorClearBtn?.addEventListener("click", () => {
    if (activePopColorProp === "color" && hasActiveTextSelection()) {
      applyInlineColorToSelection(null);
      recordHistory();
      return;
    }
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

  elTextColor?.addEventListener("input", (e) => {
    if (hasActiveTextSelection()) {
      applyInlineColorToSelection(e.target.value);
      if (selectedEls.length) syncInspectorColorRows(getElById(selectedEls[0]), getOverride(selectedEls[0]) || {});
      return;
    }
    applyColorPropToSelected("color", e.target.value);
    syncFloatBarState();
    updateElementInspector();
  });
  elTextColor?.addEventListener("change", () => recordHistory());

  elBgColor?.addEventListener("input", (e) => {
    applyColorPropToSelected("bg", e.target.value);
    syncFloatBarState();
    updateElementInspector();
  });
  elBgColor?.addEventListener("change", () => recordHistory());

  elBorderColor?.addEventListener("input", (e) => {
    applyColorPropToSelected("border", e.target.value);
    syncFloatBarState();
    updateElementInspector();
  });
  elBorderColor?.addEventListener("change", () => recordHistory());

  // Canva-style Direct Color Row Accordion Toggles (Text color | Background | Border)
  function toggleInspectorColorDrawer(propKey) {
    const allDrawers = elementInspector?.querySelectorAll("[data-color-drawer]") || [];
    const allRows = elementInspector?.querySelectorAll("[data-color-toggle]") || [];
    const targetDrawer = elementInspector?.querySelector(`[data-color-drawer="${propKey}"]`);
    const shouldOpen = targetDrawer ? targetDrawer.hidden : false;

    allDrawers.forEach((d) => {
      d.hidden = d !== targetDrawer || !shouldOpen;
    });
    allRows.forEach((r) => {
      const open = r.dataset.colorToggle === propKey && shouldOpen;
      r.classList.toggle("is-open", open);
      r.setAttribute("aria-expanded", String(open));
    });
  }

  elementInspector?.querySelectorAll("[data-color-toggle]").forEach((row) => {
    const propKey = row.dataset.colorToggle;
    row.addEventListener("pointerdown", (e) => {
      if (propKey === "color" && hasActiveTextSelection()) e.preventDefault();
    });
    row.addEventListener("click", (e) => {
      if (e.target.closest("[data-clear-color]")) return;
      toggleInspectorColorDrawer(propKey);
    });
    row.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggleInspectorColorDrawer(propKey);
      }
    });
  });

  // Per-property Color Clear Buttons (Text | Background | Border)
  elementInspector?.querySelectorAll("[data-clear-color]").forEach((btn) => {
    const propKey = btn.dataset.clearColor;
    btn.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      if (propKey === "color" && hasActiveTextSelection()) e.preventDefault();
    });
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (propKey === "color" && hasActiveTextSelection()) {
        applyInlineColorToSelection(null);
        if (selectedEls.length) syncInspectorColorRows(getElById(selectedEls[0]), getOverride(selectedEls[0]) || {});
        recordHistory();
        return;
      }
      selectedEls.forEach((id) => {
        const ov = ensureOverride(id);
        delete ov[propKey];
        if (propKey === "border") {
          delete ov.borderWidth;
          delete ov.borderStyle;
        }
        const domEl = getElById(id);
        if (domEl) applyOverrideToDom(domEl, id);
      });
      syncFloatBarState();
      updateElementInspector();
      recordHistory();
    });
  });

  // Direct Per-Property Quick Swatches (zero target-switching!)
  elementInspector?.querySelectorAll(".c-swatch[data-color-prop]").forEach((btn) => {
    const propKey = btn.dataset.colorProp;
    btn.addEventListener("pointerdown", (e) => {
      if (propKey === "color" && hasActiveTextSelection()) e.preventDefault();
    });
    btn.addEventListener("click", () => {
      const val = btn.dataset.swatch;
      if (propKey === "color" && hasActiveTextSelection()) {
        applyInlineColorToSelection(val === "transparent" ? null : val);
        if (selectedEls.length) syncInspectorColorRows(getElById(selectedEls[0]), getOverride(selectedEls[0]) || {});
        recordHistory();
        return;
      }
      if (propKey === "border" && val === "transparent") {
        selectedEls.forEach((id) => {
          const ov = ensureOverride(id);
          delete ov.border;
          delete ov.borderWidth;
          delete ov.borderStyle;
          const domEl = getElById(id);
          if (domEl) applyOverrideToDom(domEl, id);
        });
      } else {
        applyColorPropToSelected(propKey, val);
      }
      syncFloatBarState();
      updateElementInspector();
      recordHistory();
    });
  });

  // 1-Click Gradient Fill Swatches (inside Background drawer)
  document.querySelectorAll("#elGradSwatches .g-swatch").forEach((btn) => {
    btn.addEventListener("click", () => {
      applyColorPropToSelected("bg", btn.dataset.grad);
      syncFloatBarState();
      updateElementInspector();
      recordHistory();
    });
  });

  document.getElementById("elClearColorsBtn")?.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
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
      updateElementInspector();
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
    if (iconLinkModal && !iconLinkModal.hidden) {
      if (e.key === "Escape") closeIconLinkModal();
      return;
    }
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
  studio.syncInlineRichText = syncInlineRichText;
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

  renderIconCatalog();
  populateIconSelectDropdown();
  renderAnimationPresets();
  tagAndHydrateElements();
  recordHistory();
})();
