# PortForYow — Standalone Export Engine Architecture V2.0

**Status:** Proposed Target Architecture (Pending Owner Approval)
**Current Baseline:** `src/engines/export/standaloneExporter.ts` (417 lines) — single-file HTML download with **four verified defects**:
1. **Section element overrides silently fail**: `buildExportOverridesCss` targets `[data-el-id="..."]`, but `renderSectionContent` never emits `data-el-id` and `STANDALONE_RUNTIME_JS` never runs `tagCanvasElements()`.
2. **`inlineTextMap` edits are completely omitted** from exported HTML.
3. **Animations are completely omitted** from exported CSS/HTML.
4. **Full 240 KB `studio.css`** (including editor chrome, inspector, drawer, and dashboard styles) is embedded into every exported HTML file AND imported raw into the Studio JS bundle (`standaloneExporter.ts:18`).

---

## 1. Export Formats & Goals

Exported portfolios MUST be **completely independent of the PortForYow editor runtime**, cleanly structured, safe, fast, and hostable anywhere (Netlify Drop, GitHub Pages, Vercel, Cloudflare Pages, S3, local browser preview).

| Export Format | Output Structure | Best Use Case |
| :--- | :--- | :--- |
| **1. Static Site ZIP Package (Recommended Primary)** | `index.html`, `styles/portfolio.css`, `scripts/runtime.js`, `assets/<assetId>.<ext>`, `manifest.json`, `README.md` | Hosting on GitHub Pages, Netlify, Vercel, Cloudflare Pages, or full offline archival (supports images, direct videos up to 20 MB, and Lottie JSON cleanly with relative paths!) |
| **2. Single-File HTML (`<slug>-portfolio.html`)** | Self-contained `.html` with extracted portfolio-only CSS, minimal runtime JS, and optional inline images (`<= 5 MB` total budget) or public CDN links | Quick email/USB sharing and instant local double-click preview |

*(ZIP packaging uses dynamic `import("jszip")` or lightweight `fflate` ~8 KB gzipped — loaded ONLY when the user clicks Export ZIP, adding 0 KB to initial Studio load.)*

---

## 2. Export Pipeline Architecture

1. **Validate & Sanitize Snapshot**: Run `PortfolioDocumentV2` through Zod validation, URL protocol allowlisting, CSS token/value sanitization (blocking `</style>`, `expression()`, `url(javascript:)`), and HTML escaping.
2. **Resolve & Bundle Assets**:
   - Collect all unique `assetId`s from `document.assets`.
   - For **ZIP Export**: Fetch each authorized R2 user/platform asset binary, place at `./assets/{assetId}.{ext}`, and rewrite `resolveAssetUrl(assetId)` → `./assets/{assetId}.{ext}`. Include `ASSETS_LICENSE.txt` recording attribution/license metadata from `assets.license_meta` for platform assets.
   - **Missing Asset Recovery**: If an asset fails to fetch (e.g. deleted or offline), emit a structured warning in the Export Summary UI and render a clean styled fallback placeholder rather than aborting or outputting broken `<img>` tags.
3. **Render via Shared Rendering Contract**:
   - Invoke the exact same React `<PortfolioRenderer target="export" />` via `renderToStaticMarkup` so every node carries its canonical `data-node-id`, exact responsive layout, corners (`border-radius` + `clip-path`), concentric padded-image framing, and inline text edits!
4. **Extract Minimal Portfolio-Only CSS**:
   - Split `src/styles/studio.css` cleanly into:
     - `src/styles/studio-chrome.css` (editor topbar, drawers, inspector, overlays — **never exported**)
     - `src/styles/portfolio-runtime.css` (portfolio layout, shells, theme tokens, templates, motion keyframes — **shared by canvas, published sites, and export**, reducing exported CSS from ~240 KB to ~35–55 KB, or ~10 KB gzipped!).
5. **Minimal Font Loading**:
   - Inspect `document.theme.headingFont`, `document.theme.bodyFont`, and any node-level `typography.fontFamily` overrides to emit a Google Fonts `<link>` requesting **only the 1–3 fonts actually used** (instead of all 28 font families!) with graceful system-font fallback stacks for offline viewing.
6. **Lightweight Offline Runtime JS (`~4 KB` minified)**:
   - Pure vanilla JS with zero framework dependencies supporting:
     - Theme light/dark toggle (`toggle-pf-theme`)
     - Hero typewriter animation
     - FAQ & project accordions (`toggle-faq`, `toggle-proj-acc`, `toggle-learn-more`)
     - Terminal CLI tab switcher (`switch-terminal-cmd`)
     - Archive/certification filters (`filter-index`, `filter-cert`)
     - Copy email (`copy-email`) + smooth anchor scrolling
     - `IntersectionObserver` scroll-triggered motion & off-screen ambient video pausing + `prefers-reduced-motion` handling
     - Lazy-loaded Lottie player snippet (included ONLY when the document actually contains a Lottie node)

---

## 3. Feature Exportability & Compatibility Matrix

| Portfolio Feature | Single-File HTML Export | Static ZIP Package | Offline Behavior | External Service Required? |
| :--- | :--- | :--- | :--- | :--- |
| **Layout, Sections, Shells (Top-Down & Sticky Sidebar)** | Full | Full | 100% offline | None |
| **All Per-Element Overrides (Position, Size, Rotation, Typography, Colors, Gradients, Shadows)** | Full *(fixed via canonical `data-node-id`)* | Full | 100% offline | None |
| **Corner Customization (Rounded, Beveled, Asymmetric, Concentric Image Frames)** | Full | Full | 100% offline | None |
| **Responsive Desktop & Mobile Overrides** | Full (`@media (max-width: 768px)`) | Full | 100% offline | None |
| **Images (R2 User & Platform Assets)** | Inline Data URLs (if total `<= 5 MB`) or CDN URLs | Bundled in `./assets/` (relative paths) | 100% offline in ZIP | None in ZIP |
| **Direct R2 Videos (`<= 20 MB`)** | Public CDN link (never inlined) | Bundled in `./assets/` + poster WebP | 100% offline in ZIP | None in ZIP |
| **YouTube / Vimeo Embeds** | Privacy-enhanced iframe + facade | Same | Shows poster + external link card offline | YouTube / Vimeo |
| **CSS / WAAPI Motion & Scroll Triggers** | Full + reduced-motion support | Full + reduced-motion support | 100% offline | None |
| **Lottie Vector Motion** | Bundled JSON + lightweight player CDN/inline | Bundled JSON + local player script | 100% offline in ZIP | None in ZIP |
| **Interactive Widgets (Accordions, Tabs, Filters, Theme Toggle, Copy Email)** | Full | Full | 100% offline | None |
| **Google Fonts** | Filtered `<link>` (1–3 used fonts) + system fallbacks | Filtered `<link>` + system fallbacks | Uses system fallback fonts cleanly offline | Google Fonts CDN (optional) |
| **Contact Form Submission** | Static UI + `mailto:` fallback or user-configured form endpoint (Formspree/Web3Forms) | Same | N/A (requires network to send email) | External form endpoint or visitor mail client |
| **Meyu AI & Editor Controls** | Strictly stripped | Strictly stripped | N/A | N/A |

---

## 4. Export Security Requirements
- Strict HTML escaping on all text and attributes; URL allowlist (`https:`, `http:`, `mailto:`, `tel:`, `#`, `./assets/`) rejecting `javascript:` and `data:text/html`.
- Dedicated CSS serializer escaping `</style>` sequences and validating color/font/shadow/length syntax before writing `<style>` blocks.
- Optional `<meta http-equiv="Content-Security-Policy">` emitted in exported `index.html` tailored to the portfolio's actual external origins (e.g. `fonts.googleapis.com`, `youtube-nocookie.com` only if embeds exist).
- Never include private R2 presigned URLs, Supabase URLs/keys, or user PII/internal IDs in exported packages.
