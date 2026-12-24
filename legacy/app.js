(() => {
  /* =========================================================================
     1. Sticky Masthead Scroll State & Accessible Mobile Navigation
     ========================================================================= */
  const masthead = document.getElementById("masthead");
  const menuToggle = document.getElementById("menuToggle");
  const mobileMenu = document.getElementById("mobileMenu");

  if (masthead) {
    const syncMasthead = () => {
      masthead.classList.toggle("is-scrolled", window.scrollY > 12);
    };
    syncMasthead();
    window.addEventListener("scroll", syncMasthead, { passive: true });
  }

  function setMenuOpen(open) {
    if (!menuToggle || !mobileMenu) return;
    mobileMenu.hidden = !open;
    menuToggle.setAttribute("aria-expanded", String(open));
  }

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener("click", () => {
      const isOpen = !mobileMenu.hidden;
      setMenuOpen(!isOpen);
    });

    mobileMenu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setMenuOpen(false));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !mobileMenu.hidden) {
        setMenuOpen(false);
        menuToggle.focus();
      }
    });
  }

  /* =========================================================================
     2. Hero Mascot Specimen Selector (Meyu Pose Sync)
     ========================================================================= */
  const trayTabs = Array.from(document.querySelectorAll(".tray-tab"));
  const trayCaption = document.getElementById("trayCaption");
  const heroMeyu = document.getElementById("heroMeyu");

  const SPECIMEN_COPY = {
    code: "<strong>Projects &amp; Code:</strong> Showcase live case studies, repositories, and shipped builds cleanly.",
    profile: "<strong>Personal Identity:</strong> Introduce your craft, bio, and availability with balanced editorial type.",
    gallery: "<strong>Visual Work:</strong> Frame photography, UI screens, and design artifacts without clutter.",
    briefcase: "<strong>Experience &amp; Roles:</strong> Present career milestones, skills, and credentials at a glance.",
  };

  const SPECIMEN_POSES = {
    code: "working",
    profile: "welcome",
    gallery: "presenting",
    briefcase: "encouraging",
  };

  window.MeyuMascot?.preload(["welcome", "working", "presenting", "encouraging"]);

  trayTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const key = tab.dataset.specimen;
      trayTabs.forEach((btn) => {
        const active = btn === tab;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", String(active));
      });
      if (trayCaption && SPECIMEN_COPY[key]) {
        trayCaption.innerHTML = SPECIMEN_COPY[key];
      }
      if (heroMeyu && SPECIMEN_POSES[key] && typeof heroMeyu.setPose === "function") {
        heroMeyu.setPose(SPECIMEN_POSES[key]);
      }
    });
  });

  /* =========================================================================
     3. How It Works — Step 2 Interactive Tone Switcher & Step 3 URL Preview
     ========================================================================= */
  const stepStylePreview = document.getElementById("stepStylePreview");
  const stepStyleBtns = Array.from(document.querySelectorAll("[data-step-style]"));

  stepStyleBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const style = btn.dataset.stepStyle;
      if (stepStylePreview && style) {
        stepStylePreview.dataset.style = style;
      }
      stepStyleBtns.forEach((item) => {
        const active = item === btn;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-pressed", String(active));
      });
    });
  });

  const demoHandleInput = document.getElementById("demoHandleInput");
  const demoHandleReadout = document.getElementById("demoHandleReadout");

  if (demoHandleInput && demoHandleReadout) {
    demoHandleInput.addEventListener("input", () => {
      const clean = demoHandleInput.value
        .toLowerCase()
        .replace(/[^a-z0-9-_]/g, "");
      demoHandleReadout.textContent = clean
        ? `Ready at /${clean}`
        : "Type a handle to preview";
    });
  }

  /* =========================================================================
     4. Features — Interactive Responsive Breakpoint Preview Bench
     ========================================================================= */
  const benchFrame = document.getElementById("benchFrame");
  const benchBtns = Array.from(document.querySelectorAll(".bench-btn"));

  benchBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const vp = btn.dataset.vp;
      if (benchFrame && vp) {
        benchFrame.dataset.vp = vp;
      }
      benchBtns.forEach((item) => {
        const active = item === btn;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-pressed", String(active));
      });
    });
  });

  /* =========================================================================
     5. Portfolio Showcase — 15 Custom-Styled Personas, Filters & Live Inspector
     ========================================================================= */
  const galleryWall = document.getElementById("galleryWall");
  const filterLinks = Array.from(document.querySelectorAll(".filter-link"));
  const catalog = Array.isArray(window.PORTFORYOW_CATALOG) ? window.PORTFORYOW_CATALOG : [];

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderShowcaseFrame(item) {
    const p = item.persona;
    const fullName = `${p.firstName} ${p.lastName}`;
    const avatarImg = `<img class="pf-avatar-img" src="${escapeHtml(p.portrait)}" alt="${escapeHtml(fullName)}" loading="lazy" />`;

    switch (item.id) {
      case "terminal-cli":
        return `
          <div class="piece-frame frame-terminal">
            <div class="pf-mini-nav pf-term-nav">
              <span class="term-dots-mini"><i></i><i></i><i></i><em>${escapeHtml(p.terminalHost || "devon@box")}</em></span>
              <span class="pf-term-up">${escapeHtml(p.terminalUptime || "up 412d")}</span>
            </div>
            <div class="pf-term-grid">
              <div class="pf-term-lines">
                <div class="pf-term-cmd"><span>$</span> whoami <b class="pf-term-cur"></b></div>
                <div>&gt; ${escapeHtml(fullName.toLowerCase())} :: ${escapeHtml(p.roleTitle)}</div>
                <div>&gt; loc :: ${escapeHtml(p.location)}</div>
                <div class="pf-term-cmd" style="margin-top:8px"><span>$</span> ls projects/</div>
                <div class="pf-term-dirs">
                  <span>tracegrid/</span><span>vault-sh/</span><span>wasm-cage/</span>
                </div>
              </div>
              <div class="pf-term-id">
                <div class="pf-term-avatar">${avatarImg}</div>
                <small>UID // 1000</small>
                <strong>${escapeHtml(fullName)}</strong>
              </div>
            </div>
          </div>`;

      case "neo-brutal-zine":
        return `
          <div class="piece-frame frame-brutal">
            <div class="pf-brutal-ribbon">
              <span>${escapeHtml(p.location.toUpperCase())}</span>
              <span class="is-pink">WEBGL + SHADERS</span>
              <span>ISSUE '26</span>
            </div>
            <div class="pf-brutal-body">
              <div>
                <div class="pf-brutal-title">${escapeHtml(p.headline)}</div>
                <div class="pf-brutal-tags">
                  ${(p.projects || []).slice(0, 2).map((pr) => `<span>${escapeHtml(pr.title)}</span>`).join("")}
                </div>
              </div>
              <div class="pf-brutal-portrait">
                ${avatarImg}
                <small>${escapeHtml(p.firstName.toUpperCase())}</small>
              </div>
            </div>
          </div>`;

      case "wabi-sabi-zen":
        return `
          <div class="piece-frame frame-wabi">
            <div class="pf-wabi-grid">
              <div class="pf-wabi-rail">
                <span class="pf-wabi-vert">${escapeHtml(p.zenVertical || "間 · 京都")}</span>
                <span class="pf-wabi-seal">${escapeHtml(p.zenStamp || "高")}</span>
              </div>
              <div class="pf-wabi-content">
                <div class="pf-mini-nav">
                  <span>${escapeHtml(fullName.toUpperCase())}</span>
                  <span>KYOTO · ARCH</span>
                </div>
                <div class="pf-wabi-main">
                  <div>
                    <div class="pf-wabi-title">${escapeHtml(p.headline)}</div>
                    <small>${escapeHtml(p.projects?.[0]?.title || "Kamo River Pavilion")} · ${escapeHtml(p.projects?.[1]?.title || "Shizuka House")}</small>
                  </div>
                  <div class="pf-wabi-portrait">${avatarImg}</div>
                </div>
              </div>
            </div>
          </div>`;

      case "polaroid-studio":
        return `
          <div class="piece-frame frame-polaroid">
            <div class="pf-mini-nav">
              <span>${escapeHtml(fullName.toUpperCase())} · LYON</span>
              <span>120MM · PORTRA 400</span>
            </div>
            <div class="pf-pol-desk">
              <div class="pf-pol-copy">
                <div class="pf-pol-title">${escapeHtml(p.headline)}</div>
                <p>${escapeHtml(p.shortBio)}</p>
              </div>
              <div class="pf-pol-stack">
                <figure class="pf-mini-pol pol-a">
                  <span class="mini-tape"></span>
                  <img src="${escapeHtml(p.polaroids?.[0]?.image || p.portrait)}" alt="Film shot" loading="lazy" />
                  <figcaption>Arles '26</figcaption>
                </figure>
                <figure class="pf-mini-pol pol-b">
                  <span class="mini-tape"></span>
                  ${avatarImg}
                  <figcaption>${escapeHtml(p.firstName)}</figcaption>
                </figure>
              </div>
            </div>
          </div>`;

      case "cyber-hud":
        return `
          <div class="piece-frame frame-cyber">
            <div class="pf-cyber-top">
              <span>${escapeHtml(p.hudCoords || "52.52°N 13.40°E")}</span>
              <span class="cyber-dot">● ${escapeHtml(p.availability)}</span>
            </div>
            <div class="pf-cyber-grid">
              <div>
                <div class="pf-cyber-title">${escapeHtml(p.headline)}</div>
                <div class="pf-cyber-specs">
                  ${(p.hudMetrics || []).slice(0, 2).map((m) => `<div><small>${escapeHtml(m.code)}</small><strong>${escapeHtml(m.val)}</strong></div>`).join("")}
                </div>
              </div>
              <div class="pf-cyber-dossier">
                ${avatarImg}
                <span>${escapeHtml(fullName.toUpperCase())}</span>
              </div>
            </div>
          </div>`;

      case "kinetic-gallery":
        return `
          <div class="piece-frame frame-kinetic">
            <div class="pf-kin-pillnav">
              <span class="pf-kin-brand">${avatarImg}<strong>${escapeHtml(p.firstName.toLowerCase())}.studio</strong></span>
              <span class="pf-kin-status">● Available</span>
            </div>
            <div class="pf-kin-body">
              <div>
                <div class="pf-kin-title"><span>Modern</span><strong>visual craft.</strong></div>
                <small>${escapeHtml(p.roleTitle)} · ${escapeHtml(p.location)}</small>
              </div>
              <div class="pf-kin-deck">
                <div class="kd-card kd-0"><span>Film</span></div>
                <div class="kd-card kd-1"><span>Brand</span></div>
                <div class="kd-card kd-2"><span>Web</span></div>
              </div>
            </div>
          </div>`;

      case "retro-os":
        return `
          <div class="piece-frame frame-retro-os">
            <div class="pf-os-bar">
              <span>❖ ${escapeHtml(p.firstName.toUpperCase())}_OS v2.6</span>
              <span>ONLINE · 100%</span>
            </div>
            <div class="pf-os-wins">
              <div class="pf-os-win">
                <div class="pf-os-whead"><span>README.txt</span><span>—</span></div>
                <div class="pf-os-wbody">
                  <div class="pf-os-id">${avatarImg}<div><strong>Hi, I'm ${escapeHtml(p.firstName)}.</strong><small>${escapeHtml(p.roleTitle)}</small></div></div>
                </div>
              </div>
              <div class="pf-os-win">
                <div class="pf-os-whead is-alt"><span>WORK/</span><span>3</span></div>
                <div class="pf-os-files">
                  <span>01_pixel_synth/</span>
                  <span>02_desknote/</span>
                  <span>03_retro_ui/</span>
                </div>
              </div>
            </div>
          </div>`;

      case "editorial-broadsheet":
        return `
          <div class="piece-frame frame-broadsheet">
            <div class="pf-bs-meta">
              <span>VOL. IV · NO. 26</span>
              <span>${escapeHtml(p.location.toUpperCase())}</span>
            </div>
            <div class="pf-bs-head">The ${escapeHtml(fullName)} Review</div>
            <div class="pf-bs-cols">
              <div class="pf-bs-photo">${avatarImg}</div>
              <div class="pf-bs-lead">
                <strong>${escapeHtml(p.headline)}</strong>
                <p>${escapeHtml(p.shortBio)}</p>
              </div>
            </div>
          </div>`;

      case "liquid-glass":
        return `
          <div class="piece-frame frame-aurora">
            <div class="pf-aurora-nav">
              <span class="pf-aurora-id">${avatarImg}<span>${escapeHtml(fullName)}</span></span>
              <span class="pf-aurora-tag">SPATIAL UI · XR</span>
            </div>
            <div class="pf-aurora-bento">
              <div class="pf-glass-panel main">
                <div class="pf-mini-display">${escapeHtml(p.headline)}</div>
                <small>${escapeHtml(p.location)}</small>
              </div>
              <div class="pf-glass-panel side">
                <strong>${escapeHtml(p.stats?.[0]?.val || "5+")}</strong>
                <small>${escapeHtml(p.stats?.[0]?.label || "Yrs Spatial")}</small>
                <div class="pf-glass-pill">VisionOS · Rive</div>
              </div>
            </div>
          </div>`;

      case "noir-editorial":
        return `
          <div class="piece-frame frame-noir">
            <div class="pf-mini-nav">
              <span>${escapeHtml(fullName.toUpperCase())}</span>
              <span>INDEX · WORK · CONTACT</span>
            </div>
            <div class="pf-mini-hero-noir pf-noir-with-portrait">
              <div>
                <span class="pf-mini-pill">${escapeHtml(p.availability)}</span>
                <div class="pf-mini-display">Systems engineered with <em>quiet clarity.</em></div>
              </div>
              <div class="pf-noir-portrait">${avatarImg}</div>
            </div>
            <div class="pf-mini-grid-2">
              <div class="pf-mini-cell">
                <small>01 / ARCHITECTURE</small>
                <strong>${escapeHtml(p.projects?.[0]?.title || "Kestrel Telemetry")}</strong>
              </div>
              <div class="pf-mini-cell">
                <small>02 / INTERFACE</small>
                <strong>${escapeHtml(p.projects?.[1]?.title || "Forma Design Engine")}</strong>
              </div>
            </div>
          </div>`;

      case "swiss-index":
        return `
          <div class="piece-frame frame-ivory">
            <div class="pf-mini-nav">
              <span>${escapeHtml(fullName.toUpperCase())}</span>
              <span>ZURICH · ARCHIVE '26</span>
            </div>
            <div class="pf-swiss-split">
              <div>
                <div class="pf-mini-display">Swiss grid &amp; <em>typographic clarity.</em></div>
                <p>${escapeHtml(p.shortBio)}</p>
              </div>
              <div class="pf-swiss-portrait">${avatarImg}</div>
            </div>
            <div class="pf-swiss-rows">
              <div><span>2026</span><strong>${escapeHtml(p.projects?.[0]?.title || "Helvetica Token Spec")}</strong><span>↗</span></div>
              <div><span>2025</span><strong>${escapeHtml(p.projects?.[1]?.title || "SBB Transit Archive")}</strong><span>↗</span></div>
            </div>
          </div>`;

      case "sidebar-command":
        return `
          <div class="piece-frame frame-slate">
            <div class="pf-mini-nav">
              <span>~/${escapeHtml(p.handle)}</span>
              <span class="pf-status-tag">● SHIPPING</span>
            </div>
            <div class="pf-mini-split">
              <div class="pf-slate-aside">
                <div class="pf-slate-id">${avatarImg}<div><strong>${escapeHtml(fullName)}</strong><small>${escapeHtml(p.location)}</small></div></div>
                <div class="pf-mini-display">Anchored bio &amp; engineering log.</div>
                <div class="pf-mini-chips">
                  <span>Go</span><span>Rust</span><span>Edge KV</span>
                </div>
              </div>
              <div class="pf-mini-terminal">
                <span>$ deploy --prod</span>
                <span>✓ edge live 18ms</span>
                <span>✓ 35 regions up</span>
                <span>✓ ssl verified</span>
              </div>
            </div>
          </div>`;

      case "bento-hub":
        return `
          <div class="piece-frame frame-mist">
            <div class="pf-mini-nav">
              <span>${escapeHtml(fullName.toUpperCase())} — STUDIO</span>
              <span>${escapeHtml(p.location.toUpperCase())}</span>
            </div>
            <div class="pf-mini-atelier-body">
              <div class="pf-mini-atelier-copy">
                <div class="pf-bento-person">${avatarImg}<div><span class="pf-mini-kicker">${escapeHtml(p.roleTitle.toUpperCase())}</span><div class="pf-mini-display">Modular work shaped with <em>restraint.</em></div></div></div>
              </div>
              <div class="pf-mini-atelier-cards">
                <div class="ac-plate ac-1"><span>01</span></div>
                <div class="ac-plate ac-2"><span>4.9★</span></div>
                <div class="ac-plate ac-3"><span>03</span></div>
              </div>
            </div>
          </div>`;

      case "masonry-wall":
        return `
          <div class="piece-frame frame-sage">
            <div class="pf-mini-nav">
              <span>${escapeHtml(fullName.toUpperCase())}</span>
              <span>STILLS · MOTION · 35MM</span>
            </div>
            <div class="pf-mini-sage-grid">
              <div class="sage-photo has-img">${avatarImg}</div>
              <div class="sage-copy">
                <div class="pf-mini-display">Light, place, and <em>quiet frames.</em></div>
                <small>${escapeHtml(p.shortBio)}</small>
              </div>
            </div>
          </div>`;

      case "dual-craft":
      default:
        return `
          <div class="piece-frame frame-dual-split">
            <div class="pf-dual-mini-left">
              <small>${escapeHtml(p.dualLeft?.tag || "VISUAL CRAFT")}</small>
              <strong>${escapeHtml(p.dualLeft?.title || "Designer")}</strong>
              <p>${escapeHtml(p.dualLeft?.desc || "")}</p>
            </div>
            <div class="pf-dual-mini-center">
              <div class="pf-dual-medallion">${avatarImg}</div>
              <span>${escapeHtml(fullName.toUpperCase())}</span>
            </div>
            <div class="pf-dual-mini-right">
              <small>${escapeHtml(p.dualRight?.tag || "<ENGINEERING />")}</small>
              <strong>${escapeHtml(p.dualRight?.title || "Coder")}</strong>
              <p>${escapeHtml(p.dualRight?.desc || "")}</p>
            </div>
          </div>`;
    }
  }

  let galleryPieces = [];

  if (galleryWall && catalog.length) {
    const countBadge = document.getElementById("filterCountAll");
    if (countBadge) countBadge.textContent = String(catalog.length);

    galleryWall.innerHTML = catalog
      .map((item) => {
        const p = item.persona;
        const fullName = `${p.firstName} ${p.lastName}`;
        return `
          <article class="gallery-piece ${escapeHtml(item.showcaseSpan || "span-6")} reveal" data-discipline="${escapeHtml((item.disciplines || []).join(" "))}" data-template="${escapeHtml(item.id)}">
            ${renderShowcaseFrame(item)}
            <div class="piece-caption">
              <div class="piece-meta">
                <div class="piece-title-row">
                  <h3>${escapeHtml(item.name)}</h3>
                  <span class="piece-style-tag">${escapeHtml(item.styleBadge)}</span>
                </div>
                <p><strong>${escapeHtml(fullName)}</strong> · ${escapeHtml(p.roleTitle)} (${escapeHtml(p.location)})</p>
              </div>
              <div class="piece-actions">
                <button type="button" class="piece-inspect" data-inspect="${escapeHtml(item.id)}">Inspect</button>
                <a href="studio.html?template=${encodeURIComponent(item.id)}" class="piece-open">Use Layout ↗</a>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    galleryPieces = Array.from(galleryWall.querySelectorAll(".gallery-piece"));
  }

  filterLinks.forEach((link) => {
    link.addEventListener("click", () => {
      const filter = link.dataset.filter || "all";
      filterLinks.forEach((item) => {
        const active = item === link;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-selected", String(active));
      });

      galleryWall?.classList.toggle("is-filtered", filter !== "all");

      galleryPieces.forEach((piece) => {
        const disciplines = (piece.dataset.discipline || "").split(/\s+/);
        const match = filter === "all" || disciplines.includes(filter);
        piece.classList.toggle("is-hidden", !match);
        if (match) piece.classList.add("is-visible");
      });
    });
  });

  const inspectModal = document.getElementById("inspectModal");
  const inspectTitle = document.getElementById("inspectTitle");
  const inspectRole = document.getElementById("inspectRole");
  const inspectSummary = document.getElementById("inspectSummary");
  const inspectPersonaStrip = document.getElementById("inspectPersonaStrip");
  const inspectUrlPill = document.getElementById("inspectUrlPill");
  const inspectIframe = document.getElementById("inspectIframe");
  const inspectLoader = document.getElementById("inspectLoader");
  const inspectPopoutLink = document.getElementById("inspectPopoutLink");
  const inspectStudioLink = document.getElementById("inspectStudioLink");
  const inspectCloseBtn = document.getElementById("inspectCloseBtn");
  const inspectVpBtns = Array.from(document.querySelectorAll("[data-inspect-device]"));

  let lastTrigger = null;
  let activeInspectDevice = "desktop";

  function setInspectDevice(dev) {
    activeInspectDevice = dev === "mobile" ? "mobile" : "desktop";
    inspectVpBtns.forEach((btn) => {
      const active = btn.dataset.inspectDevice === activeInspectDevice;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    if (inspectIframe && inspectIframe.contentWindow) {
      inspectIframe.contentWindow.postMessage(
        { type: "pf-embed-device", device: activeInspectDevice },
        "*"
      );
    }
  }

  inspectVpBtns.forEach((btn) => {
    btn.addEventListener("click", () => setInspectDevice(btn.dataset.inspectDevice));
  });

  inspectIframe?.addEventListener("load", () => {
    if (inspectLoader) inspectLoader.hidden = true;
    inspectIframe.classList.add("is-loaded");
    if (activeInspectDevice === "mobile" && inspectIframe.contentWindow) {
      inspectIframe.contentWindow.postMessage({ type: "pf-embed-device", device: "mobile" }, "*");
    }
  });

  function openInspector(templateId, trigger) {
    if (!inspectModal || !inspectIframe) return;
    const item = catalog.find((entry) => entry.id === templateId);
    if (!item) return;

    const p = item.persona;
    const fullName = `${p.firstName} ${p.lastName}`;
    const embedUrl = `studio.html?template=${encodeURIComponent(templateId)}&embed=1`;

    if (inspectTitle) {
      inspectTitle.textContent = item.name;
    }
    if (inspectRole) {
      inspectRole.textContent = `${item.styleBadge.toUpperCase()} · ${fullName.toUpperCase()}`;
    }
    if (inspectPersonaStrip) {
      inspectPersonaStrip.innerHTML = `
        <img class="inspect-avatar-sm" src="${escapeHtml(p.portrait)}" alt="${escapeHtml(fullName)}" />
      `;
    }
    if (inspectUrlPill) {
      inspectUrlPill.textContent = `portforyow.com/${p.handle} — ${p.roleTitle} (${p.location})`;
    }
    if (inspectSummary) {
      inspectSummary.textContent = `${fullName} · ${item.inspiredBy}. Scroll freely through the entire portfolio or open it in Studio to edit.`;
    }
    if (inspectPopoutLink) {
      inspectPopoutLink.href = embedUrl;
    }
    if (inspectStudioLink) {
      inspectStudioLink.href = `studio.html?template=${encodeURIComponent(templateId)}`;
    }

    setInspectDevice("desktop");
    if (inspectLoader) inspectLoader.hidden = false;
    inspectIframe.classList.remove("is-loaded");
    inspectIframe.title = `${item.name} — ${fullName} full portfolio preview`;
    inspectIframe.src = embedUrl;

    lastTrigger = trigger || null;
    inspectModal.hidden = false;
    document.body.style.overflow = "hidden";
    inspectCloseBtn?.focus();
  }

  function closeInspector() {
    if (!inspectModal || inspectModal.hidden) return;
    inspectModal.hidden = true;
    document.body.style.overflow = "";
    if (inspectIframe) {
      inspectIframe.src = "about:blank";
      inspectIframe.classList.remove("is-loaded");
    }
    lastTrigger?.focus();
  }

  galleryWall?.addEventListener("click", (event) => {
    const inspectBtn = event.target.closest("[data-inspect]");
    if (inspectBtn) {
      openInspector(inspectBtn.dataset.inspect, inspectBtn);
      return;
    }
    const frameClick = event.target.closest(".piece-frame");
    if (frameClick) {
      const piece = frameClick.closest(".gallery-piece");
      if (piece?.dataset.template) {
        openInspector(piece.dataset.template, piece);
      }
    }
  });

  document.querySelectorAll("[data-close-inspect]").forEach((el) => {
    el.addEventListener("click", closeInspector);
  });

  inspectCloseBtn?.addEventListener("click", closeInspector);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && inspectModal && !inspectModal.hidden) {
      closeInspector();
    }
  });

  /* =========================================================================
     6. Subtle Staggered Scroll Entrance Animations
     ========================================================================= */
  const revealEls = Array.from(document.querySelectorAll(".reveal"));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reducedMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  } else {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -24px 0px" }
    );

    revealEls.forEach((el) => observer.observe(el));
  }
  /* =========================================================================
     7. Auth-Aware Masthead Navigation ("Your PortForYows" vs Log In / Sign Up)
     ========================================================================= */
  if (window.PFAuth) {
    const navLoginLink = document.getElementById("navLoginLink");
    const navSignupLink = document.getElementById("navSignupLink");
    const navPortfoliosLink = document.getElementById("navPortfoliosLink");
    const navSignOutBtn = document.getElementById("navSignOutBtn");
    const mobilePortfoliosLink = document.getElementById("mobilePortfoliosLink");
    const mobileLoginLink = document.getElementById("mobileLoginLink");
    const mobileSignupLink = document.getElementById("mobileSignupLink");

    const syncAuthNav = (session) => {
      const signedIn = Boolean(session?.user);
      if (navLoginLink) navLoginLink.hidden = signedIn;
      if (navSignupLink) navSignupLink.hidden = signedIn;
      if (navPortfoliosLink) navPortfoliosLink.hidden = !signedIn;
      if (navSignOutBtn) navSignOutBtn.hidden = !signedIn;
      if (mobilePortfoliosLink) mobilePortfoliosLink.hidden = !signedIn;
      if (mobileLoginLink) mobileLoginLink.hidden = signedIn;
      if (mobileSignupLink) mobileSignupLink.hidden = signedIn;
    };

    window.PFAuth.getSession().then(syncAuthNav);
    window.PFAuth.onAuthStateChange((_event, session) => syncAuthNav(session));

    navSignOutBtn?.addEventListener("click", async () => {
      navSignOutBtn.disabled = true;
      try {
        await window.PFAuth.signOut();
        syncAuthNav(null);
      } finally {
        navSignOutBtn.disabled = false;
      }
    });
  }
})();
