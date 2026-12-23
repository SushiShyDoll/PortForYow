/* ==========================================================================
   PortForYow Web Studio — Cloud Sync & "Your PortForYows" Integration
   ========================================================================== */
(() => {
  const PFAuth = window.PFAuth;
  const PFPortfolios = window.PFPortfolios;
  const studio = window.__pfStudio;
  if (!PFAuth || !PFPortfolios || !studio) return;

  const DRAFT_STORAGE_KEY = "pf_pending_studio_draft_v1";

  const params = new URLSearchParams(window.location.search);
  if (params.get("embed") === "1") return;
  let activePortfolioId = params.get("id") || null;
  const initTemplate = params.get("initTemplate") || null;
  const restoreDraft = params.get("restoreDraft") === "1";

  let currentUser = null;
  let activeRecord = null;
  let isSaving = false;

  const saveBtn = document.getElementById("saveCloudBtn");
  const saveBtnLabel = document.getElementById("saveCloudLabel");
  const portfoliosNavLink = document.getElementById("studioPortfoliosLink");
  const publishBtn = document.getElementById("publishStudioBtn");

  function setSaveState(stateKey, customText) {
    if (!saveBtn || !saveBtnLabel) return;
    saveBtn.dataset.sync = stateKey;
    if (customText) {
      saveBtnLabel.textContent = customText;
      return;
    }
    const labels = {
      idle: currentUser ? "Save" : "Sign in to Save",
      saving: "Saving...",
      saved: "Saved ✓",
      dirty: "Save*",
      error: "Retry Save",
    };
    saveBtnLabel.textContent = labels[stateKey] || "Save";
  }

  function buildPayload(overrides = {}) {
    const snap = studio.serializePortfolioData();
    const title = String(overrides.name ?? snap.title ?? activeRecord?.name ?? "Untitled PortForYow").trim() || "Untitled PortForYow";
    const handle = PFAuth.slugifyHandle(overrides.handle ?? snap.handle ?? activeRecord?.handle ?? title);
    const theme = snap.theme || {};
    const sectionCount = Array.isArray(snap.sections) ? snap.sections.length : 0;

    return {
      name: title,
      handle,
      description: overrides.description ?? activeRecord?.description ?? "",
      template_id: overrides.template_id ?? activeRecord?.template_id ?? null,
      mode: snap.mode || "blank",
      status: overrides.status ?? activeRecord?.status ?? "draft",
      theme_bg: theme.bg || "#111111",
      theme_accent: theme.accent || "#4E7276",
      theme_text: theme.text || "#E8E8E8",
      section_count: sectionCount,
      data: {
        ...snap,
        title,
        handle,
      },
    };
  }

  async function saveToCloud({ statusOverride, silent = false } = {}) {
    if (isSaving) return null;

    if (!currentUser) {
      // Stash draft in sessionStorage so nothing is lost across sign-in
      try {
        sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(buildPayload()));
      } catch (_) {}
      const nextUrl = "studio.html?restoreDraft=1";
      window.location.href = `login.html?next=${encodeURIComponent(nextUrl)}`;
      return null;
    }

    isSaving = true;
    setSaveState("saving");
    if (saveBtn) saveBtn.disabled = true;

    try {
      const payload = buildPayload(statusOverride ? { status: statusOverride } : {});
      let saved;

      if (activePortfolioId) {
        saved = await PFPortfolios.update(activePortfolioId, payload);
      } else {
        saved = await PFPortfolios.create(payload);
        activePortfolioId = saved.id;
        const cleanUrl = `studio.html?id=${encodeURIComponent(saved.id)}`;
        window.history.replaceState({}, "", cleanUrl);
      }

      activeRecord = saved;
      setSaveState("saved");

      if (!silent) {
        studio.showMeyuToast?.({
          pose: "celebrating",
          tone: "success",
          title: statusOverride === "published" ? "Published & saved to Your PortForYows" : "Saved to Your PortForYows",
          message: `"${saved.name}" is synced to your account.`,
          duration: 3000,
        });
      }
      return saved;
    } catch (err) {
      setSaveState("error");
      studio.showMeyuToast?.({
        pose: "confused",
        tone: "error",
        title: "Cloud save failed",
        message: err?.message || "Couldn't save right now. Try again in a moment.",
        duration: 4200,
      });
      return null;
    } finally {
      isSaving = false;
      if (saveBtn) saveBtn.disabled = false;
    }
  }

  // Save button click
  saveBtn?.addEventListener("click", () => {
    saveToCloud();
  });

  // Ctrl+S / Cmd+S shortcut
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
      e.preventDefault();
      saveToCloud();
    }
  });

  // Also sync status = "published" when user clicks Publish in Studio
  publishBtn?.addEventListener("click", () => {
    if (!currentUser) return;
    if (studio.state.sections.length === 0 && studio.state.freeElements.length === 0) return;
    saveToCloud({ statusOverride: "published", silent: true });
  });

  // Mark dirty when history records an edit
  const origRecordHistory = studio.recordHistory;
  if (typeof origRecordHistory === "function") {
    studio.recordHistory = function wrappedRecordHistory(...args) {
      const result = origRecordHistory.apply(this, args);
      if (currentUser && !isSaving) {
        setSaveState("dirty");
      }
      return result;
    };
  }

  // Bootstrap auth + hydrate portfolio if ?id= or ?restoreDraft=1
  (async () => {
    const session = await PFAuth.getSession();
    currentUser = session?.user || null;

    if (portfoliosNavLink) {
      portfoliosNavLink.href = currentUser ? "portfolios.html" : "login.html?next=portfolios.html";
      portfoliosNavLink.title = currentUser
        ? `Open Your PortForYows (${PFAuth.getUserDisplayName(currentUser)})`
        : "Sign in to view Your PortForYows";
    }
    setSaveState("idle");

    // Case 1: Opening a specific saved portfolio from "Your PortForYows"
    if (activePortfolioId) {
      if (!currentUser) {
        const nextUrl = window.location.pathname.split("/").pop() + window.location.search;
        window.location.replace(`login.html?next=${encodeURIComponent(PFAuth.sanitizeNextPath(nextUrl, "portfolios.html"))}`);
        return;
      }

      try {
        const record = await PFPortfolios.get(activePortfolioId);
        activeRecord = record;

        const hasSavedCanvas =
          record.data &&
          typeof record.data === "object" &&
          (Array.isArray(record.data.sections) || record.data.theme);

        if (initTemplate && !hasSavedCanvas && studio.TEMPLATES.some((t) => t.id === initTemplate)) {
          // Initialize chosen template from "New PortForYow" modal, preserving user's name & handle
          studio.applyTemplate(initTemplate);
          studio.state.title = record.name || studio.state.title;
          studio.state.handle = record.handle || studio.state.handle;
          const titleInput = document.getElementById("pageTitleInput");
          const handleInput = document.getElementById("studioHandle");
          if (titleInput) titleInput.value = studio.state.title;
          if (handleInput) handleInput.value = studio.state.handle;
          studio.renderPortfolio();

          // Clean initTemplate param and save initial template state
          window.history.replaceState({}, "", `studio.html?id=${encodeURIComponent(record.id)}`);
          await saveToCloud({ silent: true });
        } else {
          studio.hydratePortfolioData(record);
          setSaveState("saved");
        }
      } catch (err) {
        studio.showMeyuToast?.({
          pose: "confused",
          tone: "error",
          title: "Couldn't open that PortForYow",
          message: err?.message || "It may have been deleted or belongs to another account.",
          duration: 4500,
        });
        activePortfolioId = null;
      }
      return;
    }

    // Case 2: Returning from login after stashing a draft
    if (restoreDraft && currentUser) {
      try {
        const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
        if (raw) {
          sessionStorage.removeItem(DRAFT_STORAGE_KEY);
          const draft = JSON.parse(raw);
          studio.hydratePortfolioData(draft);
          await saveToCloud();
        }
      } catch (_) {}
    }
  })();
})();
