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
     5. Portfolio Showcase — Discipline Filters & Spread Inspector Modal
     ========================================================================= */
  const filterLinks = Array.from(document.querySelectorAll(".filter-link"));
  const galleryPieces = Array.from(document.querySelectorAll(".gallery-piece"));

  filterLinks.forEach((link) => {
    link.addEventListener("click", () => {
      const filter = link.dataset.filter || "all";
      filterLinks.forEach((item) => {
        const active = item === link;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-selected", String(active));
      });

      galleryPieces.forEach((piece) => {
        const disciplines = (piece.dataset.discipline || "").split(/\s+/);
        const match = filter === "all" || disciplines.includes(filter);
        piece.classList.toggle("is-hidden", !match);
      });
    });
  });

  const inspectModal = document.getElementById("inspectModal");
  const inspectTitle = document.getElementById("inspectTitle");
  const inspectRole = document.getElementById("inspectRole");
  const inspectSummary = document.getElementById("inspectSummary");
  const inspectPreviewWrap = document.getElementById("inspectPreviewWrap");
  const inspectStudioLink = document.getElementById("inspectStudioLink");
  const inspectCloseBtn = document.getElementById("inspectCloseBtn");

  let lastTrigger = null;

  function openInspector(templateId, trigger) {
    if (!inspectModal || !inspectPreviewWrap) return;
    const piece = galleryPieces.find((el) => el.dataset.template === templateId);
    if (!piece) return;

    const frame = piece.querySelector(".piece-frame");
    const heading = piece.querySelector(".piece-meta h3");
    const desc = piece.querySelector(".piece-meta p");

    inspectPreviewWrap.innerHTML = "";
    if (frame) {
      inspectPreviewWrap.appendChild(frame.cloneNode(true));
    }
    if (inspectTitle && heading) {
      inspectTitle.textContent = heading.textContent;
    }
    if (inspectRole) {
      inspectRole.textContent = "PORTFOLIO SPECIMEN";
    }
    if (inspectSummary && desc) {
      inspectSummary.textContent = desc.textContent;
    }
    if (inspectStudioLink) {
      inspectStudioLink.href = `studio.html?template=${encodeURIComponent(templateId)}`;
    }

    lastTrigger = trigger || null;
    inspectModal.hidden = false;
    document.body.style.overflow = "hidden";
    inspectCloseBtn?.focus();
  }

  function closeInspector() {
    if (!inspectModal || inspectModal.hidden) return;
    inspectModal.hidden = true;
    document.body.style.overflow = "";
    lastTrigger?.focus();
  }

  document.querySelectorAll("[data-inspect]").forEach((btn) => {
    btn.addEventListener("click", () => {
      openInspector(btn.dataset.inspect, btn);
    });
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
})();
