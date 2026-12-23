/* ==========================================================================
   PortForYow — "Your PortForYows" Full CRUD Dashboard Controller
   ========================================================================== */
(() => {
  const PFAuth = window.PFAuth;
  const PFPortfolios = window.PFPortfolios;
  if (!PFAuth || !PFPortfolios) return;

  let currentUser = null;
  let portfolios = [];
  let activeFilter = "all"; // 'all' | 'published' | 'draft'
  let searchQuery = "";
  let sortBy = "updated"; // 'updated' | 'newest' | 'name'
  let selectedTemplateId = "blank";
  let handleManuallyEdited = false;
  let pendingDeleteId = null;
  let createAction = "studio";
  let toastTimer = null;

  // DOM References
  const userAvatar = document.getElementById("userAvatar");
  const userName = document.getElementById("userName");
  const userEmail = document.getElementById("userEmail");
  const signOutBtn = document.getElementById("signOutBtn");
  const statsLine = document.getElementById("portfolioStatsLine");

  const loadingGrid = document.getElementById("loadingGrid");
  const portfoliosGrid = document.getElementById("portfoliosGrid");
  const emptyState = document.getElementById("emptyState");
  const emptyTitle = document.getElementById("emptyTitle");
  const emptyDesc = document.getElementById("emptyDesc");
  const emptyCreateBtn = document.getElementById("emptyCreateBtn");
  const emptyResetFiltersBtn = document.getElementById("emptyResetFiltersBtn");

  const searchInput = document.getElementById("searchInput");
  const filterPills = Array.from(document.querySelectorAll(".filter-pill"));
  const sortSelect = document.getElementById("sortSelect");
  const countAll = document.getElementById("countAll");
  const countPublished = document.getElementById("countPublished");
  const countDraft = document.getElementById("countDraft");

  // Create Modal
  const newPortfolioBtn = document.getElementById("newPortfolioBtn");
  const createModal = document.getElementById("createModal");
  const createForm = document.getElementById("createForm");
  const createName = document.getElementById("createName");
  const createHandle = document.getElementById("createHandle");
  const createDescription = document.getElementById("createDescription");
  const createError = document.getElementById("createError");
  const templatePicker = document.getElementById("templatePicker");
  const createOnlyBtn = document.getElementById("createOnlyBtn");
  const createAndOpenBtn = document.getElementById("createAndOpenBtn");

  // Edit Modal
  const editModal = document.getElementById("editModal");
  const editForm = document.getElementById("editForm");
  const editId = document.getElementById("editId");
  const editName = document.getElementById("editName");
  const editHandle = document.getElementById("editHandle");
  const editDescription = document.getElementById("editDescription");
  const editStatus = document.getElementById("editStatus");
  const editError = document.getElementById("editError");
  const editSaveBtn = document.getElementById("editSaveBtn");

  // Delete Modal
  const deleteModal = document.getElementById("deleteModal");
  const deleteTargetName = document.getElementById("deleteTargetName");
  const deleteError = document.getElementById("deleteError");
  const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");

  // Toast
  const dashToast = document.getElementById("dashToast");
  const dashToastMeyu = document.getElementById("dashToastMeyu");
  const dashToastTitle = document.getElementById("dashToastTitle");
  const dashToastMsg = document.getElementById("dashToastMsg");
  const dashToastClose = document.getElementById("dashToastClose");

  window.MeyuMascot?.preload(["welcome", "celebrating", "confused", "presenting", "working"]);

  function showToast({ pose = "celebrating", title = "Done", message = "", error = false }) {
    if (!dashToast) return;
    dashToast.classList.toggle("is-error", Boolean(error));
    if (dashToastTitle) dashToastTitle.textContent = title;
    if (dashToastMsg) dashToastMsg.textContent = message;
    if (dashToastMeyu && typeof dashToastMeyu.setPose === "function") {
      dashToastMeyu.setPose(pose);
    }
    dashToast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      dashToast.hidden = true;
    }, 3800);
  }

  dashToastClose?.addEventListener("click", () => {
    dashToast.hidden = true;
  });

  function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.hidden = true;
    if ([createModal, editModal, deleteModal].every((m) => !m || m.hidden)) {
      document.body.style.overflow = "";
    }
  }

  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
  });

  [createModal, editModal, deleteModal].forEach((overlay) => {
    overlay?.addEventListener("click", (e) => {
      if (e.target === overlay) closeModal(overlay.id);
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      [createModal, editModal, deleteModal].forEach((m) => {
        if (m && !m.hidden) closeModal(m.id);
      });
    }
  });

  function renderUserHeader(user) {
    const display = PFAuth.getUserDisplayName(user);
    const initials = PFAuth.getUserInitials(user);
    const avatarUrl = PFAuth.getUserAvatar(user);

    if (userName) userName.textContent = display;
    if (userEmail) userEmail.textContent = user.email || "";
    if (userAvatar) {
      if (avatarUrl) {
        userAvatar.innerHTML = `<img src="${PFAuth.escapeHtml(avatarUrl)}" alt="${PFAuth.escapeHtml(display)}" referrerpolicy="no-referrer" />`;
      } else {
        userAvatar.textContent = initials;
      }
    }
  }

  function renderTemplatePicker() {
    if (!templatePicker) return;
    templatePicker.innerHTML = PFAuth.STARTER_TEMPLATES.map((tpl) => {
      const selected = tpl.id === selectedTemplateId;
      return `
        <button
          type="button"
          class="tpl-option ${selected ? "is-selected" : ""}"
          data-tpl-id="${PFAuth.escapeHtml(tpl.id)}"
          role="radio"
          aria-checked="${selected}"
        >
          <div class="tpl-swatch-row">
            <span class="tpl-swatch" style="background:${PFAuth.escapeHtml(tpl.bg)}">
              <span class="tpl-swatch-dot" style="background:${PFAuth.escapeHtml(tpl.accent)}"></span>
            </span>
            <strong>${PFAuth.escapeHtml(tpl.name)}</strong>
          </div>
          <small>${PFAuth.escapeHtml(tpl.tagline)}</small>
        </button>
      `;
    }).join("");

    templatePicker.querySelectorAll("[data-tpl-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedTemplateId = btn.dataset.tplId;
        renderTemplatePicker();
      });
    });
  }

  function openCreateModal() {
    if (createError) createError.hidden = true;
    createForm?.reset();
    handleManuallyEdited = false;
    selectedTemplateId = "blank";
    renderTemplatePicker();
    openModal("createModal");
    setTimeout(() => createName?.focus(), 40);
  }

  newPortfolioBtn?.addEventListener("click", openCreateModal);
  emptyCreateBtn?.addEventListener("click", openCreateModal);

  createName?.addEventListener("input", () => {
    if (!handleManuallyEdited && createHandle) {
      createHandle.value = PFAuth.slugifyHandle(createName.value, "");
    }
  });

  createHandle?.addEventListener("input", () => {
    handleManuallyEdited = createHandle.value.trim().length > 0;
  });

  createOnlyBtn?.addEventListener("click", () => {
    createAction = "stay";
  });
  createAndOpenBtn?.addEventListener("click", () => {
    createAction = "studio";
  });

  function updateStatsAndCounts() {
    const total = portfolios.length;
    const pubCount = portfolios.filter((p) => p.status === "published").length;
    const draftCount = total - pubCount;

    if (countAll) countAll.textContent = String(total);
    if (countPublished) countPublished.textContent = String(pubCount);
    if (countDraft) countDraft.textContent = String(draftCount);

    if (statsLine) {
      if (total === 0) {
        statsLine.textContent = "No portfolios yet — create your first PortForYow to begin.";
      } else {
        const noun = total === 1 ? "portfolio" : "portfolios";
        statsLine.textContent = `${total} ${noun} · ${pubCount} published · ${draftCount} ${draftCount === 1 ? "draft" : "drafts"}`;
      }
    }
  }

  function getFilteredPortfolios() {
    const q = searchQuery.trim().toLowerCase();
    let list = portfolios.filter((p) => {
      if (activeFilter === "published" && p.status !== "published") return false;
      if (activeFilter === "draft" && p.status !== "draft") return false;
      if (!q) return true;
      return (
        (p.name || "").toLowerCase().includes(q) ||
        (p.handle || "").toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q) ||
        (p.template_id || "").toLowerCase().includes(q)
      );
    });

    list = [...list].sort((a, b) => {
      if (sortBy === "name") {
        return (a.name || "").localeCompare(b.name || "");
      }
      if (sortBy === "newest") {
        return new Date(b.created_at || 0) - new Date(a.created_at || 0);
      }
      return new Date(b.updated_at || 0) - new Date(a.updated_at || 0);
    });
    return list;
  }

  function getModeLabel(p) {
    if (p.template_id && p.template_id !== "blank") {
      const found = PFAuth.STARTER_TEMPLATES.find((t) => t.id === p.template_id);
      if (found) return found.name;
    }
    if (p.mode === "surprise") return "Surprise Me";
    if (p.mode === "template") return "Template";
    return "Blank Canvas";
  }

  function renderPortfolios() {
    updateStatsAndCounts();
    if (loadingGrid) loadingGrid.hidden = true;

    const list = getFilteredPortfolios();
    const isFiltering = Boolean(searchQuery.trim()) || activeFilter !== "all";

    if (list.length === 0) {
      if (portfoliosGrid) portfoliosGrid.hidden = true;
      if (emptyState) emptyState.hidden = false;
      if (isFiltering) {
        if (emptyTitle) emptyTitle.textContent = "No matching PortForYows";
        if (emptyDesc) emptyDesc.textContent = "Try a different search term or clear your status filter.";
        if (emptyResetFiltersBtn) emptyResetFiltersBtn.hidden = false;
      } else {
        if (emptyTitle) emptyTitle.textContent = "Create your first PortForYow";
        if (emptyDesc) {
          emptyDesc.textContent =
            "Build as many portfolios as you need—tailor one for engineering, another for design, or keep drafts for experiments.";
        }
        if (emptyResetFiltersBtn) emptyResetFiltersBtn.hidden = true;
      }
      return;
    }

    if (emptyState) emptyState.hidden = true;
    if (!portfoliosGrid) return;
    portfoliosGrid.hidden = false;

    const cardsHtml = list
      .map((p) => {
        const bg = p.theme_bg || "#111111";
        const accent = p.theme_accent || "#4E7276";
        const text = p.theme_text || "#E8E8E8";
        const isPub = p.status === "published";
        const sections = Number(p.section_count) || 0;
        const secLabel = sections === 0 ? "Empty canvas" : `${sections} ${sections === 1 ? "section" : "sections"}`;
        const studioUrl = `studio.html?id=${encodeURIComponent(p.id)}`;

        return `
          <article class="pf-card" data-portfolio-id="${PFAuth.escapeHtml(p.id)}">
            <a
              href="${studioUrl}"
              class="pf-preview"
              style="background:${PFAuth.escapeHtml(bg)};color:${PFAuth.escapeHtml(text)}"
              aria-label="Open ${PFAuth.escapeHtml(p.name)} in Web Studio"
            >
              <div class="pf-preview-top">
                <span class="status-badge ${isPub ? "is-published" : "is-draft"}">
                  <span class="dot" aria-hidden="true"></span>
                  <span>${isPub ? "Published" : "Draft"}</span>
                </span>
                <span class="pf-mode-tag">${PFAuth.escapeHtml(getModeLabel(p))}</span>
              </div>

              <div class="pf-mini-canvas" aria-hidden="true">
                <div class="pf-mini-title">${PFAuth.escapeHtml(p.name)}</div>
                <div class="pf-mini-bars">
                  <span class="pf-mini-bar is-accent" style="background:${PFAuth.escapeHtml(accent)}"></span>
                  <span class="pf-mini-bar"></span>
                  <span class="pf-mini-bar"></span>
                </div>
              </div>

              <div class="pf-preview-overlay">
                <span class="pf-preview-cta">Open in Web Studio ↗</span>
              </div>
            </a>

            <div class="pf-body">
              <div class="pf-title-row">
                <h2 class="pf-name">${PFAuth.escapeHtml(p.name)}</h2>
              </div>
              <span class="pf-handle">portforyow.com/${PFAuth.escapeHtml(p.handle || "my-portfolio")}</span>
              <p class="pf-desc">${
                p.description
                  ? PFAuth.escapeHtml(p.description)
                  : '<span style="color:var(--ink-muted);font-style:italic">No description yet</span>'
              }</p>
              <div class="pf-meta-row">
                <span>${PFAuth.escapeHtml(secLabel)}</span>
                <span>Updated ${PFAuth.escapeHtml(PFAuth.formatRelativeTime(p.updated_at))}</span>
              </div>
            </div>

            <div class="pf-actions">
              <a href="${studioUrl}" class="btn btn-primary btn-sm">Open Studio</a>
              <div class="pf-actions-right">
                <button type="button" class="pf-action-btn" data-edit-id="${PFAuth.escapeHtml(p.id)}" title="Edit details">Edit</button>
                <button type="button" class="pf-action-btn" data-dup-id="${PFAuth.escapeHtml(p.id)}" title="Duplicate portfolio">Duplicate</button>
                <button type="button" class="pf-action-btn is-danger" data-del-id="${PFAuth.escapeHtml(p.id)}" title="Delete portfolio">Delete</button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    const newCardHtml = `
      <button type="button" class="pf-new-card" id="gridNewCardBtn">
        <span class="pf-new-plus" aria-hidden="true">+</span>
        <strong>New PortForYow</strong>
        <span>Start blank or choose from 10 distinct portfolio worlds.</span>
      </button>
    `;

    portfoliosGrid.innerHTML = cardsHtml + newCardHtml;

    // Bind card actions
    document.getElementById("gridNewCardBtn")?.addEventListener("click", openCreateModal);

    portfoliosGrid.querySelectorAll("[data-edit-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = portfolios.find((p) => p.id === btn.dataset.editId);
        if (item) openEditModal(item);
      });
    });

    portfoliosGrid.querySelectorAll("[data-dup-id]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const item = portfolios.find((p) => p.id === btn.dataset.dupId);
        if (!item) return;
        btn.disabled = true;
        btn.textContent = "Copying...";
        try {
          const created = await PFPortfolios.duplicate(item);
          portfolios.unshift(created);
          renderPortfolios();
          showToast({
            pose: "celebrating",
            title: "PortForYow duplicated",
            message: `Created "${created.name}".`,
          });
        } catch (err) {
          showToast({
            pose: "confused",
            title: "Could not duplicate",
            message: err.message || "Please try again.",
            error: true,
          });
          btn.disabled = false;
          btn.textContent = "Duplicate";
        }
      });
    });

    portfoliosGrid.querySelectorAll("[data-del-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = portfolios.find((p) => p.id === btn.dataset.delId);
        if (item) openDeleteModal(item);
      });
    });
  }

  /* ========================================================================
     CREATE HANDLER
     ======================================================================== */
  createForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (createError) createError.hidden = true;

    const name = createName?.value.trim() || "";
    if (!name) {
      if (createError) {
        createError.textContent = "Please give your PortForYow a name.";
        createError.hidden = false;
      }
      createName?.focus();
      return;
    }

    const handle = PFAuth.slugifyHandle(createHandle?.value || name);
    const description = createDescription?.value.trim() || "";
    const tpl = PFAuth.STARTER_TEMPLATES.find((t) => t.id === selectedTemplateId) || PFAuth.STARTER_TEMPLATES[0];

    const activeBtn = createAction === "stay" ? createOnlyBtn : createAndOpenBtn;
    if (createOnlyBtn) createOnlyBtn.disabled = true;
    if (createAndOpenBtn) createAndOpenBtn.disabled = true;
    const prevText = activeBtn?.textContent;
    if (activeBtn) activeBtn.textContent = "Creating...";

    try {
      const created = await PFPortfolios.create({
        name,
        handle,
        description,
        template_id: tpl.id === "blank" ? null : tpl.id,
        mode: tpl.mode,
        status: "draft",
        theme_bg: tpl.bg,
        theme_accent: tpl.accent,
        theme_text: tpl.text,
        section_count: 0,
        data: {},
      });

      if (createAction === "studio") {
        const tplQuery = tpl.id && tpl.id !== "blank" ? `&initTemplate=${encodeURIComponent(tpl.id)}` : "";
        window.location.href = `studio.html?id=${encodeURIComponent(created.id)}${tplQuery}`;
        return;
      }

      portfolios.unshift(created);
      closeModal("createModal");
      renderPortfolios();
      showToast({
        pose: "celebrating",
        title: "PortForYow created",
        message: `"${created.name}" was added to Your PortForYows.`,
      });
    } catch (err) {
      if (createError) {
        createError.textContent = err.message || "Failed to create portfolio.";
        createError.hidden = false;
      }
    } finally {
      if (createOnlyBtn) createOnlyBtn.disabled = false;
      if (createAndOpenBtn) createAndOpenBtn.disabled = false;
      if (activeBtn && prevText) activeBtn.textContent = prevText;
    }
  });

  /* ========================================================================
     UPDATE HANDLER
     ======================================================================== */
  function openEditModal(item) {
    if (editError) editError.hidden = true;
    if (editId) editId.value = item.id;
    if (editName) editName.value = item.name || "";
    if (editHandle) editHandle.value = item.handle || "";
    if (editDescription) editDescription.value = item.description || "";
    if (editStatus) editStatus.value = item.status === "published" ? "published" : "draft";
    openModal("editModal");
    setTimeout(() => editName?.focus(), 40);
  }

  editForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (editError) editError.hidden = true;

    const id = editId?.value;
    const name = editName?.value.trim() || "";
    if (!id || !name) {
      if (editError) {
        editError.textContent = "Portfolio name cannot be empty.";
        editError.hidden = false;
      }
      return;
    }

    const existing = portfolios.find((p) => p.id === id);
    const nextHandle = PFAuth.slugifyHandle(editHandle?.value || name);
    const nextDesc = editDescription?.value.trim() || "";
    const nextStatus = editStatus?.value === "published" ? "published" : "draft";

    // Keep embedded studio JSON title & handle in sync too
    const nextData = existing?.data && typeof existing.data === "object"
      ? { ...existing.data, title: name, handle: nextHandle }
      : undefined;

    if (editSaveBtn) {
      editSaveBtn.disabled = true;
      editSaveBtn.textContent = "Saving...";
    }

    try {
      const updated = await PFPortfolios.update(id, {
        name,
        handle: nextHandle,
        description: nextDesc,
        status: nextStatus,
        ...(nextData ? { data: nextData } : {}),
      });
      portfolios = portfolios.map((p) => (p.id === id ? updated : p));
      closeModal("editModal");
      renderPortfolios();
      showToast({
        pose: "presenting",
        title: "Details updated",
        message: `Saved changes to "${updated.name}".`,
      });
    } catch (err) {
      if (editError) {
        editError.textContent = err.message || "Could not update portfolio.";
        editError.hidden = false;
      }
    } finally {
      if (editSaveBtn) {
        editSaveBtn.disabled = false;
        editSaveBtn.textContent = "Save Changes";
      }
    }
  });

  /* ========================================================================
     DELETE HANDLER
     ======================================================================== */
  function openDeleteModal(item) {
    pendingDeleteId = item.id;
    if (deleteError) deleteError.hidden = true;
    if (deleteTargetName) deleteTargetName.textContent = item.name || "Untitled PortForYow";
    openModal("deleteModal");
  }

  confirmDeleteBtn?.addEventListener("click", async () => {
    if (!pendingDeleteId) return;
    if (deleteError) deleteError.hidden = true;

    const target = portfolios.find((p) => p.id === pendingDeleteId);
    confirmDeleteBtn.disabled = true;
    confirmDeleteBtn.textContent = "Deleting...";

    try {
      await PFPortfolios.remove(pendingDeleteId);
      portfolios = portfolios.filter((p) => p.id !== pendingDeleteId);
      pendingDeleteId = null;
      closeModal("deleteModal");
      renderPortfolios();
      showToast({
        pose: "working",
        title: "PortForYow deleted",
        message: target ? `Removed "${target.name}".` : "Portfolio deleted.",
      });
    } catch (err) {
      if (deleteError) {
        deleteError.textContent = err.message || "Could not delete portfolio.";
        deleteError.hidden = false;
      }
    } finally {
      confirmDeleteBtn.disabled = false;
      confirmDeleteBtn.textContent = "Delete Permanently";
    }
  });

  /* ========================================================================
     SEARCH, FILTER, SORT & SIGN OUT
     ======================================================================== */
  searchInput?.addEventListener("input", () => {
    searchQuery = searchInput.value;
    renderPortfolios();
  });

  filterPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      activeFilter = pill.dataset.filter || "all";
      filterPills.forEach((btn) => {
        const active = btn === pill;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", String(active));
      });
      renderPortfolios();
    });
  });

  sortSelect?.addEventListener("change", () => {
    sortBy = sortSelect.value;
    renderPortfolios();
  });

  emptyResetFiltersBtn?.addEventListener("click", () => {
    searchQuery = "";
    activeFilter = "all";
    if (searchInput) searchInput.value = "";
    filterPills.forEach((btn) => {
      const active = btn.dataset.filter === "all";
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    renderPortfolios();
  });

  signOutBtn?.addEventListener("click", async () => {
    signOutBtn.disabled = true;
    signOutBtn.textContent = "Signing out...";
    try {
      await PFAuth.signOut();
      window.location.replace("login.html");
    } catch (err) {
      signOutBtn.disabled = false;
      signOutBtn.textContent = "Sign Out";
      showToast({
        pose: "confused",
        title: "Sign out failed",
        message: err.message || "Please try again.",
        error: true,
      });
    }
  });

  /* ========================================================================
     BOOTSTRAP (AUTH GUARD + FETCH PORTFOLIOS)
     ======================================================================== */
  async function loadPortfolios() {
    try {
      portfolios = await PFPortfolios.list();
      renderPortfolios();
    } catch (err) {
      if (loadingGrid) loadingGrid.hidden = true;
      showToast({
        pose: "confused",
        title: "Couldn't load Your PortForYows",
        message: err.message || "Check your connection and refresh.",
        error: true,
      });
    }
  }

  (async () => {
    const session = await PFAuth.requireAuth("portfolios.html");
    if (!session?.user) return;
    currentUser = session.user;
    renderUserHeader(currentUser);
    await loadPortfolios();

    PFAuth.onAuthStateChange((event, nextSession) => {
      if (event === "SIGNED_OUT" || !nextSession) {
        window.location.replace("login.html");
      }
    });
  })();
})();
