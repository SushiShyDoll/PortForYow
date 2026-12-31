# PortForYow — Phase 3 Implementation Plan

**Status:** Approved with Refinements — Executing Incrementally on `feat/component-customization`
**Roadmap Reference:** [IMPLEMENTATION_ROADMAP.md](./IMPLEMENTATION_ROADMAP.md) (Phase 3: Canonical `PortfolioDocumentV2`, Patch State, Autosave, Component & Template Engine)
**Architecture References:** [PORTFOLIO_ENGINE.md](./PORTFOLIO_ENGINE.md), [EDITOR_STATE.md](./EDITOR_STATE.md), [COMPONENT_AND_TEMPLATE_ENGINE.md](./COMPONENT_AND_TEMPLATE_ENGINE.md), [TESTING_STRATEGY.md](./TESTING_STRATEGY.md)
**Policy:** Mandatory adherence to [regression-prevention-and-design-preservation.md](../../.agents/rules/regression-prevention-and-design-preservation.md) and [AGENTS.md](../../AGENTS.md).
**Recurring Infrastructure Cost:** `$0/month`.

---

## 1. Phase 3 Objectives

Upgrade PortForYow's editor core from its legacy v1 `EditorDocumentSnapshot` + `dangerouslySetInnerHTML` HTML string renderer + monolithic Zustand full-clone undo store into the approved V2.1 modular monolith engine — **without changing intentional UI design, dropping any feature, or breaking any saved portfolio**:

1. **Canonical Versioned Document (`PortfolioDocumentV2`)**: Zod-validated `schemaVersion: 2` normalized node tree (`pages → sections → components → nested elements`) with deterministic, idempotent `migrateV1ToV2` preserving all existing portfolios and `pf-asset://<uuid>` / legacy Base64 references.
2. **Partitioned State + Patch-Based Undo/Redo**: Split monolithic `editorStore.ts` into persistent (`documentStore`) vs. transient (`selectionStore`, `viewportStore`, `historyStore`, `syncStore`) slices using Zustand 5 + Immer `produceWithPatches`, routed through a single `CommandBus` enforcing lock checks and single-step atomic transactions (manual edits, sliders/scrubs, shortcuts, and local Meyu commands).
3. **Debounced Autosave, Concurrency Protection & Draft Recovery**: Add `1,500 ms` debounced autosave with optimistic `doc_revision` conflict protection, IndexedDB draft stash (replacing ~5 MB `sessionStorage`), and `beforeunload` dirty-state protection.
4. **CSS Separation (`studio.css` Split)**: Extract editor-only chrome styles (`studio-chrome.css`) from portable portfolio runtime styles (`portfolio-runtime.css`) to unblock Phase 4 Export Engine v2 and Phase 6 Managed Publishing.
5. **Unified `ComponentRegistry` & `TemplateRegistry`**: Single source of truth for component capabilities (replacing DOM class-name heuristics) and all 15 portfolio templates across Marketing, Dashboard, Studio Launcher, Left Drawer, Surprise Me, and local Meyu.
6. **Incremental React `<PortfolioRenderer />` Migration**: Migrate all 15 templates off `dangerouslySetInnerHTML` in 3 incremental tranches (5 templates per PR), strictly guarded by all 26 existing Playwright visual regression baselines and functional E2E tests.

---

## 2. Owner Approval Status & Binding Refinements

- **Approved:** Installing `immer`, drafting & locally testing the backward-compatible Phase 3 database migration, and executing Phase 3 checkpoints incrementally.
- **Still Requires Separate Owner Approval:** Applying the Phase 3 migration to live hosted Supabase (requires a fresh post-Phase-2 verified backup first), production hosting changes, or any paid service activation.
- **Binding Refinements Across All Checkpoints:**
  1. **Lossless V1 Backward Compatibility**: Never bulk-rewrite existing portfolios or discard legacy document properties. All V1 portfolios remain readable and round-trip safely.
  2. **Atomic Undo/Redo Transactions**: Undo and redo MUST update document state, selection state, and history cursor atomically in a single step.
  3. **Atomic Save + Asset Reference Synchronization (Checkpoint 3.3)**: Portfolio cloud save MUST atomically validate portfolio ownership, enforce optimistic `doc_revision` concurrency, and synchronize `public.asset_references` (rejecting references to assets not owned by the user or public platform scope).
  4. **Bounded Version Retention (Supabase Free Budget)**: NEVER create permanent `portfolio_versions` snapshots on every autosave. Create snapshots only on explicit manual checkpoints, pre-migration backups, or pre-publish freezes, capped at **10 retained versions per portfolio** (auto-pruning oldest non-pinned checkpoints) to stay well within Supabase Free's `500 MB` DB allowance.
  5. **Vanilla Standalone HTML/CSS/JS Export Preservation**: Standalone vanilla HTML/CSS/JS exports (including responsive desktop/mobile layouts and interactive widgets) MUST stay functional throughout every React `<PortfolioRenderer />` migration tranche.

---

## 3. Incremental Execution Plan (7 Independently Revertible Checkpoints)

Each checkpoint ends with full regression verification (`npm run typecheck`, `npm run build`, bundle secret scan, `npm test`, `npm run test:e2e`) and **zero unauthorized visual baseline edits**.

### Checkpoint 3.1 — Canonical `PortfolioDocumentV2` Schema & `migrateV1ToV2`
- **Scope**:
  - Define Zod schemas & TypeScript contracts under `src/domain/document/schemaV2.ts` (`PortfolioDocumentV2`, `PortfolioPageNode`, `ElementNode`, `ResponsiveStyleSet`, `DocumentAssetRef`, reusing existing `CornersConfig` verbatim).
  - Implement pure, deterministic, idempotent `migrateV1ToV2(v1)` + `validatePortfolioDocument(raw)` under `src/domain/document/migrations.ts`, mapping existing sections, overrides, inline text, free elements, groups, `pf-asset://` refs, and legacy Base64 images losslessly.
  - Prepare (do NOT apply live) `supabase/migrations/<timestamp>_phase3_document_v2_versions.sql`.
- **Verification**: Golden fixture Vitest suite covering all 15 templates, Blank canvas, Surprise Me, customized corners/overrides, `pf-asset://`, and legacy Base64 payloads; zero runtime changes to existing Studio UI yet.

### Checkpoint 3.2 — Split Zustand Slices, Immer `CommandBus` & Unified Undo/Redo
- **Scope**:
  - Introduce `src/stores/documentStore.ts`, `historyStore.ts`, `selectionStore.ts`, `viewportStore.ts`, and `syncStore.ts` with a thin compatibility facade so existing Studio components keep compiling cleanly during incremental migration.
  - Route manual edits, section operations (`sectionManager.ts`), keyboard shortcuts, range sliders (`onPointerUp` / `commitTransaction`), and local Meyu (`commandBus.ts`) through the unified `CommandBus` with centralized lock validation and selection preservation on Undo/Redo.
  - Fix existing range-slider history spam (single undo step per drag/scrub) and Meyu multi-command single-step Undo.
- **Verification**: Unit tests for lock enforcement, single-step transactions, `Escape` cancellation, Undo/Redo selection restoration, and zero `JSON.stringify` deep-clone calls during interactive drags.

### Checkpoint 3.3 — Atomic Save + Asset Ref Sync, Debounced Autosave & IndexedDB Drafts
- **Scope**:
  - Add `AutosaveController` (`1,500 ms` debounce, `10,000 ms` max-wait, paused during open drag transactions). Does **not** create `portfolio_versions` snapshots on autosave (bounded retention of max 10 manual/pre-migration/pre-publish snapshots per portfolio).
  - Implement atomic portfolio save + `asset_references` synchronization (`p3_save_portfolio_with_assets` RPC / service layer) enforcing portfolio ownership, verifying referenced asset ownership (`user` owned by actor or `platform` scope), and checking optimistic `doc_revision` with a non-destructive conflict prompt ("Keep Local" / "Reload Remote" / "Save as Copy").
  - Replace `sessionStorage` unauthenticated draft stash with IndexedDB (`src/services/storage/draftDb.ts`) and add `beforeunload` dirty-state guard.
- **Verification**: Unit tests for debounce timing, atomic save + ownership/revision conflict rejection, bounded version retention, IndexedDB round-trip, and Playwright save/reload regression checks.

### Checkpoint 3.4 — Split `studio.css` into `studio-chrome.css` & `portfolio-runtime.css`
- **Scope**:
  - Mechanically separate Studio editor chrome rules (topbar, drawers, inspector, floating toolbar, handles, Meyu widget) from portable portfolio rendering rules (`portfolio-runtime.css`), keeping exact CSS specificity and custom property inheritance identical.
- **Verification**: All 26 Playwright visual regression snapshots MUST pass with zero diff adjustments (`0` baseline updates).

### Checkpoint 3.5 — Unified `ComponentRegistry` & `TemplateRegistry`
- **Scope**:
  - Create `src/domain/registry/componentRegistry.ts` with explicit `ComponentCapabilities` (`editableText`, `typography`, `fillAndBorder`, `corners`, `shadowAndEffects`, `motion`, `mediaSource`, `resizable`, `rotatable`, `subParts`) replacing DOM class-name heuristics in `cornerEngine.ts`, `SelectionFloatBar.tsx`, and `StudioInspector.tsx`.
  - Unify `src/domain/registry/templateRegistry.ts` as the single source of truth across Marketing showcase, Dashboard Create Modal, Studio Launcher, Left Drawer, Surprise Me composer, and local Meyu template commands.
  - Generate Left Drawer section catalog directly from `ComponentRegistry.listByCategory("section")` to prevent ID drift at compile time.
- **Verification**: Unit tests verifying 100% template ID & section type parity across all surfaces + full Playwright functional & visual suites.

### Checkpoint 3.6 — Shared React `<PortfolioRenderer />` Migration (3 Incremental Tranches)
- **Scope**:
  - Implement shared `<PortfolioRenderer target="editor" | "preview" | "published" | "export" />` emitting canonical `data-node-id={node.id}` directly in React JSX (no `dangerouslySetInnerHTML`, no post-hoc `tagCanvasElements` DOM scanning, memoized per section/node).
  - Migrate the 15 templates in 3 independently revertible PRs (5 templates per tranche):
    - **Tranche A (5 templates)**: Noir Monochrome, Wabi-Sabi Zen, Terminal CLI, Minimal/Swiss Archive Index, Editorial Broadsheet.
    - **Tranche B (5 templates)**: Bento Grid Hub, Sticky Sidebar Dev, 50/50 Dual Identity, Kinetic Gallery, Masonry Visual Wall.
    - **Tranche C (5 templates)**: Liquid Glass Aurora, Retro Desktop OS, Neo-Brutalist Zine, Polaroid Desk, Cyber-HUD + Blank Canvas & Surprise Me blocks.
  - Keep existing `sectionRenderer.ts` active as fallback for unmigrated templates until Tranche C passes 100% visual parity.
- **Verification**: After EVERY tranche, run all 26 Playwright visual regression tests (every migrated template must match existing baseline screenshots without silent updates), plus Edit/Preview button gating, inline text editing, corners, scrubbing, dragging, resizing, rotation, grouping, locking, desktop/mobile overrides, and standalone HTML export checks.

### Checkpoint 3.7 — Cleanup, Performance Benchmark & Phase 3 Closure
- **Scope**:
  - Remove superseded legacy `dangerouslySetInnerHTML` template code once all 15 templates pass visual & functional parity.
  - Code-split heavy non-initial Studio modules (`standaloneExporter` dynamic import) to reduce `StudioPage` bundle size below the 500 kB Vite warning threshold where practical.
  - Verify editor frame responsiveness (`< 16.6 ms` drag/scrub frames, `< 50 ms` inspector updates) on a 15-section fixture portfolio.
- **Verification**: Full `typecheck`, `build`, bundle secret scan, Vitest suite, Playwright functional & visual suites, and Phase 3 completion report.

---

## 4. Non-Negotiable Preservation Checklist

Before any Phase 3 checkpoint is marked complete, verify preservation of:

- All 15 portfolio templates, Blank canvas, and Surprise Me flows
- Typography, font inheritance, palettes, spacing, icons, and Meyu mascot appearance
- Selection, nested selection, sub-part selection, multi-selection, marquee selection
- Dragging, resizing, rotation, alignment/snapping, grouping, locking, section Move Up/Down/Duplicate/Delete/Rename
- Corner customization (Square/Rounded/Beveled, Linked/Independent, Presets, Scrubbable inputs, Interactive Preview Handles, Canvas Handles)
- Desktop & Mobile independent layout overrides, Top-Down & Sticky Sidebar shells
- Edit vs. Preview interaction gating (buttons inactive in Edit, clickable in Preview)
- Local deterministic Meyu commands
- Phase 2 Cloudflare R2 Asset Engine (`pf-asset://<uuid>` hydration, expired URL recovery, legacy Base64 compatibility) and standalone HTML export

---

## 5. Risk Register & Rollback Strategy

| Risk | Mitigation | Rollback |
| :--- | :--- | :--- |
| Visual drift during React renderer migration | Migrate 5 templates per PR behind strict 26-snapshot Playwright visual diff gate | Revert single tranche PR; fallback renderer stays intact until Tranche C |
| Breaking saved v1 user portfolios | Deterministic `migrateV1ToV2` + non-destructive pre-migration `portfolio_versions` snapshot | Dual-read support restores v1 snapshot immediately |
| Unintended state regressions from store split | Maintain typed compatibility selectors during Checkpoint 3.2–3.5 | Revert single checkpoint commit |
| Scope creep into Phase 4/5 features | Defer ZIP export v2, Asset Library UI, VideoComponent, and Motion Engine to Phases 4 & 5 | Strict checkpoint boundary enforcement |
