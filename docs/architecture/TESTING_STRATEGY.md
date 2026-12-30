# PortForYow — Testing & Quality Assurance Strategy V2.0

**Status:** Proposed Target Architecture (Pending Owner Approval)
**Current Baseline:** **Missing.** Zero test runners in `package.json`, zero `*.test.*` / `*.spec.*` files in repository, zero CI test gates.

---

**Permanent Policy Reference:** All testing and regression gates enforce the **Permanent Regression Prevention & Design Preservation Policy** saved in `.agents/rules/regression-prevention-and-design-preservation.md` and `AGENTS.md`. Never auto-update visual regression baselines solely to make failing tests pass.

---

## 1. Recommended Tooling for React 19 + Vite 6 + TypeScript 5.8

| Layer | Recommended Tool | Rationale |
| :--- | :--- | :--- |
| **Unit & Domain Integration Tests** | **Vitest** + **@testing-library/react** + `jsdom` | Native Vite 6 & TypeScript config reuse (`vite.config.ts` aliases `@/*` work out-of-the-box), sub-second watch mode, fast CI execution |
| **End-to-End & Visual Regression** | **Playwright** (`@playwright/test`) | Chromium/WebKit/Mobile viewport emulation, real pointer drag/scrub/resize testing, built-in `toHaveScreenshot()` visual regression, network interception |
| **Accessibility Audits** | **`@axe-core/playwright`** | Automated WCAG 2.1 AA violation checks across Studio UI, Marketing, Auth, and rendered Portfolios |
| **Database & RLS Security Tests** | **Supabase Local CLI (`supabase test db` / pgTAP)** or Vitest integration suite against dedicated test branch | Verifies cross-user isolation, quota lock concurrency, and `anon`/`authenticated` RLS policies automatically before any migration hits production |
| **Performance & Bundle Budgets** | **Lighthouse CI** + Vite Rollup bundle budget check | Enforces `< 300 KB` gzipped Studio initial JS, `< 1.5 MB` mascot assets, and 60 fps canvas interaction benchmarks |

---

## 2. Testing Pyramid & Coverage Matrix

| Test Category | Scope & Specific PortForYow Targets | Execution Cadence |
| :--- | :--- | :--- |
| **1. Unit Tests (Pure Domain — target >= 85% coverage)** | `cornerEngine.ts` (CSS output, bevel polygon math, concentric image padding, DOM baseline parser), `PortfolioDocumentV2` Zod validators & `v1 → v2` migrations, `CommandBus` & Immer patch Undo/Redo, URL/HTML/CSS/SVG/Lottie sanitizers, `VideoSource` embed parser, `MotionConfig` CSS serializer, `TemplateRegistry` completeness | Every PR & pre-commit |
| **2. Component & API Integration Tests** | `ScrubbableNumberInput`, `CornersInspectorSection`, `ComponentHierarchyTree`, `StudioInspector`, `SelectionFloatBar`; Cloudflare Worker `/api/v1/*` handlers with mocked `StorageAdapter` & `AIProviderAdapter` verifying auth rejection (`401`), ownership rejection (`403`), quota/beta admission rejection (`403`/`409`/`413`), kill switches (`503`), and Zod validation (`400`) | Every PR |
| **3. Database & RLS Isolation Tests** | Two distinct test users (`User A`, `User B`) + `anon`: verify `User B` gets 0 rows / `403` attempting to read/update/delete `User A`'s `portfolios`, `portfolio_versions`, `assets`, `user_storage_usage`, `oauth_connections`; verify concurrent `reserve_asset_upload` calls cannot exceed 50 MB quota; verify `public.rls_auto_enable()` is not executable by `anon`/`authenticated` | Every migration PR |
| **4. Asset Upload & Retrieval Tests** | Full 9-step presigned upload lifecycle (mocked R2 / MinIO S3-compatible local emulator or test bucket): reserve → PUT → `HeadObject` finalize → verify `used_bytes` transition; test oversized payload tampering (rejected + deleted); test abandoned `pending` cleanup releasing `reserved_bytes`; test `409 ASSET_IN_USE` safe delete protection | Phase 2+ CI |
| **5. End-to-End Critical User Journeys (Playwright)** | Signup/Login → Create portfolio (Blank, Template, Surprise Me) → Edit text, drag/resize/rotate, customize corners (scrub + preview handles + linked/indiv), add/reorder/duplicate/delete sections → Autosave & page reload persistence → Undo/Redo single-step transactions → Edit vs Preview interaction gating → Mobile viewport overrides → Publish & verify live public URL → Export HTML/ZIP & open offline | Every PR to `main` |
| **6. 4-Way Render Consistency Tests** | Render canonical fixture portfolios (covering Top-Down + Sticky Sidebar shells, rounded + beveled corners, padded Zen frames, motion presets, video embeds, desktop + mobile breakpoints) across **(1) Editor Canvas, (2) Preview Mode, (3) Published SSR URL, and (4) Standalone Exported HTML/ZIP**, asserting DOM structure, computed styles, and Playwright screenshot similarity within strict pixel threshold | Phase 3, 5, 7, 8 CI |
| **7. Security Tests** | Automated XSS payload suite (`" onerror="alert(1)`, `javascript:alert(1)`, `</style><script>alert(1)</script>`, malicious SVG with `<script>`, malicious Lottie JSON with `"x"` expression, SSRF `http://169.254.169.254/`, forged `postMessage` from foreign origin, AI prompt injection payload attempting to delete locked sections or emit raw HTML) — assert **zero script execution** and **zero unauthorized mutations** | Every PR |
| **8. Accessibility & Reduced-Motion Tests** | Axe-core scan on Auth, Dashboard, Studio, and all 15 rendered templates; keyboard navigation (`Tab`, `Enter`, `Escape`, arrow nudging); `emulateMedia({ reducedMotion: "reduce" })` verifying looping animations & autoplaying videos pause cleanly | Phase 1, 5, 9 CI |
| **9. Performance Tests** | Large-portfolio stress fixture (15 sections, 250 elements): assert drag/corner-scrub frame times stay `< 16.6 ms` p95, undo/redo executes `< 20 ms`, initial Studio load does not fetch 42 MB of uncompressed mascot PNGs | Phase 1, 3, 9 |
| **10. AI Action Validation Tests** | Golden prompt/response fixtures verifying `AIProviderAdapter` schema rejection on malformed LLM JSON, locked-node protection, preview/confirmation trigger on destructive plans, single-step undo of multi-command AI plans, and rate-limit enforcement | Phase 6+ CI |

---

## 3. Milestone Acceptance Gates

No roadmap phase is considered complete until ALL of the following pass:
1. `npm run typecheck` (`tsc -b --noEmit`) exits `0` with zero new `eslint-disable` / `any` escapes in touched modules.
2. `npm run build` exits `0` within bundle size budgets.
3. All unit, integration, security, and phase-specific Playwright E2E + RLS tests pass in CI.
4. Zero regressions in existing verified Studio workflows (section selection/management, corner customization + scrubbable inputs + preview handles, Edit vs Preview gating, all 15 templates).
5. Updated documentation in `docs/architecture/` if any contract changed.
