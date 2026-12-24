(() => {
  const studio = window.__pfStudio;
  if (!studio) return;

  const {
    state,
    PALETTES,
    ROLE_DATA,
    createSection,
    buildPortfolioByArchitecture,
    applyPalette,
    applyTemplate,
    startFromBlank,
    setModeBadge,
    renderPortfolio,
    applyThemeToCanvas,
    selectSection,
    setDevice,
    setEditMode,
    escapeHtml,
  } = studio;

  /* ==========================================================================
     1. DOM REFERENCES & CHAT STATE
     ========================================================================== */

  const meyuFab = document.getElementById("meyuFab");
  const meyuCompactFab = document.getElementById("meyuCompactFab");
  const meyuPanel = document.getElementById("meyuPanel");
  const meyuCloseBtn = document.getElementById("meyuCloseBtn");
  const meyuClearChatBtn = document.getElementById("meyuClearChatBtn");
  const meyuMessages = document.getElementById("meyuMessages");
  const meyuForm = document.getElementById("meyuForm");
  const meyuInput = document.getElementById("meyuInput");
  const meyuStatus = document.getElementById("meyuStatus");
  const meyuSprite = document.getElementById("meyuSprite");
  const meyuCompactSprite = document.getElementById("meyuCompactSprite");
  const meyuHeadSprite = document.getElementById("meyuHeadSprite");

  const MOOD_ANIMATIONS = {
    welcome: "breathe",
    working: "breathe",
    thinking: "nod",
    presenting: "breathe",
    encouraging: "breathe",
    celebrating: "celebrate",
    confused: "tilt",
    sleeping: "breathe",
  };

  let spriteResetTimer = null;
  function setMeyuMood(mood, revertAfterMs = 0, fallbackMood = "working") {
    const anim = MOOD_ANIMATIONS[mood] || "none";
    [meyuSprite, meyuCompactSprite].forEach((el) => {
      if (el && typeof el.setPose === "function") {
        el.setPose(mood, { animation: anim });
      }
    });
    if (meyuHeadSprite && typeof meyuHeadSprite.setPose === "function") {
      meyuHeadSprite.setPose(mood, { animation: mood === "thinking" ? "nod" : "none" });
    }
    window.clearTimeout(spriteResetTimer);
    if (revertAfterMs > 0) {
      spriteResetTimer = window.setTimeout(() => {
        [meyuSprite, meyuCompactSprite].forEach((el) => {
          if (el && typeof el.setPose === "function") {
            el.setPose(fallbackMood, { animation: MOOD_ANIMATIONS[fallbackMood] || "breathe" });
          }
        });
        if (meyuHeadSprite && typeof meyuHeadSprite.setPose === "function") {
          meyuHeadSprite.setPose("welcome", { animation: "none" });
        }
      }, revertAfterMs);
    }
  }

  let typingRowEl = null;
  function showThinkingBubble() {
    hideThinkingBubble();
    const wrap = document.createElement("div");
    wrap.className = "meyu-msg is-meyu";
    const row = document.createElement("div");
    row.className = "meyu-typing-row";
    const icon = window.MeyuMascot?.create({
      pose: "thinking",
      width: "34px",
      height: "34px",
      animation: "nod",
      decorative: true,
    });
    if (icon) row.appendChild(icon);
    const label = document.createElement("span");
    label.textContent = "Meyu is sketching changes";
    row.appendChild(label);
    const dots = document.createElement("span");
    dots.className = "meyu-typing-dots";
    dots.setAttribute("aria-hidden", "true");
    dots.innerHTML = "<i></i><i></i><i></i>";
    row.appendChild(dots);
    wrap.appendChild(row);
    meyuMessages.appendChild(wrap);
    typingRowEl = wrap;
    scrollMessagesToBottom();
  }

  function hideThinkingBubble() {
    if (typingRowEl) {
      typingRowEl.remove();
      typingRowEl = null;
    }
  }

  if (!meyuFab || !meyuPanel || !meyuMessages || !meyuForm || !meyuInput) return;

  const SECTION_ALIASES = [
    { type: "navbar", label: "Navigation Bar", patterns: [/\bnav(?:bar|igation)?\b/i, /\bheader\b/i, /\bmenu\b/i] },
    { type: "dual-hero", label: "50/50 Dual Split Hero", patterns: [/\bdual[\s-]?hero\b/i, /\bsplit[\s-]?hero\b/i, /\b50\s*\/\s*50\b/i] },
    { type: "hero", label: "Hero Identity", patterns: [/\bhero\b/i, /\bintro\b/i, /\bbanner\b/i] },
    { type: "bento", label: "Bento Grid", patterns: [/\bbento\b/i, /\bdashboard\b/i] },
    { type: "about", label: "About Me", patterns: [/\babout(?:\s+me)?\b/i, /\bstory\b/i, /\bbio\s+section\b/i] },
    { type: "experience", label: "Experience Timeline", patterns: [/\bexperience\b/i, /\btimeline\b/i, /\bwork\s+history\b/i, /\bresume\b/i] },
    { type: "masonry", label: "Masonry Visual Wall", patterns: [/\bmasonry\b/i, /\bgallery\b/i, /\bphoto\s+wall\b/i] },
    { type: "index-table", label: "Swiss Project Index", patterns: [/\bswiss\b/i, /\bindex[\s-]?table\b/i, /\barchive\s+table\b/i, /\bdirectory\b/i] },
    { type: "projects", label: "Projects Showcase", patterns: [/\bprojects?\b/i, /\bcase\s+stud(?:y|ies)\b/i, /\bwork\s+cards?\b/i] },
    { type: "skills", label: "Skills Index", patterns: [/\bskills?\b/i, /\bcapabilities\b/i] },
    { type: "technologies", label: "Technologies Grid", patterns: [/\btech(?:nolog(?:y|ies)|stack|\s+stack)?\b/i, /\btools?\s+grid\b/i] },
    { type: "certifications", label: "Certifications", patterns: [/\bcert(?:ification)?s?\b/i, /\bcredentials?\b/i, /\bawards?\b/i] },
    { type: "terminal-hero", label: "Terminal CLI Shell", patterns: [/\bterminal\b/i, /\bcli\b/i, /\bshell\b/i, /\bhacker\b/i] },
    { type: "brutal-hero", label: "Neo-Brutalist Zine", patterns: [/\bbrutal(?:ist|ism)?\b/i, /\bzine\b/i] },
    { type: "zen-hero", label: "Wabi-Sabi Zen Spread", patterns: [/\bzen\b/i, /\bwabi[\s-]?sabi\b/i, /\bjapanese\b/i] },
    { type: "polaroid-board", label: "Polaroid Scrapbook", patterns: [/\bpolaroid\b/i, /\bscrapbook\b/i] },
    { type: "cyber-hero", label: "Cyber-Grid Telemetry HUD", patterns: [/\bcyber(?:punk|hud)?\b/i, /\bhud\b/i, /\btelemetry\b/i] },
    { type: "contact", label: "Contact Me", patterns: [/\bcontact\b/i, /\bfooter\b/i, /\bget\s+in\s+touch\b/i] },
  ];

  const NAMED_COLORS = {
    teal: "#4E7276",
    "slate teal": "#4E7276",
    "icy blue": "#9AB8C9",
    "ice blue": "#9AB8C9",
    blue: "#4A7C9B",
    navy: "#162436",
    indigo: "#6366F1",
    purple: "#7C3AED",
    violet: "#8B5CF6",
    charcoal: "#1E2226",
    graphite: "#2D3339",
    black: "#111111",
    white: "#FFFFFF",
    ivory: "#F7F7F5",
    paper: "#F7F7F5",
    cream: "#FAF6EE",
    silver: "#C5CDD2",
    gray: "#6B7280",
    grey: "#6B7280",
    sage: "#7D968A",
    green: "#2F7A5B",
    emerald: "#10B981",
    coral: "#E06D53",
    red: "#C94A4A",
    rose: "#D96B83",
    gold: "#C89B3C",
    amber: "#D97706",
    orange: "#E06D3B",
  };

  // Custom PortForYow Meyu Atelier Palette
  const MEYU_PALETTES = {
    meyuLight: {
      name: "Meyu Atelier Light",
      bg: "#F7F7F5",
      surface: "#FFFFFF",
      text: "#1E2226",
      muted: "#505860",
      accent: "#4E7276",
      firstName: "#768089",
    },
    meyuDark: {
      name: "Meyu Graphite Dark",
      bg: "#1E2226",
      surface: "#282E34",
      text: "#F4F6F7",
      muted: "#A3B0B8",
      accent: "#9AB8C9",
      firstName: "#7E94A0",
    },
  };

  /* ==========================================================================
     2. UI HELPERS (OPEN/CLOSE, RENDER MESSAGES, LIVE RECEIPTS)
     ========================================================================== */

  function setPanelOpen(open) {
    meyuPanel.hidden = !open;
    meyuFab.setAttribute("aria-expanded", String(open));
    meyuCompactFab?.setAttribute("aria-expanded", String(open));
    if (open) {
      window.setTimeout(() => meyuInput.focus(), 40);
      scrollMessagesToBottom();
    }
  }

  function scrollMessagesToBottom() {
    meyuMessages.scrollTop = meyuMessages.scrollHeight;
  }

  function appendMessage(role, text, actions = [], allowUndo = false) {
    const wrap = document.createElement("div");
    wrap.className = `meyu-msg ${role === "user" ? "is-user" : "is-meyu"}`;

    const bubble = document.createElement("div");
    bubble.className = "meyu-bubble";

    const paragraphs = String(text).split(/\n+/).filter(Boolean);
    paragraphs.forEach((line) => {
      const p = document.createElement("p");
      p.innerHTML = escapeHtml(line).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
      bubble.appendChild(p);
    });

    if (actions.length) {
      const receipt = document.createElement("div");
      receipt.className = "meyu-receipt";
      actions.forEach((act) => {
        const pill = document.createElement("span");
        pill.className = "meyu-action-pill";
        pill.textContent = `✦ ${act}`;
        receipt.appendChild(pill);
      });
      if (allowUndo && typeof studio.undo === "function") {
        const undoBtn = document.createElement("button");
        undoBtn.type = "button";
        undoBtn.className = "meyu-undo-inline";
        undoBtn.textContent = "↶ Undo this change";
        undoBtn.addEventListener("click", () => {
          if (studio.undo()) {
            undoBtn.textContent = "✓ Reverted";
            undoBtn.disabled = true;
            setStatus("Reverted last change");
          }
        });
        receipt.appendChild(undoBtn);
      }
      bubble.appendChild(receipt);
    }

    wrap.appendChild(bubble);
    meyuMessages.appendChild(wrap);
    scrollMessagesToBottom();
  }

  function setStatus(msg) {
    if (meyuStatus) meyuStatus.textContent = msg;
  }

  function seedGreeting() {
    meyuMessages.innerHTML = "";
    appendMessage(
      "meyu",
      "Hi! I'm **Meyu**, your PortForYow AI designer.\nTell me what you'd like to build or change — I can **design a full portfolio**, **add or delete sections**, **rewrite copy**, **switch themes & colors**, or **rearrange your layout** right on the canvas."
    );
  }

  /* ==========================================================================
     3. NATURAL-LANGUAGE EXTRACTION HELPERS
     ========================================================================== */

  function findMentionedSections(prompt) {
    const found = [];
    for (const entry of SECTION_ALIASES) {
      if (entry.patterns.some((re) => re.test(prompt))) {
        // Avoid double-matching hero when user specifically said dual hero / split hero
        if (entry.type === "hero" && found.some((f) => f.type === "dual-hero")) continue;
        found.push(entry);
      }
    }
    return found;
  }

  function extractRole(prompt) {
    if (/\b(designer|ui\/?ux|ux|ui|product\s+design|brand|art\s+director|graphic)\b/i.test(prompt)) return "designer";
    if (/\b(photo(?:grapher)?|video|film|creator|3d|illustrator|artist|motion|creative)\b/i.test(prompt)) return "creative";
    if (/\b(data|analyst|cloud|ml|ai\s+engineer|scientist|analytics|devops)\b/i.test(prompt)) return "data";
    if (/\b(founder|strategist|pm|product\s+manager|entrepreneur|consultant|lead)\b/i.test(prompt)) return "founder";
    if (/\b(engineer|developer|dev|programmer|coder|full[\s-]?stack|frontend|backend|software)\b/i.test(prompt)) return "engineer";
    return null;
  }

  function extractArchitecture(prompt) {
    if (/\b(terminal|cli|unix|shell|bash)\b/i.test(prompt)) return "terminal-cli";
    if (/\b(brutal(?:ist|ism)?|zine)\b/i.test(prompt)) return "brutal-zine";
    if (/\b(zen|wabi[\s-]?sabi|japanese|washi)\b/i.test(prompt)) return "zen-minimal";
    if (/\b(polaroid|scrapbook|corkboard)\b/i.test(prompt)) return "polaroid-board";
    if (/\b(cyber(?:punk|hud)?|hud|telemetry|sci-?fi)\b/i.test(prompt)) return "cyber-hud";
    if (/\b(retro|desktop|os|windows?)\b/i.test(prompt)) return "retro-os";
    if (/\b(broadsheet|newspaper|chronicle|magazine)\b/i.test(prompt)) return "broadsheet";
    if (/\b(glass|aurora|frosted|liquid)\b/i.test(prompt)) return "liquid-glass";
    if (/\b(deck|kinetic|card\s+deck)\b/i.test(prompt)) return "gallery-deck";
    if (/\bbento\b/i.test(prompt)) return "bento";
    if (/\b(sidebar|side\s+nav|sticky\s+side)\b/i.test(prompt)) return "sidebar";
    if (/\b(dual|50\s*\/\s*50|split\s+identity|two[\s-]?craft)\b/i.test(prompt)) return "dual-split";
    if (/\b(swiss|index|archive\s+table|directory)\b/i.test(prompt)) return "swiss-index";
    if (/\b(masonry|gallery\s+wall|photo\s+wall|staggered)\b/i.test(prompt)) return "masonry";
    if (/\b(editorial|noir|portrait|centered|minimal(?:ist)?)\b/i.test(prompt)) return "editorial";
    return null;
  }

  function extractPersonName(prompt) {
    const patterns = [
      /(?:my\s+name\s+is|call\s+me|change\s+(?:my\s+)?name\s+to|set\s+(?:my\s+)?name\s+to|rename\s+(?:me|hero|portfolio)\s+to|name\s*[:=]\s*|for\s+)([A-Z][a-zA-Z'-]+(?:\s+[A-Z][a-zA-Z'-]+)?)/,
      /(?:change\s+(?:my\s+)?name\s+to|set\s+(?:my\s+)?name\s+to|my\s+name\s+is)\s+([a-zA-Z'-]+(?:\s+[a-zA-Z'-]+)?)/i,
    ];
    const stopWords = /^(a|an|the|my|me|our|dark|light|minimal|modern|editorial|bento|creative|software|product|web|portfolio|designer|engineer|developer|photographer|freelance|student)$/i;
    for (const re of patterns) {
      const m = prompt.match(re);
      if (m && m[1]) {
        const parts = m[1].trim().split(/\s+/).filter((w) => !stopWords.test(w));
        if (parts.length >= 1) {
          const first = parts[0].charAt(0).toUpperCase() + parts[0].slice(1);
          const last = parts[1] ? parts[1].charAt(0).toUpperCase() + parts[1].slice(1) : "";
          return { first, last };
        }
      }
    }
    return null;
  }

  function extractHexOrColor(text) {
    const hexMatch = text.match(/#[0-9a-fA-F]{6}\b/);
    if (hexMatch) return hexMatch[0].toUpperCase();
    const lower = text.toLowerCase();
    for (const [name, hex] of Object.entries(NAMED_COLORS)) {
      if (new RegExp(`\\b${name.replace(/\s+/g, "\\s+")}\\b`, "i").test(lower)) {
        return hex;
      }
    }
    return null;
  }

  function applyCustomPaletteObj(pal) {
    state.theme.bg = pal.bg;
    state.theme.surface = pal.surface;
    state.theme.text = pal.text;
    state.theme.muted = pal.muted;
    state.theme.accent = pal.accent;
    state.theme.firstName = pal.firstName;
  }

  function detectAndApplyThemeChanges(prompt, actions) {
    let changed = false;

    // 1. Named palettes (including Meyu / PortForYow signature themes!)
    if (/\b(meyu|portforyow|icy\s+teal|icy\s+blue|slate\s+teal)\b/i.test(prompt)) {
      const dark = /\b(dark|charcoal|graphite|night)\b/i.test(prompt);
      const pal = dark ? MEYU_PALETTES.meyuDark : MEYU_PALETTES.meyuLight;
      applyCustomPaletteObj(pal);
      actions.push(`Applied ${pal.name} palette`);
      changed = true;
    } else if (/\b(ivory|light\s+(?:mode|theme)|white\s+theme|clean\s+light)\b/i.test(prompt)) {
      applyPalette("ivory");
      actions.push("Switched to Ivory Gallery light palette");
      changed = true;
    } else if (/\b(midnight|indigo)\b/i.test(prompt)) {
      applyPalette("midnight");
      actions.push("Applied Midnight Indigo palette");
      changed = true;
    } else if (/\b(warm\s+atelier|vermilion|warm\s+paper)\b/i.test(prompt)) {
      applyPalette("atelier");
      actions.push("Applied Warm Atelier palette");
      changed = true;
    } else if (/\b(botanical|sage|forest|emerald)\b/i.test(prompt)) {
      applyPalette("botanical");
      actions.push("Applied Botanical Sage palette");
      changed = true;
    } else if (/\b(crimson|velvet|rose|plum)\b/i.test(prompt)) {
      applyPalette("crimson");
      actions.push("Applied Velvet Rose palette");
      changed = true;
    } else if (/\b(noir|dark\s+(?:mode|theme)|monochrome|charcoal\s+theme)\b/i.test(prompt)) {
      applyPalette("noir");
      actions.push("Switched to Noir Editorial dark palette");
      changed = true;
    }

    // 2. Targeted color overrides (background / accent / text / card)
    const bgMatch = prompt.match(/(?:background|bg|page\s+color)\s+(?:to\s+|in\s+)?(#[0-9a-fA-F]{6}|[a-z]+(?:\s+[a-z]+)?)/i);
    if (bgMatch) {
      const col = extractHexOrColor(bgMatch[1]);
      if (col) {
        state.theme.bg = col;
        actions.push(`Set page background to ${col}`);
        changed = true;
      }
    }

    const accentMatch = prompt.match(/(?:accent(?:\s+color)?|highlight(?:\s+color)?)\s+(?:to\s+|in\s+)?(#[0-9a-fA-F]{6}|[a-z]+(?:\s+[a-z]+)?)/i);
    if (accentMatch) {
      const col = extractHexOrColor(accentMatch[1]);
      if (col) {
        state.theme.accent = col;
        actions.push(`Set accent color to ${col}`);
        changed = true;
      }
    }

    const textMatch = prompt.match(/(?:text\s+color|font\s+color|ink)\s+(?:to\s+)?(#[0-9a-fA-F]{6}|[a-z]+(?:\s+[a-z]+)?)/i);
    if (textMatch) {
      const col = extractHexOrColor(textMatch[1]);
      if (col) {
        state.theme.text = col;
        actions.push(`Set text color to ${col}`);
        changed = true;
      }
    }

    // 3. Typography pairing
    if (/\b(serif|instrument\s+serif|atelier\s+font|editorial\s+serif)\b/i.test(prompt)) {
      state.theme.font = "atelier";
      actions.push("Switched typography to Instrument Serif + Jakarta");
      changed = true;
    } else if (/\b(mono(?:space)?|jetbrains|tech\s+font|code\s+font)\b/i.test(prompt)) {
      state.theme.font = "tech";
      actions.push("Switched typography to JetBrains Mono + Clean");
      changed = true;
    } else if (/\b(montserrat|playfair|bold\s+uppercase)\b/i.test(prompt)) {
      state.theme.font = "editorial";
      actions.push("Switched typography to Montserrat + Playfair");
      changed = true;
    }

    // 4. Card Surface Style
    if (/\b(brutal(?:ist)?|hard\s+shadow|offset\s+shadow)\b/i.test(prompt)) {
      state.theme.surfaceStyle = "brutal";
      actions.push("Applied Neo-Brutalist surface style");
      changed = true;
    } else if (/\b(elevated|soft\s+shadow|floating\s+cards?)\b/i.test(prompt)) {
      state.theme.surfaceStyle = "elevated";
      actions.push("Applied Soft Elevated card surfaces");
      changed = true;
    } else if (/\b(hairline|flat\s+border|crisp\s+border)\b/i.test(prompt)) {
      state.theme.surfaceStyle = "hairline";
      actions.push("Applied Editorial Hairline borders");
      changed = true;
    }

    // 5. Corner roundness
    if (/\b(sharp\s+corners?|square\s+corners?|boxy)\b/i.test(prompt)) {
      state.theme.radius = "6px";
      actions.push("Set corner radius to Sharp (6px)");
      changed = true;
    } else if (/\b(soft\s+corners?|very\s+rounded|pill\s+cards?)\b/i.test(prompt)) {
      state.theme.radius = "32px";
      actions.push("Set corner radius to Soft (32px)");
      changed = true;
    } else if (/\b(smooth\s+corners?|medium\s+rounded)\b/i.test(prompt)) {
      state.theme.radius = "20px";
      actions.push("Set corner radius to Smooth (20px)");
      changed = true;
    }

    // 6. Shell architecture switch (sticky sidebar vs top-down)
    if (/\b(use|switch\s+to|enable)\s+(?:a\s+)?(?:sticky\s+)?sidebar(?:\s+layout)?\b/i.test(prompt)) {
      state.theme.shell = "sidebar";
      actions.push("Switched page shell to Sticky Sidebar");
      changed = true;
    } else if (/\b(top[\s-]?down|standard\s+layout|remove\s+sidebar)\b/i.test(prompt)) {
      state.theme.shell = "standard";
      actions.push("Switched page shell to Top-Down standard");
      changed = true;
    }

    return changed;
  }

  function updatePortfolioIdentity(nameObj, roleKey, actions) {
    let updated = false;
    const fullName = nameObj ? `${nameObj.first}${nameObj.last ? " " + nameObj.last : ""}` : null;
    const mono = nameObj ? nameObj.first.charAt(0).toUpperCase() : null;

    if (fullName) {
      state.sidebarData.name = fullName;
      state.sidebarData.initial = mono;
      const titleInput = document.getElementById("pageTitleInput");
      if (titleInput) titleInput.value = `${fullName} — Portfolio`;
      const handleInput = document.getElementById("studioHandle");
      if (handleInput) {
        handleInput.value = fullName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 20) || "your-name";
      }
    }

    const r = roleKey ? ROLE_DATA[roleKey] : null;
    if (r) {
      state.sidebarData.role = r.subtitle;
      state.sidebarData.bio = r.shortBio;
    }

    state.sections.forEach((sec) => {
      if (sec.type === "navbar" && mono) {
        sec.data.monogram = mono;
        updated = true;
      }
      if (sec.type === "hero") {
        if (nameObj) {
          sec.data.firstName = nameObj.first.toUpperCase();
          sec.data.lastName = (nameObj.last || "").toUpperCase();
          updated = true;
        }
        if (r) {
          sec.data.subtitle = r.subtitle;
          sec.data.identities = [...r.identities];
          sec.data.quote = r.quote;
          updated = true;
        }
      }
      if (sec.type === "bento") {
        if (fullName) {
          sec.data.name = fullName;
          sec.data.initial = mono;
          updated = true;
        }
        if (r) {
          sec.data.role = r.subtitle;
          sec.data.bio = r.shortBio;
          updated = true;
        }
      }
      if (sec.type === "dual-hero") {
        if (mono) {
          sec.data.initial = mono;
          updated = true;
        }
        if (r) {
          sec.data.leftTag = r.dualLeft.tag;
          sec.data.leftTitle = r.dualLeft.title;
          sec.data.leftDesc = r.dualLeft.desc;
          sec.data.rightTag = r.dualRight.tag;
          sec.data.rightTitle = r.dualRight.title;
          sec.data.rightDesc = r.dualRight.desc;
          updated = true;
        }
      }
    });

    if (fullName && updated) actions.push(`Updated portfolio name to ${fullName}`);
    if (r && updated) actions.push(`Tailored copy for ${r.subtitle}`);
    return updated;
  }

  /* ==========================================================================
     4. MAIN MEYU GENERATIVE COMMAND PROCESSOR
     ========================================================================== */

  function executeMeyuPrompt(rawPrompt) {
    const prompt = rawPrompt.trim();
    if (!prompt) return;

    const actions = [];
    let mutated = false;

    // A. Undo / Redo commands
    if (/^\s*(undo|revert|go\s+back|ctrl\+?z)\b/i.test(prompt)) {
      if (studio.undo && studio.undo()) {
        appendMessage("meyu", "Done! I've stepped back to your previous canvas state.", ["Undid last change"]);
        setMeyuMood("working");
        setStatus("Reverted previous action");
      } else {
        appendMessage("meyu", "You're already at the earliest point in your current editing history.");
        setMeyuMood("confused", 2400);
      }
      return;
    }

    if (/^\s*(redo|ctrl\+?y)\b/i.test(prompt)) {
      if (studio.redo && studio.redo()) {
        appendMessage("meyu", "Restored! I've re-applied that edit.", ["Redid change"]);
        setMeyuMood("working");
        setStatus("Restored edit");
      } else {
        appendMessage("meyu", "There's nothing further ahead to redo right now.");
        setMeyuMood("confused", 2400);
      }
      return;
    }

    // B. Viewport / Preview mode controls
    if (/\b(mobile\s+(?:view|mode|layout|preview)|switch\s+to\s+mobile)\b/i.test(prompt)) {
      setDevice("mobile");
      appendMessage("meyu", "Switched the canvas to **Mobile** layout so you can inspect or fine-tune touch spacing.", ["Switched to Mobile canvas"]);
      return;
    }
    if (/\b(desktop\s+(?:view|mode|layout)|switch\s+to\s+desktop)\b/i.test(prompt)) {
      setDevice("desktop");
      appendMessage("meyu", "Switched back to the **Desktop** canvas.", ["Switched to Desktop canvas"]);
      return;
    }
    if (/\b(enter|open|switch\s+to)\s+preview\b/i.test(prompt)) {
      setEditMode("preview");
      appendMessage("meyu", "Preview mode is active! Ask me anytime to return to Edit mode.", ["Opened live Preview mode"]);
      return;
    }
    if (/\b(back\s+to\s+edit|edit\s+mode)\b/i.test(prompt)) {
      setEditMode("edit");
      appendMessage("meyu", "Back in **Edit mode** — ready for your next change.", ["Returned to Edit mode"]);
      return;
    }

    // C. Status / Help / Inspection query
    if (/^\s*(help|what\s+can\s+you\s+do|status|what\s+sections|summarize|review)\b/i.test(prompt)) {
      const list = state.sections.length
        ? state.sections.map((s, idx) => `${idx + 1}. ${s.type}`).join(", ")
        : "none yet (blank canvas)";
      appendMessage(
        "meyu",
        `Your canvas currently has **${state.sections.length} section(s)**: ${list}.\nTheme: **${state.theme.font}** typography, **${state.theme.surfaceStyle}** cards, **${state.theme.shell}** shell.\nTry asking me:\n• "Design a light bento portfolio for Maya Chen, product designer"\n• "Add an experience timeline and contact section"\n• "Change accent color to #4E7276 and use serif font"\n• "Delete certifications" or "Clear the canvas"`
      );
      return;
    }

    // Capture a history snapshot BEFORE mutating if needed
    studio.recordHistory?.();

    // C2. Side-by-side Split Row / Combine two sections into one row
    if (/\b(side[\s-]?by[\s-]?side|split\s+row|combine\s+.+\s+(?:into|in)\s+one|pair\s+.+\s+(?:and|with)|next\s+to\s+each\s+other|put\s+.+\s+next\s+to)\b/i.test(prompt)) {
      const mentioned = findMentionedSections(prompt).filter(
        (m) => !["navbar", "pill-nav", "statement-footer", "os-desktop"].includes(m.type)
      );
      if (mentioned.length >= 2) {
        const leftType = mentioned[0].type;
        const rightType = mentioned[1].type;
        let leftSec = state.sections.find((s) => s.type === leftType);
        let rightSec = state.sections.find((s) => s.type === rightType && s !== leftSec);
        if (!leftSec) {
          leftSec = createSection(leftType, { colSpan: 7 });
          state.sections.push(leftSec);
        } else {
          leftSec.data.colSpan = 7;
        }
        if (!rightSec) {
          rightSec = createSection(rightType, { colSpan: 5 });
          const lIdx = state.sections.indexOf(leftSec);
          state.sections.splice(lIdx + 1, 0, rightSec);
        } else {
          rightSec.data.colSpan = 5;
          // Ensure rightSec sits directly after leftSec
          state.sections = state.sections.filter((s) => s !== rightSec);
          const lIdx = state.sections.indexOf(leftSec);
          state.sections.splice(lIdx + 1, 0, rightSec);
        }
        renderPortfolio();
        studio.recordHistory?.();
        appendMessage(
          "meyu",
          `Done! I placed **${mentioned[0].label} (60%)** and **${mentioned[1].label} (40%)** side-by-side in one split row. Click either section to adjust the ratio or swap sides.`,
          [`Split row: ${leftType} (7/12) + ${rightType} (5/12)`],
          true
        );
        setMeyuMood("celebrating", 2200);
        setStatus("Paired two sections side-by-side");
        return;
      } else if (typeof studio.addSplitRowPreset === "function") {
        studio.addSplitRowPreset("projects", "about", 7, 5);
        appendMessage(
          "meyu",
          "Added a **Work (60%) + About (40%)** side-by-side split row to your portfolio! You can swap sections or adjust widths anytime from the section toolbar or Inspector.",
          ["Added Work + About split row"],
          true
        );
        setMeyuMood("celebrating", 2200);
        return;
      }
    }

    // D. Clear canvas / Start from blank
    if (/\b(clear(?:\s+all|\s+the\s+canvas|\s+page|\s+everything)?|start\s+(?:over|from\s+blank|fresh)|wipe\s+canvas|delete\s+everything|remove\s+all\s+sections)\b/i.test(prompt)) {
      startFromBlank();
      studio.recordHistory?.();
      appendMessage("meyu", "All clear! I've reset your workspace to a fresh blank canvas. Tell me what you'd like to build next.", ["Cleared canvas to blank page"], true);
      setMeyuMood("encouraging", 3200);
      setStatus("Canvas cleared");
      return;
    }

    // E. Full Portfolio Design / Generation ("design / build / create / generate / make a ... portfolio")
    const wantsFullBuild =
      /\b(design|create|build|generate|make|craft|set\s+up)\b/i.test(prompt) &&
      /\b(portfolio|site|website|page|layout|template)\b/i.test(prompt);

    if (wantsFullBuild) {
      const roleKey = extractRole(prompt) || "engineer";
      const arch = extractArchitecture(prompt) || (roleKey === "creative" ? "masonry" : roleKey === "designer" ? "bento" : "editorial");
      const nameObj = extractPersonName(prompt) || { first: "Alex", last: "Rivera" };

      state.sections = buildPortfolioByArchitecture(arch, nameObj.first, nameObj.last || "Studio", roleKey);
      state.freeElements = [];
      state.elementOverrides = { desktop: {}, mobile: {} };
      state.selectedSectionId = state.sections[0]?.id || null;

      // Default palette if user didn't specify one explicitly
      const themeApplied = detectAndApplyThemeChanges(prompt, actions);
      if (!themeApplied) {
        if (/\b(light|clean|minimal)\b/i.test(prompt)) {
          applyCustomPaletteObj(MEYU_PALETTES.meyuLight);
          actions.push("Applied Meyu Atelier Light palette");
        } else {
          applyCustomPaletteObj(MEYU_PALETTES.meyuDark);
          actions.push("Applied Meyu Graphite Dark palette");
        }
      }

      // If they also requested extra specific sections during full build (e.g. "with a contact form and certifications")
      const mentioned = findMentionedSections(prompt);
      mentioned.forEach((entry) => {
        if (!state.sections.some((s) => s.type === entry.type)) {
          state.sections.push(createSection(entry.type));
          actions.push(`Included ${entry.label}`);
        }
      });

      const titleInput = document.getElementById("pageTitleInput");
      if (titleInput) titleInput.value = `${nameObj.first}${nameObj.last ? " " + nameObj.last : ""} — Portfolio`;
      const handleInput = document.getElementById("studioHandle");
      if (handleInput) {
        handleInput.value = `${nameObj.first}-${nameObj.last || "studio"}`.toLowerCase().replace(/[^a-z0-9-]+/g, "");
      }

      setModeBadge("ai", "Meyu AI Design");
      applyThemeToCanvas();
      renderPortfolio();
      studio.recordHistory?.();

      actions.unshift(`Generated ${arch} portfolio (${state.sections.length} sections)`);
      appendMessage(
        "meyu",
        `I've designed a fresh **${arch}** portfolio for **${nameObj.first}${nameObj.last ? " " + nameObj.last : ""}**! You can click any text on the canvas to edit directly, drag elements freely, or ask me to tweak colors, add sections, or remove anything.`,
        actions,
        true
      );
      setMeyuMood("celebrating", 2600);
      setStatus(`Designed ${arch} portfolio`);
      return;
    }

    // F. Delete / Remove Operations
    if (/\b(delete|remove|drop|hide|get\s+rid\s+of)\b/i.test(prompt)) {
      // 1. Delete freeform elements
      if (/\b(free\s+elements?|floating|stickers?|badges?)\b/i.test(prompt)) {
        const count = state.freeElements.length;
        if (count > 0) {
          state.freeElements = [];
          actions.push(`Removed ${count} freeform element(s)`);
          mutated = true;
        }
      }

      // 2. Delete last / first section
      if (/\b(last|bottom)\s+section\b/i.test(prompt) && state.sections.length > 0) {
        const removed = state.sections.pop();
        actions.push(`Deleted ${removed.type} section`);
        mutated = true;
      } else if (/\b(first|top)\s+section\b/i.test(prompt) && state.sections.length > 0) {
        const removed = state.sections.shift();
        actions.push(`Deleted ${removed.type} section`);
        mutated = true;
      } else if (/\b(this|selected|current)\s+(section|block)\b/i.test(prompt) && state.selectedSectionId) {
        const idx = state.sections.findIndex((s) => s.id === state.selectedSectionId);
        if (idx >= 0) {
          const [removed] = state.sections.splice(idx, 1);
          state.selectedSectionId = state.sections[0]?.id || null;
          actions.push(`Deleted selected ${removed.type} section`);
          mutated = true;
        }
      }

      // 3. Delete named sections
      const targets = findMentionedSections(prompt);
      targets.forEach((entry) => {
        const before = state.sections.length;
        state.sections = state.sections.filter((s) => s.type !== entry.type);
        if (state.sections.length < before) {
          actions.push(`Removed ${entry.label}`);
          mutated = true;
        }
      });

      // 4. Delete specific skill or project if requested
      if (!mutated && /\bskill\b/i.test(prompt)) {
        const skillSec = state.sections.find((s) => s.type === "skills");
        if (skillSec && skillSec.data.items.length) {
          const removedSkill = skillSec.data.items.pop();
          actions.push(`Removed skill "${removedSkill}"`);
          mutated = true;
        }
      }

      if (mutated) {
        if (!state.sections.some((s) => s.id === state.selectedSectionId)) {
          state.selectedSectionId = state.sections[0]?.id || null;
        }
        renderPortfolio();
        studio.recordHistory?.();
        appendMessage("meyu", "Removed! Your canvas is updated cleanly.", actions, true);
        setMeyuMood("working");
        setStatus("Updated canvas");
        return;
      } else {
        appendMessage("meyu", "I couldn't find that section on your current canvas. Ask **\"what sections do I have?\"** to see everything currently on your page.");
        setMeyuMood("confused", 2600);
        return;
      }
    }

    // G. Reorder / Move Sections ("move projects to top", "move contact to bottom", "move about above projects")
    if (/\b(move|reorder|put|place)\b/i.test(prompt)) {
      const mentioned = findMentionedSections(prompt);
      if (mentioned.length >= 1) {
        const idxA = state.sections.findIndex((s) => s.type === mentioned[0].type);
        if (idxA >= 0) {
          if (/\b(top|first|beginning)\b/i.test(prompt)) {
            const [item] = state.sections.splice(idxA, 1);
            const hasNav = state.sections[0]?.type === "navbar";
            state.sections.splice(hasNav ? 1 : 0, 0, item);
            actions.push(`Moved ${mentioned[0].label} to top`);
            mutated = true;
          } else if (/\b(bottom|end|last)\b/i.test(prompt)) {
            const [item] = state.sections.splice(idxA, 1);
            state.sections.push(item);
            actions.push(`Moved ${mentioned[0].label} to bottom`);
            mutated = true;
          } else if (mentioned.length >= 2) {
            const [item] = state.sections.splice(idxA, 1);
            const idxB = state.sections.findIndex((s) => s.type === mentioned[1].type);
            if (idxB >= 0) {
              const insertAt = /\b(after|below|under)\b/i.test(prompt) ? idxB + 1 : idxB;
              state.sections.splice(insertAt, 0, item);
              actions.push(`Moved ${mentioned[0].label} relative to ${mentioned[1].label}`);
              mutated = true;
            }
          }
        }
      }
    }

    // H. Add Freeform Elements or Items Inside Existing Sections
    const wantsAdd = /\b(add|insert|include|put|create|drop)\b/i.test(prompt);

    if (wantsAdd) {
      // 1. Add a specific project card ("add a project called ...")
      const projMatch = prompt.match(/\bproject\s+(?:called|named|titled)\s+["']?([^".,\n]+)["']?/i);
      if (projMatch) {
        let projSec = state.sections.find((s) => s.type === "projects");
        if (!projSec) {
          projSec = createSection("projects");
          state.sections.push(projSec);
        }
        const title = projMatch[1].trim().toUpperCase();
        projSec.data.items.unshift({
          title,
          role: "Featured Case Study",
          desc: "Designed and built with attention to craft, responsiveness, and clarity.",
          tags: ["Featured", "2026"],
          status: "live",
          image: "",
        });
        actions.push(`Added project "${title}"`);
        mutated = true;
      }

      // 2. Add a specific skill ("add skill Figma" / "add Python to skills")
      const skillMatch =
        prompt.match(/\bskill\s+(?:called\s+)?["']?([a-zA-Z0-9+#./ -]{2,28})["']?/i) ||
        prompt.match(/\badd\s+["']?([a-zA-Z0-9+#./ -]{2,24})["']?\s+to\s+(?:my\s+)?skills\b/i);
      if (skillMatch && !/\bsection\b/i.test(skillMatch[1])) {
        let skillSec = state.sections.find((s) => s.type === "skills");
        if (!skillSec) {
          skillSec = createSection("skills");
          state.sections.push(skillSec);
        }
        const label = skillMatch[1].trim().toUpperCase();
        skillSec.data.items.unshift(label);
        actions.push(`Added skill "${label}"`);
        mutated = true;
      }

      // 3. Add freeform elements (floating button / badge / text / card / image / divider)
      if (!mutated && /\b(floating|freeform|draggable|sticker|badge|button)\b/i.test(prompt) && typeof studio.addFreeElement === "function") {
        const quoteText = prompt.match(/(?:saying|text|label|titled|called)\s+["']?([^"'\n]+)["']?/i)?.[1]?.trim();
        if (/\bbutton\b/i.test(prompt)) {
          studio.addFreeElement("button", quoteText ? { text: quoteText } : {});
          actions.push(`Dropped freeform button${quoteText ? ` "${quoteText}"` : ""}`);
          mutated = true;
        } else if (/\b(badge|sticker)\b/i.test(prompt)) {
          studio.addFreeElement("badge", quoteText ? { text: quoteText } : {});
          actions.push(`Dropped status badge${quoteText ? ` "${quoteText}"` : ""}`);
          mutated = true;
        } else if (/\bcard\b/i.test(prompt)) {
          studio.addFreeElement("card", quoteText ? { title: quoteText } : {});
          actions.push("Dropped floating card");
          mutated = true;
        } else if (/\b(image|photo)\b/i.test(prompt)) {
          studio.addFreeElement("image");
          actions.push("Dropped photo frame");
          mutated = true;
        } else if (/\b(text|heading|note)\b/i.test(prompt)) {
          studio.addFreeElement("text", quoteText ? { text: quoteText } : {});
          actions.push("Dropped freeform heading");
          mutated = true;
        }
      }

      // 4. Add full portfolio sections by name
      if (!mutated) {
        const mentioned = findMentionedSections(prompt);
        mentioned.forEach((entry) => {
          const newSec = createSection(entry.type);
          if (entry.type === "navbar") {
            state.sections.unshift(newSec);
          } else {
            state.sections.push(newSec);
          }
          state.selectedSectionId = newSec.id;
          actions.push(`Added ${entry.label} section`);
          mutated = true;
        });
      }
    }

    // I. Modify Content Fields (Name, Email, Location, Availability, Handle, Bio, Columns, Hero Layout)
    const nameObj = extractPersonName(prompt);
    const roleKey = /\b(role|title|profession|for\s+a|as\s+a|make\s+me\s+a)\b/i.test(prompt) ? extractRole(prompt) : null;
    if (nameObj || roleKey) {
      if (state.sections.length === 0) {
        state.sections.push(createSection("hero"));
        actions.push("Created Hero section");
      }
      if (updatePortfolioIdentity(nameObj, roleKey, actions)) {
        mutated = true;
      }
    }

    const emailMatch = prompt.match(/\b([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\b/);
    if (emailMatch) {
      let contact = state.sections.find((s) => s.type === "contact");
      if (!contact) {
        contact = createSection("contact");
        state.sections.push(contact);
      }
      contact.data.email = emailMatch[1];
      actions.push(`Updated email to ${emailMatch[1]}`);
      mutated = true;
    }

    const locMatch = prompt.match(/(?:location|based\s+in|city|from)\s+(?:to\s+)?["']?([A-Za-z][A-Za-z\s,.-]{2,36})["']?/i);
    if (locMatch && /\b(location|based|city|change|set|update)\b/i.test(prompt)) {
      const loc = locMatch[1].trim().replace(/\.$/, "");
      state.sections.forEach((s) => {
        if (s.type === "contact" || s.type === "bento") s.data.location = loc;
      });
      actions.push(`Updated location to ${loc}`);
      mutated = true;
    }

    const availMatch = prompt.match(/(?:availability|status)\s+(?:to\s+)?["']?([^"'\n.]{3,48})["']?/i);
    if (availMatch) {
      const avail = availMatch[1].trim();
      state.sections.forEach((s) => {
        if (s.type === "contact" || s.type === "bento") s.data.availability = avail;
      });
      actions.push(`Set availability to "${avail}"`);
      mutated = true;
    }

    const handleMatch = prompt.match(/(?:handle|url|slug|link)\s+(?:to\s+)?(?:portforyow\.com\/)?([a-zA-Z0-9-_]{2,24})/i);
    if (handleMatch) {
      const handleInput = document.getElementById("studioHandle");
      const slug = handleMatch[1].toLowerCase();
      if (handleInput) handleInput.value = slug;
      actions.push(`Set URL handle to portforyow.com/${slug}`);
      mutated = true;
    }

    const bioMatch = prompt.match(/(?:change|set|update|rewrite)\s+(?:my\s+)?(?:bio|subtitle|tagline|headline)\s+to\s+["']?([^"'\n]+)["']?/i);
    if (bioMatch) {
      const copy = bioMatch[1].trim();
      state.sections.forEach((s) => {
        if (s.type === "hero") s.data.subtitle = copy;
        if (s.type === "bento") s.data.bio = copy;
        if (s.type === "about") s.data.bio1 = copy;
      });
      state.sidebarData.bio = copy;
      actions.push("Updated portfolio copy");
      mutated = true;
    }

    // Hero layout toggle (split vs centered)
    if (/\b(split\s+hero|hero\s+(?:to\s+)?split)\b/i.test(prompt)) {
      const hero = state.sections.find((s) => s.type === "hero");
      if (hero) {
        hero.data.layout = "split";
        actions.push("Switched Hero to Split layout");
        mutated = true;
      }
    } else if (/\b(center(?:ed)?\s+hero|hero\s+(?:to\s+)?center(?:ed)?)\b/i.test(prompt)) {
      const hero = state.sections.find((s) => s.type === "hero");
      if (hero) {
        hero.data.layout = "centered";
        actions.push("Switched Hero to Centered layout");
        mutated = true;
      }
    }

    // Grid column count adjustment ("make projects 2 columns")
    const colMatch = prompt.match(/\b([234])\s+columns?\b/i);
    if (colMatch) {
      const cols = parseInt(colMatch[1], 10);
      const targetSec =
        state.sections.find((s) => /\bproject/i.test(prompt) && s.type === "projects") ||
        state.sections.find((s) => /\bskill/i.test(prompt) && s.type === "skills") ||
        state.sections.find((s) => s.type === "projects");
      if (targetSec) {
        targetSec.data.columns = Math.min(cols, 3);
        actions.push(`Set ${targetSec.type} grid to ${targetSec.data.columns} columns`);
        mutated = true;
      }
    }

    // J. Theme, Color, Font, Surface, Corner, or Architecture Switch
    if (detectAndApplyThemeChanges(prompt, actions)) {
      mutated = true;
    }

    // Quick template switch by name ("switch to bento grid", "use swiss archive", "use masonry wall")
    if (!mutated) {
      const arch = extractArchitecture(prompt);
      if (arch && /\b(switch|use|try|change\s+layout|make\s+it|apply)\b/i.test(prompt)) {
        const tplMap = {
          bento: "bento-hub",
          sidebar: "sidebar-command",
          editorial: "noir-editorial",
          "swiss-index": "swiss-index",
          masonry: "masonry-wall",
          "dual-split": "dual-craft",
        };
        if (tplMap[arch]) {
          applyTemplate(tplMap[arch]);
          studio.recordHistory?.();
          appendMessage("meyu", `Switched your portfolio architecture to **${arch}**! Everything is editable right on the canvas.`, [`Applied ${arch} architecture`], true);
          setMeyuMood("celebrating", 2400);
          setStatus(`Switched to ${arch}`);
          return;
        }
      }
    }

    // K. Commit changes & reply
    if (mutated) {
      applyThemeToCanvas();
      renderPortfolio();
      studio.recordHistory?.();

      // Gently scroll latest added/selected section into view
      if (state.selectedSectionId) {
        const el = document.querySelector(`[data-sec-id="${state.selectedSectionId}"]`);
        el?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }

      appendMessage(
        "meyu",
        "All set! I've updated your portfolio live on the canvas. Want to adjust anything else?",
        actions,
        true
      );
      setMeyuMood("celebrating", 2200);
      setStatus("Updated live canvas");
    } else {
      appendMessage(
        "meyu",
        "I'd love to help with that! Try being a little more specific about what to design or change — for example:\n• **\"Design a dark bento portfolio for Maya Lin, product designer\"**\n• **\"Add an about section and contact form\"**\n• **\"Switch to Meyu icy teal theme and serif font\"**\n• **\"Change my email to hello@studio.com\"**\n• **\"Delete the skills section\"**"
      );
      setMeyuMood("confused", 2400);
      setStatus("Ready to design on live canvas");
    }
  }

  /* ==========================================================================
     5. EVENT LISTENERS
     ========================================================================== */

  meyuFab.addEventListener("click", () => {
    setPanelOpen(meyuPanel.hidden);
  });

  meyuCompactFab?.addEventListener("click", () => {
    setPanelOpen(meyuPanel.hidden);
  });

  meyuCloseBtn?.addEventListener("click", () => setPanelOpen(false));

  meyuClearChatBtn?.addEventListener("click", () => {
    hideThinkingBubble();
    seedGreeting();
    setMeyuMood("welcome", 2200, "working");
    setStatus("Ready to design on live canvas");
  });

  function submitPrompt(text) {
    const clean = text.trim();
    if (!clean) return;
    appendMessage("user", clean);
    meyuInput.value = "";
    meyuInput.style.height = "auto";
    setMeyuMood("thinking");
    setStatus("Meyu is thinking...");
    showThinkingBubble();

    window.setTimeout(() => {
      hideThinkingBubble();
      executeMeyuPrompt(clean);
    }, 320);
  }

  meyuForm.addEventListener("submit", (e) => {
    e.preventDefault();
    submitPrompt(meyuInput.value);
  });

  meyuInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitPrompt(meyuInput.value);
    }
  });

  meyuInput.addEventListener("input", () => {
    meyuInput.style.height = "auto";
    meyuInput.style.height = `${Math.min(meyuInput.scrollHeight, 92)}px`;
  });

  document.querySelectorAll("[data-meyu-prompt]").forEach((chip) => {
    chip.addEventListener("click", () => {
      submitPrompt(chip.dataset.meyuPrompt || "");
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !meyuPanel.hidden) {
      setPanelOpen(false);
      meyuFab.focus();
    }
  });

  // Initialize greeting
  seedGreeting();
})();
