# PortForYow — Phase 5: Visual Motion Graphics & Animation Engine
## Approved Architecture & Implementation Plan (With Owner Amendments)

- **Branch:** `feat/motion-engine`
- **Worktree:** `motion_engine`
- **Baseline Commit:** `cbfe2f8` (`feat/component-customization` preserved untouched as Phase 4 reference)
- **Status:** Conditionally Approved — Authorized for **Checkpoints 5.0 & 5.1** only (Checkpoints 5.2–5.6 await separate approval after 5.1 verification)
- **Infrastructure Policy:** `$0/month` Free-Tier-First — zero new npm dependencies, zero DB migrations, zero live Supabase/R2 writes, zero paid AI APIs, zero production deployment.

---

## Mandatory Owner Amendments Incorporated

1. **Isolated Worktree & Branch**: Work exclusively in `motion_engine` (`feat/motion-engine` from `cbfe2f8`); never modify `feat/component-customization` or merge to `main`.
2. **Deterministic Channel-Level Motion Composition**: Never rely solely on WAAPI property replacement to resolve independent transform channels (`x`, `y`, `scaleX`, `scaleY`, `rotate`). Use a deterministic channel compositor that merges concurrent tracks per channel and applies animated deltas via CSS Individual Transform Properties (`translate`, `rotate`, `scale`) so base component `transform` (`x`, `y`, `rot`, `scale`, `flipX`, `flipY`) and `transformOrigin` are never overwritten. Explicitly test X+Y, ScaleX+ScaleY, base rotation, horizontal/vertical flipping, transform origins, nested components, parent/child animations, and conflicting concurrent tracks.
3. **Dependency & Sequencing Graph Validation**: Reject/break circular `afterMotion` cycles, self-references (`afterMotionId === id`), waiting on infinite/looping animations (`iterations === "infinite"` or `trigger.type === "loop"`), and missing/deleted targets. Define predictable completion, cancellation, disabled-motion, replay, and reduced-motion rules.
4. **Strict Property-Specific Schema & Security Safeguards**: Enforce bounded motion counts (`<= 64`), tracks per binding (`<= 12`), keyframes per track (`<= 24`), finite numeric ranges per property, allowlisted easing presets or validated `cubic-bezier(...)`, allowlisted effect IDs, safe asset references, existing document/version snapshot limits, and safe JS/HTML/CSS export serialization preventing `</script>` or injection escapes. Legacy `ElementOverride.anim` hydration must be idempotent and never duplicate or discard existing data.
5. **Honest Motion Asset Capabilities**: Expose only controls natively supported by each format; distinguish whole-component motion keyframes from internal media playback/seeking; provide static WebP poster fallbacks; never claim frame-accurate playback control for Animated WebP or GIF without a dedicated decoder; verify transparent WebM playback and fallback; preserve existing R2 quotas and `<= 1 MB` platform asset limits.
6. **Checkpoint 5.4 Creative Quality Gate**: Prioritize **Glass Shatter Reveal** and **Paper Burn Reveal** first as visually convincing prototypes and hold a creative quality review (realism, smoothness, layering, responsiveness, customization, non-destructive interaction) before implementing remaining signature effects.
7. **Early Runtime Export Verification (Checkpoint 5.1)**: Demonstrate the shared framework-independent motion runtime working on an animated component across **Studio Preview**, **Standalone HTML export**, and **Offline ZIP export** during Checkpoint 5.1 rather than deferring all export checks to Checkpoint 5.6.
8. **Accessibility**: Provide pause/disable controls for continuous non-essential motion, honor `prefers-reduced-motion: reduce` across component animations, procedural effects, and animated assets, and ensure overlays/entrances never obstruct essential content or keyboard navigation.

---

## Architecture Summary

- **Technology Stack (`0` New Dependencies)**: Native Web Animations API (WAAPI) + CSS Individual Transform Properties (`translate`, `rotate`, `scale`) + bounded lazy-loaded Canvas 2D procedural overlays + existing R2 Animated WebP / Transparent WebM / MP4 / GIF pipeline.
- **Module Boundaries**:
  - `src/domain/motion/` — Pure types, strict Zod schemas, dependency-graph validator, legacy `ov.anim` idempotent bridge, deterministic channel-level compositor (zero DOM / zero React).
  - `src/engines/motion/registry/` — Extensible preset catalog, 6 multi-tag design collections, procedural `EffectParamSchema` registry.
  - `src/engines/motion/runtime/` — Framework-independent WAAPI + `IntersectionObserver` + reduced-motion + continuous-pause runtime shared identically between React Studio Preview and Standalone HTML/ZIP exports.
  - `src/engines/motion/export/` — Selective tree-shaken vanilla JS emitter (`0 B` overhead when portfolio has no motions; strict JSON/script escape hardening).
  - `src/features/editor/motion/` — Lazy-loaded React UI panels (Checkpoints 5.2–5.5).

---

## 6-Checkpoint Roadmap

- **Checkpoint 5.0**: Worktree `motion_engine` (`feat/motion-engine` from `cbfe2f8`) & approved plan doc.
- **Checkpoint 5.1 (Authorized)**: Motion Foundation, strict schema & graph validator, channel compositor, legacy `data-pf-anim` remediation, shared WAAPI runtime in Studio Preview + early Standalone HTML & Offline ZIP export proof-of-concept + full tests.
- **Checkpoint 5.2 *(Awaits Approval)***: Lazy-loaded Drag-and-Drop Motion Library (Target × Collection filters, search, hover micro-previews, canvas drop validation).
- **Checkpoint 5.3 *(Awaits Approval)***: Contextual Right-Panel Motion Inspector & Compact Multi-Track Keyframe Timeline with scrubbing & atomic Undo/Redo.
- **Checkpoint 5.4 *(Awaits Approval)***: Procedural Section Effects Engine — **Glass Shatter Reveal** & **Paper Burn Reveal** prototypes first (Creative Quality Gate), then remaining signature effects (*Ink Spread*, *Editorial Curtain Wipe*, *Ambient Particles*).
- **Checkpoint 5.5 *(Awaits Approval)***: `free.motion` Motion Graphic Asset Integration (Animated WebP, Transparent WebM, MP4, GIF; format-accurate controls; poster fallbacks; Asset Library & R2 quota parity).
- **Checkpoint 5.6 *(Awaits Approval)***: Full Export Runtime Parity (including procedural VFX & motion assets), Audit Mode motion budgets, performance & security closure.
