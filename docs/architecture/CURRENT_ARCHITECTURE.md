# PortForYow — Current Architecture & Repository Audit

**Audit Date:** 2026-12-27
**Audited Worktree / Branch:** `feat/component-customization` (HEAD `02f99dc`, merged to `main` at `2a485af`)
**Scope:** Strictly read-only inspection of the repository, live Supabase project (`andshonhztmlimdgpmmh`), and Vercel project (`prj_2GwDcM7JedyrxIzy8x1pSq2f1qLr`). Zero application code or database mutations were performed during this audit.

---

## 1. Verified Technology Stack & Dependencies

From `package.json:1-27` and `vite.config.ts:1-27`:

| Layer | Technology | Installed Version | Notes |
| :--- | :--- | :--- | :--- |
| UI Framework | React + React DOM | `19.1.0` | Mounted via `<StrictMode>` in `src/main.tsx:12-16` |
| Routing | `react-router-dom` | `7.5.0` | Lazy-loaded routes in `src/app/App.tsx:6-55` |
| State Management | `zustand` | `5.0.3` | Single monolithic store in `src/stores/editorStore.ts` (1,136 lines) |
| Backend SDK | `@supabase/supabase-js` | `2.49.4` | Auth + direct PostgREST table CRUD (`src/services/supabase/*`) |
| Build Tool | Vite + `@vitejs/plugin-react` | `6.3.2` / `4.4.1` | Manual chunks (`react-vendor`, `supabase`, `state`); `StudioPage` chunk is ~702 KB |
| Language | TypeScript | `~5.8.3` | `strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true` (`tsconfig.app.json`) |
| Hosting | Vercel (`portforyow`) | Framework: `vite` | Production URL: `portforyow.vercel.app`; SPA rewrite configured via Vercel Project Route |
| Database & Auth | Supabase (`ap-south-1`) | PostgreSQL `17.12` | 1 table (`public.portfolios`), 0 rows, 0 Edge Functions |
| Object Storage | Cloudflare R2 | Prepared externally | Account, billing, bucket, prefixes, and API keys ready; **not yet integrated into code** |
| Testing | *None* | *Missing* | Zero test runners or test files in repository |

---

## 2. Repository Structure & File Footprint

Legacy vanilla HTML/CSS/JS files (`studio.html`, `studio.js`, `legacy/`, etc.) were fully removed prior to this audit. The repository now contains a clean React + Vite layout with **no existing `docs/` folder** prior to V2.0 documentation:

- `src/app/` — `App.tsx` (routing shell), `routes/RouteStubs.tsx` (`LegacyHtmlRedirect` + unused `FoundationRouteShell`).
- `src/components/common/` — `BrandMark.tsx`, `MeyuMascot.tsx`, `ScrubbableNumberInput.tsx`.
- `src/engines/canvas/` — `PortfolioCanvas.tsx` (88 KB / 2,370 lines), `sectionRenderer.ts` (94 KB / 1,763 lines), `appIcons.ts` (38 KB), `cornerEngine.ts` (23 KB), `elementTargets.ts` (18 KB), `overrideEngine.ts` (13 KB).
- `src/engines/export/` — `standaloneExporter.ts` (20 KB / 417 lines).
- `src/features/auth/` — `AuthContext.tsx`, `AuthLayout.tsx`, `LoginPage.tsx`, `SignupPage.tsx`.
- `src/features/dashboard/` — `PortfoliosPage.tsx`, `PortfolioModals.tsx`.
- `src/features/editor/` — `StudioPage.tsx`, `StudioTopbar.tsx`, `StudioLeftDrawer.tsx` (54 KB), `StudioInspector.tsx` (69 KB), `CornersInspectorSection.tsx` (44 KB), `SelectionFloatBar.tsx` (33 KB), `ComponentHierarchyTree.tsx` (22 KB), `StudioLauncher.tsx`, `sectionFactory.ts` (59 KB), `sectionManager.ts`, `templatePreviewGraphic.ts`, `themeUtils.ts`, `useStudioCloud.ts`.
- `src/features/marketing/` — `MarketingPage.tsx`, `ShowcaseCardFrame.tsx`, `InspectModal.tsx`.
- `src/features/meyu/` — `MeyuAssistantPanel.tsx`, `regexCommandParser.ts`, `commandBus.ts`.
- `src/features/portfolios/` — `templateData.ts` (81 KB / 2,462 lines), `templateRegistry.ts`, `palettes.ts`.
- `src/services/supabase/` — `client.ts`, `auth.ts`, `portfolios.ts`.
- `src/stores/` — `editorStore.ts` (38 KB / 1,136 lines).
- `src/styles/` — `studio.css` (240 KB / 11,212 lines), `marketing.css` (72 KB), `portfolios.css` (24 KB), `auth.css` (15 KB), `meyu-mascot.css`, `base.css`.
- `public/assets/` — Brand PNGs (`favicon.png`, logos/emblems) + `mascot.png` (812 KB) + **9 Meyu PNGs at 4.5–5.1 MB each (~42 MB total)**.

---

## 3. Feature-by-Feature Audit & Classification Matrix

Classifications used strictly per milestone standards:
- **Implemented and verified** — Built and verified via live inspection/testing in this worktree.
- **Implemented but unverified** — Code complete statically, no automated test coverage or end-to-end runtime verification in this audit.
- **Partially implemented** — Exists in UI or partial code, but key functionality is broken, stubbed, or incomplete.
- **Missing** — Not present in the repository or infrastructure.
- **Requires refactoring** — Works partially or fully today, but has structural, security, or scaling defects.
- **Requires owner approval** — Architectural, security, infrastructure, or billing decision requiring SWI owner sign-off.

| Subsystem | Classification | Exact Code / Infra Evidence | Key Findings |
| :--- | :--- | :--- | :--- |
| **React/Vite Migration & App Shell** | Implemented and verified | `src/main.tsx:1-16`, `src/app/App.tsx:1-55`, `vite.config.ts` | Legacy static files removed; production `tsc -b && vite build` passes; `portforyow.vercel.app` live. Dead export `FoundationRouteShell` (`RouteStubs.tsx:17-47`). |
| **Authentication (Email + Google OAuth)** | Implemented but unverified | `src/features/auth/*`, `src/services/supabase/auth.ts:1-206` | Full login, signup, reset, recovery, `next` path whitelist (`auth.ts:17-39`), and Google OAuth flows; zero automated tests. |
| **Dashboard & Portfolio CRUD** | Implemented but unverified | `src/features/dashboard/PortfoliosPage.tsx`, `PortfolioModals.tsx`, `src/services/supabase/portfolios.ts` | Lists, searches, filters, creates, renames, duplicates, and deletes `public.portfolios` rows. Displays non-clickable `portforyow.com/{handle}` text. |
| **Live Supabase Database & RLS** | Implemented and verified *(hardening required)* | Live project `andshonhztmlimdgpmmh` (`ap-south-1`, PG `17.12`); migration `20261223130819_create_portfolios_table` | `public.portfolios` has RLS enabled with 4 `(SELECT auth.uid()) = user_id` policies and `updated_at` trigger. **No migrations committed in Git.** Security Advisor warns `public.rls_auto_enable()` (`SECURITY DEFINER`) is callable by `anon`/`authenticated`. |
| **Section Selection & Management** | Implemented and verified | `src/features/editor/sectionManager.ts`, `PortfolioCanvas.tsx`, `ComponentHierarchyTree.tsx`, `StudioInspector.tsx` | Stable section IDs, move up/down, duplicate with unique descendant IDs, delete with artifact pruning, rename, appearance/layout/advanced settings. **Catalog bug**: `StudioLeftDrawer.tsx:110` uses `"blank-section"` while factory/renderer use `"blank-full"`. |
| **Corner Customization & Scrubbable Controls** | Implemented and verified | `src/engines/canvas/cornerEngine.ts`, `CornersInspectorSection.tsx`, `ScrubbableNumberInput.tsx` | Per-corner square/rounded/beveled (`border-radius` + `clip-path`), DOM preset baseline detection, diagonal aspect-scaled preview handles, scrubbable inputs, single-step undo transactions. |
| **Canvas Rendering & Element Overrides** | Requires refactoring | `PortfolioCanvas.tsx:523-578,1861-1875`, `sectionRenderer.ts:1-1763`, `elementTargets.ts:302-380`, `overrideEngine.ts:97-227` | Sections render as raw HTML strings via `dangerouslySetInnerHTML`, wiped and re-tagged via 160+ DOM queries per render. Tight DOM coupling across 5 editor components. |
| **Editor Store & Undo/Redo** | Requires refactoring | `src/stores/editorStore.ts:71-75,243-360` | 60-deep full-document `JSON.parse(JSON.stringify(...))` snapshots duplicate multi-MB Base64 images in RAM. Dead `richTextMap`. Range sliders flood undo history. |
| **Autosave & Unsaved-Changes Guard** | Missing | `src/features/editor/useStudioCloud.ts`, `StudioPage.tsx` | Strictly manual Save button / `Ctrl+S`. No debounced autosave, no `beforeunload` warning. Duplicate `Ctrl+S` listeners (`StudioPage.tsx:107-111` and `useStudioCloud.ts:238-247`). |
| **Asset Storage & Base64 Uploads** | Requires refactoring (R2 Missing) | `StudioPage.tsx:246-292`, `PortfolioCanvas.tsx:78-131,695-715`, `useStudioCloud.ts:42-62` | Zero `supabase.storage` or R2 integration. `FileReader.readAsDataURL` embeds up to 10 MB raw Base64 per image directly into `portfolios.data` JSONB and `sessionStorage` draft stash (breaks >5 MB). Unsanitized SVG accepted (`image/svg+xml`). |
| **Video Management** | Missing | Not present in `src/` | No video component, embed sanitizer, or R2 video upload pipeline exists. |
| **Motion & Animations** | Partially implemented *(Broken)* | `overrideEngine.ts:23-33,216-226`, `StudioLeftDrawer.tsx:681-752`, `studio.css:6743-7034` | `overrideEngine.ts` writes `data-pf-anim`, while `studio.css` listens only to `data-el-anim` with different preset IDs and unset CSS vars. Animations have **zero visual effect** in edit, preview, or export. |
| **Meyu AI Assistant** | Partially implemented | `src/features/meyu/MeyuAssistantPanel.tsx`, `regexCommandParser.ts`, `commandBus.ts` | 100% local deterministic regex parser with 240 ms fake delay; zero LLM API calls. `commandBus` bypasses locked-section checks and orphan cleanup on `delete_sections_by_type`, and pushes multiple undo entries for multi-command prompts. |
| **Publishing Engine** | Partially implemented *(Hosting Missing)* | `StudioPage.tsx:294-309,603-668`, `App.tsx:35-50`, `portfolios.ts` | Publish button only updates `status: "published"` in DB (without awaiting completion before showing success modal). No public portfolio route, no public slug resolution, no unique handle constraint, no BYOA GitHub/Vercel flow. |
| **Standalone HTML Export** | Partially implemented / Requires refactoring | `src/engines/export/standaloneExporter.ts:1-417`, `overrideEngine.ts:229-310` | **Critical bug**: Exported CSS targets `[data-el-id="..."]`, but `sectionRenderer.ts` never outputs `data-el-id` and `STANDALONE_RUNTIME_JS` never tags elements — so **all section element overrides are lost on export**. `inlineTextMap` and animations are also omitted. Bundles full 240 KB `studio.css` (including editor chrome). |
| **Security Architecture** | Requires refactoring / Requires owner approval | `sectionRenderer.ts` (25+ lines), `standaloneExporter.ts:385-391`, `overrideEngine.ts:230-297`, `InspectModal.tsx:33`, `StudioPage.tsx:67-71` | Stored XSS via unescaped `<img src>` and `id` interpolation; `javascript:` URLs in nav/footer links; CSS `</style>` breakout in export; unsanitized SVG uploads; wildcard `postMessage("*")`; no CSP; live Supabase `rls_auto_enable()` advisor warning. |
| **Automated Testing** | Missing | `package.json` | Zero unit, integration, E2E, RLS, or visual regression tests. |

---

## 4. Critical Security, Performance, and Correctness Findings

### 4.1 High-Severity Security Findings (Verified in Code & Live DB)
1. **Stored & Exported HTML Attribute Injection / XSS (`sectionRenderer.ts`)**: 25 `<img src="${...}">` sites (`:98, 127, 136, 312, 352, 403, 414, 448, 464, 515, 551, 626, 685, 768, 836, 857, 900, 1132, 1181, 1260, 1296, 1346, 1401, 1429, 1737`) and 29 `id="${sec.id}"` sites interpolate untrusted data without `escapeHtml()` or URL scheme validation into `dangerouslySetInnerHTML` and exported HTML.
2. **Unsafe Link Schemes (`sectionRenderer.ts:102, 651, 731, 747`)**: `escapeHtml(l.href)` does not block `javascript:` or `data:text/html` links.
3. **Export `<style>` Breakout / CSS Injection (`standaloneExporter.ts:385-391`, `overrideEngine.ts:230-297`, `sectionManager.ts:271-321`)**: Theme values, override colors/fonts/shadows, and section IDs are interpolated raw into `<style>` blocks.
4. **Unsanitized SVG Uploads (`StudioPage.tsx:260-291`)**: `image/svg+xml` is accepted and stored verbatim as Base64 data URLs.
5. **Unverified `postMessage` Origin (`InspectModal.tsx:33,132`, `StudioPage.tsx:67-71`)**: Uses `"*"` target origin and skips `event.origin` validation.
6. **Live Supabase Advisor Warnings (`0028` / `0029`)**: `public.rls_auto_enable()` is a `SECURITY DEFINER` function executable by `anon` and `authenticated` via PostgREST RPC.
7. **Missing CSP & Unversioned RLS**: No Content-Security-Policy headers; database migrations/RLS policies are not committed to Git.

### 4.2 High-Impact Performance Bottlenecks (Verified)
1. **~42 MB Unoptimized Mascot PNGs**: `public/assets/Meyu/Meyu_*.png` are 4.5–5.1 MB each (2048×2048 PNG), eagerly preloaded (18–37 MB per page load via `preloadMeyuPoses`). Converting to WebP/AVIF at 512×512 will reduce payload by >96% (~42 MB → <1.2 MB).
2. **240 KB Raw `studio.css` Imported Into JS Bundle**: `standaloneExporter.ts:18` imports `studio.css?raw`, inflating the `StudioPage` bundle (702 KB uncompressed) and every exported HTML file with editor-only styles.
3. **Full Canvas Re-HTML & DOM Re-Tagging**: `PortfolioCanvas.tsx:1863` re-renders HTML strings for every section on parent renders, triggering `tagCanvasElements` (160+ CSS queries per section) and `applyOverrideToDom` across the entire canvas on selection changes.
4. **28 Google Fonts Loaded Unconditionally**: Loaded on every page load (`index.html:11`) and every export (`standaloneExporter.ts:21-22`), regardless of the 1–2 fonts actually used.
5. **Base64 Bloat in JSONB & 60-Step Deep-Clone History**: Multi-MB Base64 strings stored in `portfolios.data` cause slow saves, `sessionStorage` overflow, and high browser RAM usage.

### 4.3 Verified Functional Bugs & Technical Debt
- **Broken Animations**: `data-pf-anim` (`overrideEngine.ts:217`) vs `data-el-anim` (`studio.css:6743`) + mismatched preset IDs.
- **Broken Export of Section Overrides**: `data-el-id` attributes are missing in exported section HTML (`standaloneExporter.ts`), making all section element overrides (`elementOverrides`) inert in exported files; `inlineTextMap` is also ignored.
- **Broken `"Blank Full Section"` Button**: `StudioLeftDrawer.tsx:110` inserts `type: "blank-section"` instead of `"blank-full"`, rendering blank HTML.
- **Publish Modal Race Condition**: `StudioPage.tsx:307-308` displays "Published" before `saveToCloud()` finishes or succeeds.
- **Duplicated Utilities & Dead Code**: `groupSectionsIntoRows`, `deepClone`, `isHexDark`, `copyTextToClipboard`, duplicate `Ctrl+S` handlers, unused `richTextMap`, unused `FoundationRouteShell`, redundant `APP_ICON_CATALOG`, outdated `README.md` (broken `assets/Meyu/...` image link and "10 templates" text vs 15 actual templates).
