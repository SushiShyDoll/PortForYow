export interface ElementTargetDef {
  sel: string;
  label: string;
}

/**
 * Complete registry of selectable / manipulable component selectors across all 15
 * PortForYow portfolio templates and blank/custom sections.
 */
export const ELEMENT_TARGETS: ElementTargetDef[] = [
  { sel: ".pf-monogram", label: "Nav Logo" },
  { sel: ".pf-pill-brand", label: "Pill Brand" },
  { sel: ".pf-pill-contact", label: "Pill CTA" },
  { sel: ".pf-nav-links a", label: "Nav Link" },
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
  { sel: ".pf-aside-avatar", label: "Sidebar Avatar" },
  { sel: ".pf-aside-name", label: "Sidebar Name" },
  { sel: ".pf-aside-role", label: "Sidebar Role" },
  { sel: ".pf-aside-bio", label: "Sidebar Bio" },
  { sel: ".pf-aside-status", label: "Status Badge" },
  // Wabi-Sabi Zen leaves
  { sel: ".zen-roman", label: "Study Numeral" },
  { sel: ".zen-study-meta strong", label: "Study Title" },
  { sel: ".zen-study-meta small", label: "Study Meta" },
  { sel: ".zen-study-img", label: "Study Photo" },
  { sel: ".zen-author-line", label: "Author Line" },
  // Terminal CLI leaves
  { sel: ".term-host", label: "Terminal Host" },
  { sel: ".term-uptime", label: "Uptime Label" },
  { sel: ".term-prompt-cmd", label: "Command Text" },
  { sel: ".term-line", label: "Terminal Output" },
  { sel: ".term-avatar-frame", label: "Terminal Avatar" },
  { sel: ".term-id-tag", label: "UID Tag" },
  { sel: ".term-name", label: "Terminal Name" },
  { sel: ".term-role", label: "Terminal Role" },
  { sel: ".term-meta-rows strong", label: "Meta Value" },
  { sel: ".term-meta-rows span", label: "Meta Label" },
  // Polaroid leaves
  { sel: ".pol-handwriting", label: "Polaroid Caption" },
  { sel: ".pol-print-cap small", label: "Film Tag" },
  { sel: ".pol-author-photo", label: "Author Photo" },
  { sel: ".pol-print-img", label: "Polaroid Photo" },
  // Cyber-HUD leaves
  { sel: ".cyber-hud-bar > span", label: "HUD Telemetry" },
  { sel: ".cm-code", label: "Metric Code" },
  { sel: ".cm-val", label: "Metric Value" },
  { sel: ".cm-label", label: "Metric Label" },
  { sel: ".cyber-dossier-top span", label: "Dossier Header" },
  { sel: ".cyber-dossier-foot strong", label: "Operator Name" },
  { sel: ".cyber-portrait-box", label: "HUD Portrait" },
  // Brutalist leaves
  { sel: ".brutal-badge-row strong", label: "Creator Name" },
  { sel: ".brutal-badge-row span", label: "Creator Role" },
  { sel: ".brutal-photo-foot span", label: "Issue Meta" },
  { sel: ".bz-num", label: "Card Number" },
  { sel: ".bz-tag", label: "Card Tag" },
  // Retro OS leaves
  { sel: ".os-file-item", label: "OS File Item" },
  { sel: ".os-win-bar > span:nth-child(2)", label: "Window Title" },
  // Bento leaves
  { sel: ".bento-name", label: "Bento Name" },
  { sel: ".bento-role", label: "Bento Role" },
  { sel: ".bento-bio", label: "Bento Bio" },
  { sel: ".bento-kicker", label: "Bento Kicker" },
  { sel: ".bento-stat", label: "Bento Stat" },
  // Dedicated image containers across all templates & blank sections
  { sel: ".brutal-photo-wrap", label: "Portrait Photo" },
  { sel: ".os-avatar-chip", label: "OS Avatar" },
  { sel: ".bs-portrait-plate", label: "Editorial Portrait" },
  { sel: ".proj-spot-media", label: "Project Image" },
  { sel: ".proj-bento-media", label: "Project Image" },
  { sel: ".proj-acc-thumb", label: "Project Thumbnail" },
  { sel: ".phud-media", label: "HUD Project Image" },
  { sel: ".pf-proj-media", label: "Project Image" },
  { sel: ".masonry-media", label: "Gallery Image" },
  { sel: ".pf-blk-photo", label: "Photo Block" },
  { sel: ".bento-avatar", label: "Bento Avatar" },
  { sel: ".bento-feat-banner", label: "Featured Image" },
  // Shared text & chip leaves
  { sel: ".pf-tech-chip", label: "Tech Chip" },
  { sel: ".pf-contact-val", label: "Contact Value" },
  { sel: ".pf-contact-label", label: "Contact Label" },
  { sel: ".pf-cert-cat", label: "Cert Category" },
  { sel: ".pf-cert-name", label: "Cert Title" },
  { sel: ".pf-tech-glyph", label: "Tech Glyph" },
  { sel: ".pf-tech-name", label: "Tech Name" },
  { sel: ".sf-email", label: "Footer Email" },
];

export const STUDIO_CHROME_SELECTOR =
  ".sec-toolbar, .pf-blank-adder, .pf-blk-rm, .pf-upload-overlay, .pf-split-slot, .el-quick-bar, .el-rot-float, .el-handle, .el-corner-handle, .pf-sel-overlay, .pf-sec-overlay, .icon-linked-badge";

/**
 * Dedicated image containers whose inner `<img>` is owned by the container itself.
 * Clicking anywhere on the photo selects & edits the container (position, size, border,
 * background, shadow, and corners) rather than trapping selection on a clipped child `<img>`.
 */
export const DEDICATED_IMAGE_CONTAINER_SELECTOR =
  ".pf-portrait-box, .pf-about-photo, .pf-aside-avatar, .zen-portrait-frame, .zen-study-img, .pol-author-photo, .pol-print-img, .term-avatar-frame, .brutal-photo-wrap, .cyber-portrait-box, .os-avatar-chip, .bs-portrait-plate, .proj-spot-media, .proj-bento-media, .proj-acc-thumb, .phud-media, .pf-proj-media, .masonry-media, .pf-blk-photo, .bento-avatar, .bento-feat-banner, .dual-center-avatar, .free-el-image";

const EMBEDDED_IMG_OWNER_SELECTOR = `${DEDICATED_IMAGE_CONTAINER_SELECTOR}, .pf-pill-brand, .deck-cta-btn, .deck-card`;

export const EDITABLE_LEAF_SELECTOR =
  "[data-bind], [data-nested], [data-list], [data-nested-list], [data-aside], [data-aside-social], [data-ce-ready='true'], [contenteditable='true'], blockquote, figcaption";

const NESTED_EDITABLE_DESCENDANT_SELECTOR =
  "[data-bind], [data-nested], [data-list], [data-nested-list], [data-aside], [data-aside-social]";

export const FALLBACK_SELECTABLE_SELECTOR = "a, button, h1, h2, h3, h4, p, figure, img";

function humanizeFieldName(raw: string): string {
  const spaced = raw
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[-_]+/g, " ")
    .trim();
  if (!spaced) return "";
  return spaced
    .split(/\s+/)
    .map((word) => {
      const upper = word.toUpperCase();
      if (["CTA", "UID", "ID", "OS", "HUD", "FAQ", "URL"].includes(upper)) return upper;
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(" ");
}

function getEditableLeafMeta(el: HTMLElement): { key: string; label: string } {
  const d = el.dataset;
  const tag = el.tagName.toLowerCase();

  let rawKey = tag;
  let label = "";

  if (d.bind) {
    rawKey = d.bind;
    label = humanizeFieldName(d.bind);
  } else if (d.nestedList) {
    rawKey = `${d.nestedList}-${d.field || "item"}-${d.idx ?? "0"}-${d.subIdx ?? "0"}`;
    label = humanizeFieldName(d.field || d.nestedList);
  } else if (d.nested) {
    rawKey = `${d.nested}-${d.field || "item"}-${d.idx ?? "0"}`;
    label = humanizeFieldName(d.field || d.nested);
  } else if (d.list) {
    rawKey = `${d.list}-${d.idx ?? "0"}`;
    label = humanizeFieldName(d.list);
  } else if (d.aside) {
    rawKey = `aside-${d.aside}`;
    label = humanizeFieldName(d.aside);
  } else if (d.asideSocial !== undefined) {
    rawKey = `aside-social-${d.asideSocial}`;
    label = "Sidebar Social";
  } else if (tag === "blockquote") {
    rawKey = "blockquote";
    label = "Quote";
  } else if (tag === "figcaption") {
    rawKey = "figcaption";
    label = "Caption";
  }

  const key = rawKey.replace(/[^a-z0-9-]+/gi, "-").replace(/^-|-$/g, "") || "leaf";
  if (!label) {
    label =
      tag === "a"
        ? "Link"
        : tag === "button"
          ? "Button"
          : tag.startsWith("h")
            ? "Heading"
            : tag === "strong" || tag === "b"
              ? "Label"
              : tag === "small"
                ? "Caption"
                : "Text";
  }

  return { key, label };
}

/**
 * Tags every manipulable element inside `.pf-section-wrap` and `.pf-sticky-aside`
 * deterministically so every component across all 15 templates is clickable,
 * selectable, draggable, deletable, and listed in the Component Tree.
 */
export function tagCanvasElements(canvasEl: HTMLElement): HTMLElement[] {
  const tagged: HTMLElement[] = [];
  const containers = Array.from(
    canvasEl.querySelectorAll<HTMLElement>(".pf-section-wrap, .pf-sticky-aside")
  );

  containers.forEach((container, cIdx) => {
    const prefix = container.dataset.secId || `aside_${cIdx}`;

    ELEMENT_TARGETS.forEach(({ sel, label }) => {
      container.querySelectorAll<HTMLElement>(sel).forEach((el, idx) => {
        if (el.closest(STUDIO_CHROME_SELECTOR)) return;
        if (!el.dataset.elId) {
          const cleanKey = sel.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "");
          el.dataset.elId = `${prefix}__${cleanKey}_${idx}`;
        }
        if (!el.dataset.elLabel) {
          el.dataset.elLabel = label;
        }
        if (el.tagName === "A" || el.tagName === "IMG") {
          el.setAttribute("draggable", "false");
        }
        if (el.matches(DEDICATED_IMAGE_CONTAINER_SELECTOR)) {
          el.querySelectorAll("img").forEach((img) => img.setAttribute("draggable", "false"));
        }
        tagged.push(el);
      });
    });

    // Universal editable-leaf pass: guarantees 100% of bound/editable text, labels,
    // captions, metrics, tags, and quotes across all 15 templates are selectable & editable.
    const edKeyCounts = new Map<string, number>();
    container.querySelectorAll<HTMLElement>(EDITABLE_LEAF_SELECTOR).forEach((el) => {
      if (el.dataset.elId) return;
      if (el.closest(STUDIO_CHROME_SELECTOR)) return;
      if (el.querySelector(NESTED_EDITABLE_DESCENDANT_SELECTOR)) return;
      const { key, label } = getEditableLeafMeta(el);
      const keyIdx = edKeyCounts.get(key) ?? 0;
      edKeyCounts.set(key, keyIdx + 1);
      el.dataset.elId = `${prefix}__ed-${key}_${keyIdx}`;
      el.dataset.elLabel = label;
      if (el.tagName === "A" || el.tagName === "IMG") {
        el.setAttribute("draggable", "false");
      }
      tagged.push(el);
    });

    // Universal catch-all so no button, link, heading, paragraph, or standalone image is ever unclickable
    let autoIdx = 0;
    container.querySelectorAll<HTMLElement>(FALLBACK_SELECTABLE_SELECTOR).forEach((el) => {
      if (el.dataset.elId) return;
      if (el.closest(STUDIO_CHROME_SELECTOR)) return;
      if (el.classList.contains("pf-upload-overlay")) return;
      // Do not shadow already-tagged image containers or compact avatar widgets with a separate inner <img> target
      if (el.tagName === "IMG" && el.parentElement?.closest(EMBEDDED_IMG_OWNER_SELECTOR)) {
        el.setAttribute("draggable", "false");
        return;
      }
      const cleanTag = el.tagName.toLowerCase();
      el.dataset.elId = `${prefix}__auto-${cleanTag}_${autoIdx++}`;
      el.dataset.elLabel =
        cleanTag === "a"
          ? "Link"
          : cleanTag === "button"
            ? "Button"
            : cleanTag === "img" || cleanTag === "figure"
              ? "Image"
              : cleanTag.startsWith("h")
                ? "Heading"
                : "Text";
      if (el.tagName === "A" || el.tagName === "IMG") {
        el.setAttribute("draggable", "false");
      }
      tagged.push(el);
    });
  });

  return tagged;
}
