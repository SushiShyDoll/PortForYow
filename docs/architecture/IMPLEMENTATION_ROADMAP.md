# PortForYow — Phased Implementation Roadmap V2.1 (Zero-Budget MVP)

**Status:** Proposed Roadmap — V2.1 Zero-Budget Revision (Pending Project Owner Review & Approval — DO NOT auto-execute)
**Core Constraint:** **\$0/month recurring infrastructure spend** from Solo Development through a controlled 100-user beta, without sacrificing security or the long-term Modular Monolith vision.

---

## Dependency Overview (V2.1 Zero-Budget Order)

```mermaid
flowchart LR
    P0["Phase 0: Audit & V2.1 Approval"] --> P1["Phase 1: Security, Migrations, Tests & Worker Scaffold"]
    P1 --> P2["Phase 2: Cloudflare R2 Asset Engine & Beta Guardrails"]
    P1 --> P3["Phase 3: Portfolio v2, Patch State, Component & Template Engine"]
    P2 --> P4["Phase 4: Export v2 (HTML/ZIP), Asset Library & Hybrid Video"]
    P3 --> P4
    P3 --> P5["Phase 5: Hybrid Motion Engine ($0 Stack)"]
    P2 --> P6["Phase 6: Zero-Budget Managed Publishing (*.workers.dev) & Controlled Beta"]
    P4 --> P6
    P5 --> P6
    P6 --> P7["Phase 7 (Post-Beta / Budget-Approved): Meyu LLM, BYOA OAuth & Branded Scale"]
```

*(Why V2.1 Reorders Export Ahead of Managed Publishing & Defers Paid AI/BYOA: Standalone HTML & Offline ZIP Export delivers immediate portfolio-hosting value to beta users at **\$0 server cost** and shares the exact renderer needed for Phase 6 managed publishing. Paid LLM APIs, BYOA OAuth apps, custom domains, and paid tiers move cleanly into Phase 7 once beta traction or budget justifies them.)*

---

## Phase 0: Repository Audit & V2.1 Architecture Approval *(Current Milestone)*
- **Objectives**: Complete forensic audit + V2.1 Zero-Budget MVP revision across `docs/architecture/`.
- **Dependencies**: None.
- **Cost**: `\$0`.
- **Owner Approval Required**: Sign-off on [DECISION_LOG.md](./DECISION_LOG.md) open questions before Phase 1 coding begins.

---

## Phase 1: Regression Baseline, Security Remediations, Git Migrations, Tech Debt & Local Cloudflare Worker Scaffold
- **Objectives**: (0) Establish Playwright visual & Vitest/Playwright functional regression baselines BEFORE modifying existing app functionality; (1) patch all verified high-severity security vulnerabilities; (2) commit Supabase baseline migrations & prepare `rls_auto_enable()` revoke + manual backup scripts (WITHOUT applying to live DB); (3) fix verified Studio bugs and optimize ~42 MB Meyu PNGs without altering artwork/transparency/proportions; (4) scaffold & locally verify Cloudflare Worker SPA routing & minimal API (WITHOUT migrating production hosting).
- **Dependencies**: Phase 0 & V2.1 approval + Permanent Regression Prevention Policy (`.agents/rules/regression-prevention-and-design-preservation.md`).
- **Cost**: `\$0`.
- **Implementation Scope (5 Incremental Checkpoints)**:
  1. **Checkpoint 1 — Baseline Testing (Workstream A)**: Install Vitest + Testing Library + Playwright; confirm clean baseline build; create reusable fixtures, critical functional tests, and deterministic visual regression baselines across Marketing, Auth, Dashboard, Studio, all 15 templates, Desktop/Mobile, Preview, Meyu, and customized components.
  2. **Checkpoint 2 — Security Remediation (Workstream B)**: Add `src/domain/security/sanitizers.ts`; escape all 25 `<img src>`, 29 `id`, and link sinks in `sectionRenderer.ts`; harden export CSS serialization; block raw user SVG uploads; lock `postMessage` origin in `InspectModal.tsx` & `StudioPage.tsx`; add CSP & security headers (`public/_headers` + `vercel.json` for temporary non-commercial dev).
  3. **Checkpoint 3 — Database Hygiene & Backups (Workstream C)**: Commit baseline `supabase/migrations/` in Git + prepare (do NOT apply live) `rls_auto_enable()` revoke migration + manual `pg_dump` / `pg_restore` backup scripts and documentation.
  4. **Checkpoint 4 — Critical Bugs & Performance (Workstream D)**: Fix `"blank-section"` → `"blank-full"` (`StudioLeftDrawer.tsx:110`); remove duplicate `Ctrl+S` handler; await `saveToCloud()` before showing Publish modal & clarify hosted-link status; optimize 9 Meyu PNGs without changing artwork/transparency/proportions; remove verified dead code (`FoundationRouteShell`); update `README.md`.
  5. **Checkpoint 5 — Local Cloudflare Worker Foundation (Workstream E)**: Create `wrangler.jsonc` (`not_found_handling: "single-page-application"`), minimal `worker/index.ts` (`/api/v1/health`, `/api/v1/config/runtime`, WebCrypto JWT scaffold, `.dev.vars.example`), verify locally via `wrangler dev`, and document future production migration procedure.
- **Estimated Complexity**: Medium.
- **Rollback**: Each PR is independently revertible; existing Vercel Hobby non-commercial preview remains untouched until Phase 2 cutover approval.
- **Owner Approval Required**: Applying `rls_auto_enable()` revoke migration on Supabase; installing `vitest`/`playwright`/`zod`.

---

## Phase 2: Cloudflare R2 Asset Engine & Zero-Budget Beta Guardrails
- **Objectives**: Replace Base64 uploads with direct-to-R2 presigned uploads (`aws4fetch` + native `R2Bucket` binding), atomic Postgres quota & rate-limit enforcement, beta admission caps, feature flags, and emergency kill switches.
- **Dependencies**: Phase 1 + owner sets `R2_*` and `SUPABASE_SECRET_KEY` (`sb_secret_*`) via `wrangler secret put` + R2 CORS config.
- **Cost**: `\$0` (within Cloudflare Workers Free + R2 10 GB Free + Supabase Free).
- **Implementation Scope (4 PRs)**:
  1. **DB Migration**: Create `assets`, `asset_references`, `user_storage_usage`, `platform_controls`, `beta_invites`, `rate_limit_counters`, RLS policies, and atomic SQL RPCs (`reserve_asset_upload`, `finalize_asset_upload`, `check_rate_limit`).
  2. **`StorageAdapter` + `CloudflareR2WorkerAdapter`**: Native `R2Bucket` binding for `head`/`getRange`/`copy`/`delete` (immutable `temporary/ → finalKey` promotion preventing presigned PUT reuse) + WebCrypto SigV4 (`aws4fetch`) for 120s presigned PUT & 15m presigned GET URLs (with actual CPU benchmarking).
  3. **Asset & Beta Control Endpoints + Daily Cleanup Cron**: `/api/v1/assets/*`, `/api/v1/config/runtime`, `/api/v1/beta/redeem-invite`, emergency kill switches (`UPLOADS_KILL_SWITCH`, `AI_KILL_SWITCH`, `PUBLISH_KILL_SWITCH`), and free Cloudflare Cron trigger purging expired `pending` reservations and 7-day soft-deleted objects.
  4. **Studio Upload Integration + Base64 Migration Script**: Wire Studio uploads to 9-step R2 lifecycle + in-memory `AssetUrlCache` + optional client-side WebP compression; prepare dry-run Base64 migration script.
- **Estimated Complexity**: High.
- **Acceptance Criteria**: Uploads land in `users/{userId}/...`, verified via `head` + magic bytes, only `{ assetId }` stored in JSON, `50 MB` user / `7 GB` warn / `9 GB` cap / `10/hr` rate limit / `UPLOADS_KILL_SWITCH` all verified by automated tests.
- **Owner Approval Required**: Configuring R2 CORS + Worker secrets + applying Phase 2 DB migration + owner approval to deploy Worker staging preview.

---

## Phase 3: Canonical `PortfolioDocumentV2`, Patch State, Autosave, Component & Template Engine
- **Objectives**: Upgrade to Zod-validated `PortfolioDocumentV2` (`v1 → v2` migration), split Zustand stores with Immer patch Undo/Redo, add debounced autosave + IndexedDB draft recovery + `beforeunload`, unify `ComponentRegistry` + `TemplateRegistry`, split `studio.css`, and migrate all 15 templates off `dangerouslySetInnerHTML` in 3 incremental tranches.
- **Dependencies**: Phase 1 (can run alongside late Phase 2).
- **Cost**: `\$0`.
- **Implementation Scope (6–8 Incremental PRs)**:
  1. `PortfolioDocumentV2` schema + `migrateV1ToV2` + golden fixture tests.
  2. Split Zustand slices + Immer `CommandBus` (fixing `commandBus.ts` locked checks & multi-command single-step Undo for local Meyu!) + debounced autosave with `doc_revision` lock + IndexedDB stash.
  3. Split `studio.css` → `studio-chrome.css` + `portfolio-runtime.css`.
  4. Unified `ComponentRegistry` (capability flags) + `TemplateRegistry` (single source across Marketing, Dashboard, Launcher, Studio, Surprise Me, Local Meyu).
  5. React `<PortfolioRenderer />` migration in 3 tranches (5 templates/PR) guarded by Playwright visual regression snapshots.
- **Estimated Complexity**: Very High.
- **Owner Approval Required**: Adding `immer`; schema migration adding `schema_version`, `doc_revision`, and `portfolio_versions`.

---

## Phase 4: Export Engine v2 (Priority 1 MVP), Version History, Asset Library & Hybrid Video
- **Objectives**: Ship rock-solid offline **Standalone HTML & ZIP Export** (fixing all 4 verified export defects!), Version History UI, Studio Asset Library (user uploads + 100+ SWI platform assets in `platform/*`), and Hybrid Video component (YouTube/Vimeo embeds + `<= 20 MB` R2 MP4/WebM + client WebP poster extraction).
- **Dependencies**: Phases 2 & 3.
- **Cost**: `\$0`.
- **Implementation Scope (4–5 PRs)**:
  1. Export Engine v2 (Shared Renderer + `portfolio-runtime.css` + filtered 1–3 Google Fonts + lazy `fflate` ZIP bundling `./assets/` + `ASSETS_LICENSE.txt` + missing-asset fallback).
  2. Version History panel (`portfolio_versions` checkpoints & non-destructive restore) + local Meyu deterministic Audit Mode (contrast, alt text, broken links, motion budgets).
  3. Seed 100+ licensed SWI platform assets into `platform/*` (replacing external Unsplash hotlinks) + Studio Asset Library drawer with quota bar & `409 ASSET_IN_USE` safe delete warning.
  4. `VideoComponent` (privacy-enhanced YouTube/Vimeo facade + R2 direct video + poster generator + Edit/Preview gating + Corners support).
- **Estimated Complexity**: Medium-High.
- **Acceptance Criteria**: Offline ZIP export renders with 100% parity (network blocked in Playwright!) across overrides, corners, inline text, images, and direct videos.

---

## Phase 5: Hybrid Motion Graphics Engine (`\$0` Stack)
- **Objectives**: Fix currently broken `data-pf-anim` vs `data-el-anim` wiring and ship the unified serializable `MotionConfig` engine using zero-cost web-native technologies (GPU CSS + WAAPI `IntersectionObserver` + Animated WebP/WebM ambient loops + lazy-loaded expression-stripped Lottie JSON) with strict `prefers-reduced-motion` compliance.
- **Dependencies**: Phases 2 & 3.
- **Cost**: `\$0`.
- **Implementation Scope (3 PRs)**:
  1. Pure `MotionEngine` CSS/WAAPI serializer preserving user `translate`/`rotate`/`scale` transforms across Editor, Preview, Published, and Export.
  2. Studio Motion Inspector & Animate Drawer with live replay & timing controls.
  3. Expression-stripped Lottie JSON validator + lazy player + ambient section backgrounds + reduced-motion & off-screen pause controller.
- **Estimated Complexity**: Medium.

---

## Phase 6: Zero-Budget Managed Publishing & Controlled Private Beta (`20 → 50 → 100` Users)
- **Objectives**: Cut over production hosting to Cloudflare Workers Free (with owner sign-off), launch origin-isolated managed beta publishing via a second free `*.workers.dev` Worker (`\$0` domain cost!), and run a controlled invite-only beta scaling `20 → 50 → 100` users while verifying backups, quotas, and performance.
- **Dependencies**: Phases 2, 3, 4, 5.
- **Cost**: **`\$0/month`**.
- **Implementation Scope (4 PRs)**:
  1. DB migration for `published_snapshots` + active slug uniqueness index + `audit_logs`.
  2. Second isolated Cloudflare Worker (`portforyow-sites.*.workers.dev`) serving cached immutable published snapshots (short `60s` PoP TTL for reliable revocation/rollback; accounting for account-wide `100K/day` Worker limits including Cache API hits) + authorized published R2 assets with strict CSP.
  3. Studio Publish modal (slug check, live URL copy, unpublish, 1-click rollback, prominent "Export Static ZIP" alternative) + full Account Deletion (`DELETE /api/v1/account`).
  4. Controlled Beta Rollout: Execute backup & `pg_restore` drill → admit `20` users (invite codes) → verify telemetry, R2 storage, DB size, and Worker CPU → expand to `50` → `100` users.
- **Owner Approval Required**: Cutting over production hosting from Vercel Hobby to Cloudflare Workers Free; updating Supabase Auth & Google OAuth redirect URLs to the new `*.workers.dev` origin; opening invite codes.

---

## Phase 7 (Post-Beta / Budget-Approved): Meyu LLM, Branded Domains, BYOA OAuth & Scale Upgrades
- **Objectives**: Activate paid/monetized enhancements ONLY when user demand, grant/student budget, or Pro subscriber revenue justifies each step.
- **Dependencies**: Phase 6 validated beta + explicit owner budget approval per module.
- **Modular Opt-In Tracks (Each Independent & Feature-Flagged)**:
  1. **Branded Custom Domains (`~\$20–\$30/yr`)**: Attach `portforyow.com` (app) + `portforyow.site` (isolated public portfolios) via Cloudflare Registrar.
  2. **Meyu LLM Gateway (`ENABLE_MEYU_LLM = true`)**: Enable server-side `AIProviderAdapter` (Gemini Flash-Lite/Flash primary) with hard monthly spend cap, `5/day` free quota, diff preview/confirmation, and `AI_KILL_SWITCH`.
  3. **BYOA Publishing (`ENABLE_BYOA_PUBLISH = true`)**: Minimal-scope GitHub App + optional Cloudflare/Vercel OAuth auto-deploy wizard for zero-lock-in user hosting.
  4. **Paid Infrastructure Upgrades (Trigger-Driven Only)**: Cloudflare Workers Paid (`\$5/mo` when `> 70K req/day` or `> 7 ms` CPU), Supabase Pro (`\$25/mo` when `> 350 MB` DB, `> 3.5 GB` egress, or paying subscribers onboard), 3-bucket R2 public CDN split, and optional Pro custom domains / managed video transcoding.
