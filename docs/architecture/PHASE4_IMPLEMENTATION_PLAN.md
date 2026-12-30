# PortForYow — Phase 4 Implementation Plan (V2.1 Zero-Budget MVP)

**Milestone:** Phase 4 — Export Engine v2 (HTML & Offline ZIP), Version History & Audit Mode, Studio Asset Library & Hybrid Video Component
**Target Branch:** `feat/component-customization` (local checkpoint commits; no production cutover)
**Budget Constraint:** **\$0/month** recurring infrastructure spend (Cloudflare Workers Free + R2 Free 10 GB + Supabase Free 500 MB)
**Status:** Proposed Plan — Awaiting Owner Approval Before Phase 4 Implementation Begins

---

## 1. Objectives & Alignment with Approved Roadmap

Phase 4 builds directly on the verified Phase 2 R2 Asset Engine and Phase 3 Canonical Document V2 / React Renderer / `portfolio_versions` foundation to deliver immediate zero-server-cost portfolio portability and media workflows:

1. **Export Engine v2 (Priority 1 MVP)**: Self-contained offline **Standalone HTML** and **Static ZIP Bundle** (`index.html`, `styles.css`, `./assets/*`, `ASSETS_LICENSE.txt`, `README.txt`) with 100% visual parity across all 15 templates, custom overrides, asymmetric/beveled corners, inline text, images, and videos — verified in Playwright with all external network requests blocked.
2. **Version History UI & Deterministic Audit Mode**: Expose the already-live `public.portfolio_versions` + `p3_create_portfolio_version` bounded checkpoints in Studio (manual snapshots, pre-publish pins, non-destructive restore with automatic `restore_backup` checkpoint) and ship local zero-cost deterministic **Audit Mode** (contrast, missing alt text, broken links, oversized inline Base64 warnings, motion/media weight checks).
3. **Studio Asset Library & SWI Platform Assets**: In-Studio media drawer for user uploads (`users/{userId}/*`) and shared platform assets (`platform/*`) with live per-user `50 MB` quota indicator, safe delete handling `409 ASSET_IN_USE` (distinguishing active draft vs. immutable version checkpoint refs), and initial curated SWI platform asset seeding (replacing hotlinked external Unsplash URLs progressively without breaking existing visual baselines).
4. **Hybrid Video Component**: First-class `video` component supporting privacy-enhanced YouTube/Vimeo click-to-load facades and `<= 20 MB` direct R2 MP4/WebM playback, client-side WebP poster thumbnail extraction, Edit vs. Preview gating, Corner Customization compatibility, and offline ZIP export bundling.

---

## 2. Explicit Approval Boundaries Before Coding Starts

The following items require explicit owner sign-off before executing their respective checkpoints:

1. **New Dependency Approval**: Adding **`fflate`** (~8 kB gzipped, zero-dependency MIT ZIP encoder, lazy-loaded strictly inside the on-demand export chunk) for Checkpoint 4.1 ZIP bundling.
2. **No Paid Services or Production Cutover**: Production Vercel hosting and production R2 bucket (`portforyow`) remain untouched throughout Phase 4.
3. **Platform Asset Seeding Boundary**: Seeding licensed SWI assets into staging R2 (`portforyow-staging-assets` under `platform/*`) and inserting `scope = 'platform'` rows into `public.assets` requires explicit approval per batch (staying strictly `<= 1 MB` per asset where practical and well inside Free 10 GB storage).
4. **Visual Baseline Preservation**: Existing 26 Playwright visual regression baselines MUST remain unmodified during all Phase 4 checkpoints (any intentional new template/UI surface gets its own additive test rather than overwriting Phase 1 baselines).

---

## 3. Incremental Checkpoint Plan

### Checkpoint 4.1 — Export Engine v2 (Standalone HTML Hardening + Lazy `fflate` Offline ZIP)
- **Scope**:
  - Fix remaining export parity gaps:
    1. Filter Google Fonts `<link>` tags to only the 1–3 font families actually referenced by the active portfolio theme/overrides (instead of loading all fonts unconditionally).
    2. Emit deterministic CSS for asymmetric & beveled corners (`clip-path` + `border-radius`), responsive desktop/mobile overrides, and inline text edits cleanly inside the exported stylesheet.
    3. Add lazy-loaded ZIP bundler (`src/engines/export/zipExporter.ts` using `fflate`) producing `index.html`, `styles.css` (`portfolio-runtime.css` + custom overrides), `./assets/<assetId>.<ext>` (rewriting `pf-asset://` references to relative `./assets/...` paths with clean placeholder fallback if any private asset fetch fails), and `ASSETS_LICENSE.txt` (attribution metadata from `assets.license_meta`).
    4. Keep `standaloneExporter.ts` and `zipExporter.ts` strictly inside on-demand dynamic `import()` chunks so initial `StudioPage` bundle stays `< 500 kB`.
- **Verification**:
  - Unit tests verifying ZIP archive entries, zero leaked `pf-asset://` or `X-Amz-Signature=` strings, filtered Google Font URLs, and safe HTML/CSS escaping.
  - Playwright offline parity test: export a portfolio containing customized corners + inline edits + image, open the exported output with external network blocked (`page.route('**/*', abort)`), and verify rendering + interactive tabs/accordions/theme toggle.

### Checkpoint 4.2 — Version History Panel & Non-Destructive Restore
- **Scope**:
  - Wire Studio Version History modal/drawer (feature-flagged behind `VITE_ENABLE_ATOMIC_SAVE_RPC`) to live `public.portfolio_versions` and `p3_create_portfolio_version`:
    - Create labeled manual checkpoint (`reason = 'manual'`) and pin/unpin status display (`X / 10` unpinned, `Y / 5` pinned).
    - Surface clear user-friendly errors for `PINNED_LIMIT_REACHED` and `SNAPSHOT_TOO_LARGE` (`> 2 MiB` legacy Base64 warning with guidance to replace Base64 images with R2 assets).
    - Non-destructive restore flow: automatically creates a `reason = 'restore_backup'` checkpoint of the current state before hydrating the chosen historical snapshot and saving atomically via `p3_save_portfolio_with_assets`.
- **Verification**:
  - Unit tests covering checkpoint creation, restore backup creation, error messaging, and atomic save integration.
  - Playwright functional test exercising Version History UI with mocked/isolated endpoints; zero visual baseline changes.

### Checkpoint 4.3 — Local Deterministic Audit Mode (Zero-Cost Meyu Pre-Publish Checks)
- **Scope**:
  - Implement pure deterministic `src/domain/audit/portfolioAuditor.ts` running client-side at `$0` API cost:
    - WCAG AA text/background contrast checks on active theme palette & element overrides.
    - Missing image `alt` descriptions and unresolved placeholder links (`#top` / empty `href`).
    - Legacy Base64 payload bloat warning (flagging snapshots approaching the `2 MiB` version cap).
    - Section/media count & accessibility heading hierarchy checks (`h1` presence).
  - Connect to the existing Studio Audit Mode toolbar button (which was documented as a pre-existing missing UI handler in Phase 1).
- **Verification**:
  - Unit tests verifying deterministic detection of contrast failures, missing alt text, Base64 bloat, and clean passing portfolios.
  - Playwright functional test confirming Audit panel opens/closes cleanly without altering existing visual baselines.

### Checkpoint 4.4 — Studio Asset Library Drawer & Platform Asset Integration
- **Scope**:
  - Add reusable `AssetLibraryDrawer` inside Studio Left Drawer / image replacement picker (behind `VITE_ENABLE_R2_ASSETS`):
    - Tabs: **My Uploads** (`scope = 'user'`) and **Platform Library** (`scope = 'platform'`, categorized by `images`, `icons`, `backgrounds`, `motion`, `videos`).
    - Live storage quota meter (`usedBytes / 50 MB`) sourced from `GET /api/v1/assets` + `user_storage_usage`.
    - Safe deletion flow displaying clear feedback when `409 ASSET_IN_USE` is returned (informing user whether the asset is used in an active portfolio draft or a saved version checkpoint).
  - Add a dry-run/staging platform asset seeding utility (`scripts/seed-platform-assets.mjs`) that uploads curated, license-verified SWI assets to `platform/*` and records `license_meta` attribution rows.
- **Verification**:
  - Unit tests covering quota meter rendering, platform vs. user asset filtering, `ASSET_IN_USE` error handling, and `pf-asset://` insertion into sections/freeform images.
  - Staging smoke test verifying user upload → library listing → insertion → protected delete (`409 ASSET_IN_USE`) → cleanup.

### Checkpoint 4.5 — Hybrid Video Component (`VideoComponent`)
- **Scope**:
  - Register `free.video` (and video-capable media slots) in `ComponentRegistry` with explicit capabilities (`corners: true`, `resizable: "both"`, `rotatable: true`, `mediaSource: "video"`).
  - Implement `VideoElementView` supporting:
    - Privacy-enhanced YouTube (`youtube-nocookie.com`) and Vimeo click-to-load poster facades (strict URL allowlist parser in `src/domain/security/sanitizers.ts`; zero arbitrary `<iframe>` injection).
    - Direct R2 MP4/WebM playback (`<= 20 MB`) with automatic client-side WebP poster extraction via offscreen `<video>` + `<canvas>` during upload (stored as thumbnail/poster metadata within user storage quota).
    - Strict Edit vs. Preview interaction gating (dragging/selecting/corner-editing works in Edit mode; playback activates in Preview and Export).
    - Standalone HTML & Offline ZIP export parity (bundling direct R2 videos into `./assets/` and preserving click-to-load embeds).
- **Verification**:
  - Unit tests for YouTube/Vimeo URL parser security (blocking non-allowlisted domains, `javascript:`, malformed IDs), poster extraction fallback, and ZIP export bundling.
  - Playwright functional test verifying Edit vs. Preview video gating, corner customization on video container, and offline export markup.

---

## 4. Database & Infrastructure Impact

- **Database Migrations Needed**: None required for Checkpoints 4.1–4.3 (existing `portfolio_versions`, `assets`, `asset_references`, and `p3_*` RPCs already support them!). Checkpoint 4.4/4.5 will only require a tiny additive column/policy review if `poster_asset_id` is stored explicitly on `public.assets` (otherwise `license_meta` / `assets` metadata or separate `thumbnails/` asset reference works with zero schema changes).
- **Worker CPU Budget**: Keep all new Worker endpoints (if any) within the `< 7 ms` warm CPU target; ZIP assembly and video poster extraction run 100% client-side in the browser (**0 ms Worker CPU**).
- **Pre-Launch Carryover Tracked**:
  - Full Docker/local-Supabase `pg_restore` drill (preserving ownership, privileges, and RLS).
  - Realistic `sign-read` batch size (10–30 assets) CPU benchmark on staging Worker.
  - Google OAuth live browser sign-in verification once redirect URLs are confirmed.
  - Scheduled cleanup cron dry-run & activation verification.
