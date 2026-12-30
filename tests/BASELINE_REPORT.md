# PortForYow — Phase 1 Regression Baseline Report

**Captured Date:** 2026-12-28 (BEFORE modifying any application source code in Phase 1)
**Branch:** `feat/component-customization`

---

## 1. Build Baseline (Pre-Phase 1)
- `npm run typecheck` (`tsc -b --noEmit`): **PASS** (0 errors)
- `npm run build` (`tsc -b && vite build`): **PASS** (`StudioPage` bundle `701.97 kB` / `160.79 kB` gzip)

## 2. Automated Baseline Suites Created
- **Unit & Integration (`npm test` → Vitest)**: `tests/unit/baseline.core.test.ts` — **12/12 PASS**
  - All 15 template definitions, legacy alias resolution, Blank `blank-full`, Surprise Me
  - Corner customization engine (rounded + beveled CSS, concentric padded inner image math, linked/indiv, multi-selection `Mixed`)
  - Section management (rename, move up/down, duplicate with unique IDs, delete, Undo/Redo)
  - Free elements, multi-selection, grouping, locking, desktop/mobile responsive override isolation
  - Meyu deterministic local command execution
  - Standalone HTML export generation
- **Playwright Visual Baselines (`tests/e2e/visual-baseline.spec.ts`)**: **26 deterministic screenshots** saved under `tests/e2e/__screenshots__/` (1440×900, `deviceScaleFactor: 1`, `reducedMotion: "reduce"`, external Unsplash & Google Fonts intercepted deterministically via `tests/fixtures/baselineFixtures.ts`):
  - `marketing-desktop.png`, `auth-login.png`, `auth-signup.png`, `dashboard-desktop.png` (isolated mocked Supabase session)
  - `studio-blank-desktop.png`, `studio-interface-desktop.png`, `studio-selection-toolbar-and-corners.png`, `studio-customized-corners-zen.png`, `studio-preview-mode.png`, `studio-mobile-viewport.png`, `studio-meyu-panel.png`
  - All 15 templates: `template-terminal-cli.png` through `template-dual-craft.png`
- **Playwright Functional Baselines (`tests/e2e/functional-baseline.spec.ts`)**: 7 critical E2E user journeys covering Marketing → Studio routing, Auth form rendering, isolated Dashboard search, Section selection/move/duplicate/Undo, Corner preset detection/edit/Undo, Edit vs. Preview gating on Terminal CLI tabs, Meyu command execution, and Standalone HTML export download.

## 3. Known Pre-Existing Defects & Limitations Recorded at Baseline
1. **Audit Mode UI Not Yet Implemented**: There is no standalone "Audit Mode" view in the current codebase (scheduled for Phase 4). Therefore no Audit Mode screenshot exists yet.
2. **Broken Motion Presets**: `overrideEngine.ts` emits `data-pf-anim`, while `studio.css` styles `data-el-anim` with different preset IDs (scheduled for Phase 5).
3. **Export Section Overrides**: `standaloneExporter.ts` emits `[data-el-id]` CSS rules while `sectionRenderer.ts` omits `data-el-id` (scheduled for Phase 4 Export Engine v2).
4. **Known Pre-Existing Phase 1 Targets**: `"blank-section"` vs `"blank-full"` in `StudioLeftDrawer.tsx:110`, duplicate `Ctrl+S` handlers, Publish modal race condition, ~42 MB uncompressed Meyu PNGs, and verified XSS/CSS/SVG/`postMessage` vulnerabilities (addressed in Workstreams B & D).
5. **Areas Requiring Manual Verification**: Live Google OAuth redirect round-trip against Supabase Auth (requires real Google account credentials; not mocked in CI) and live cloud portfolio saving/reopening against production Supabase (not mutated during automated testing).

## 4. Test Commands
- `npm run typecheck` — TypeScript strict check
- `npm run build` — Production bundle build
- `npm test` — Vitest unit & integration tests
- `npm run test:e2e` — Playwright functional + visual regression suite
- `npm run test:e2e:update` — Intentionally update visual baselines (only after owner-approved visual changes; NEVER to silence regressions)
