# PortForYow — Canonical QA Backlog (`Phase 5`)

**Active Branch / Worktree:** `feat/motion-engine` (`motion_engine`)  
**Phase 4 Reference:** `feat/component-customization` @ `cbfe2f8`  
**Owner:** QA Engineer & Lead Developer  

## Severity Classification
- **P0 (Critical):** Security vulnerabilities, data loss/corruption, permanently inaccessible portfolio content, or severe failures.
- **P1 (Blocking):** Broken core functionality, broken motion rendering, broken save/export, or defects blocking dependent work.
- **P2 (Non-blocking):** Usability issues, visual inconsistencies, or minor functional defects with workarounds.
- **P3 (Polish):** Minor spacing, metadata, icon, or aesthetic refinements.

---

## Backlog Entries

### QA-001 — Clip-Mask Viewport Reveals Permanently Blank in Studio Preview & Exports
- **Severity:** P0 (Critical)
- **Affected Functionality:** `section-silk-curtain`, `silk-mask-reveal`, `kinetic-split-reveal`, nested child animation release (`waitingForParentSec`), Studio Preview, Standalone HTML, Offline ZIP
- **Reproduction Steps:**
  1. Open `/studio?template=wabi-sabi-zen` with `prefers-reduced-motion: no-preference`.
  2. Apply **Silk Curtain** (`section-silk-curtain`) to `zen-hero` or `projects` (or apply `silk-mask-reveal` / `kinetic-split-reveal` to any component).
  3. Enter **Preview** (or export Standalone HTML / Offline ZIP) and scroll.
- **Expected Behavior:** The section/component reveals smoothly top-to-bottom / horizontally upon entering the viewport, settles at `opacity: 1` with `clip-path: ""`, and releases nested child animations.
- **Actual Behavior:** Target remains permanently blank (`opacity: 0; clip-path: inset(0% 0% 100% 0%)`).
- **Supporting Evidence:** Independently reproduced live in headless Chromium against `dist/` by QA Engineer (`2bee4296`) and confirmed via Blink spec analysis by Motion Director (`a2ac9f37`). `applyPreRevealPose()` applied `clip-path: inset(0% 0% 100% 0%)` *before* `IntersectionObserver.observe()`, causing Chromium to clip `intersectionRect` to `0x0` (`intersectionRatio === 0`), permanently failing `intersectionRatio >= effectiveThreshold` and deadlocking `waitingForParentSec`.
- **Recommended Resolution:** Strip `clipInset*` tracks during `applyPreRevealPose()` / `applyPrePose()` (hide with `opacity: 0` only while awaiting IO, engaging `clip-path` only once active playback starts), plus add a synchronous initial viewport sweep and passive scroll/resize reconciler.
- **Status:** Resolved (Checkpoint 5.3.1 Hardening — verified via `phase5-clip-and-section-reveals.spec.ts` & `phase5.checkpoint531-ux-runtime.test.ts`)
- **Target Resolution Checkpoint:** 5.3.1 Hardening

### QA-002 — Residual `clip-path: inset(0% 0% 0% 0%)` Persists After Mask Completion
- **Severity:** P1 (Blocking)
- **Affected Functionality:** `sharedMotionKernel.ts`, all `clip-mask` reveals (`fillMode: "both"`)
- **Reproduction Steps:** Complete any clip-mask reveal animation and inspect inline `style.clipPath`.
- **Expected Behavior:** Inline `clip-path` is cleared to `""` (or `saved.clipPath`) once fully unmasked (`0% 0% 0% 0%`).
- **Actual Behavior:** `inset(0% 0% 0% 0%)` stays pinned inline forever, creating a containing block/stacking context that breaks `position: sticky` and clips shadows/rotated descendants.
- **Supporting Evidence:** `src/engines/motion/runtime/sharedMotionKernel.ts:304-315`.
- **Recommended Resolution:** Clamp insets to `[0, 100]` and omit `out.clipPath` when all four insets are `<= 0.01`.
- **Status:** Resolved (Checkpoint 5.3.1 Hardening — verified via `phase5-clip-and-section-reveals.spec.ts` & `phase5.checkpoint531-ux-runtime.test.ts`)
- **Target Resolution Checkpoint:** 5.3.1 Hardening

### QA-003 — `filter: none` Clobbers Existing Stylesheet Filters & Leaves Neutral Stacking Contexts
- **Severity:** P2 (Non-blocking)
- **Affected Functionality:** `zoom-blur-reveal`, `watercolor-fade`, `section-depth-settle`, `section-editorial-reveal`, `section-horizon-glide`
- **Reproduction Steps:** Apply `zoom-blur-reveal` to Wabi-Sabi portrait (`filter: sepia(12%) contrast(0.98)`) and let Preview complete.
- **Expected Behavior:** When `blur <= 0.01`, `saved.filter` / stylesheet `filter` is restored intact.
- **Actual Behavior:** `sharedMotionKernel.ts:299` writes `filter: "none"`, erasing stylesheet sepia/drop-shadow filters.
- **Supporting Evidence:** `src/engines/motion/runtime/sharedMotionKernel.ts:298-300`.
- **Recommended Resolution:** Omit `out.filter` when `blur <= 0.01` so `applyComposedStyles` restores `saved.filter`.
- **Status:** Resolved (Checkpoint 5.3.1 Hardening — verified via `phase5-clip-and-section-reveals.spec.ts` & `phase5.checkpoint531-ux-runtime.test.ts`)
- **Target Resolution Checkpoint:** 5.3.1 Hardening

### QA-004 — Tall Sections Exceeding Viewport Height Can Miss Ratio Threshold
- **Severity:** P1 (Blocking)
- **Affected Functionality:** `motionRuntime.ts`, `motionExportEmitter.ts`, tall portfolio sections (e.g. Wabi-Sabi Zen `projects` 1227px+, mobile stacked grids)
- **Reproduction Steps:** Apply an `onEnterViewport` reveal to a section much taller than the viewport or fast-scroll past its top edge.
- **Expected Behavior:** Section reveals deterministically as soon as a meaningful visible strip enters the viewport.
- **Actual Behavior:** Ratio-only `effectiveThreshold` (`>= 0.05`) can be unreachable when `rootH / rectH < 0.05` or missed when `thresholdSet` lacks `0.01` and no initial sync/scroll sweep exists.
- **Supporting Evidence:** `motionRuntime.ts:668-672`, `motionExportEmitter.ts:309-310`.
- **Recommended Resolution:** Add `0.01` threshold, reachability-clamped ratio + visible-pixel floor (`minVisiblePx`), synchronous initial viewport check, and auto-unsubscribing passive scroll/resize reconciler.
- **Status:** Resolved (Checkpoint 5.3.1 Hardening — verified via `phase5-clip-and-section-reveals.spec.ts` & `phase5.checkpoint531-ux-runtime.test.ts`)
- **Target Resolution Checkpoint:** 5.3.1 Hardening

### QA-005 — Switching Off Infinite Loop or Setting Reverse Direction Can Strand Entrance Content Invisible
- **Severity:** P1 (Blocking)
- **Affected Functionality:** `MotionInspectorSection.tsx`, `sharedMotionKernel.ts`
- **Reproduction Steps:** Toggle Infinite Loop on then off (`direction` stays `"alternate"`), or set an entrance preset to `reverse` with `fillMode: "both"`.
- **Expected Behavior:** Toggling off Infinite Loop resets `direction` to `"normal"`, and fail-open visibility protects unintentional invisible end states on non-exit entrances.
- **Actual Behavior:** `direction` remained `"alternate"` after unchecking loop; `reverse` entrance with `fillMode: "both"` held `opacity: 0`.
- **Supporting Evidence:** `MotionInspectorSection.tsx:234-246`.
- **Recommended Resolution:** Reset `direction` to `"normal"` when toggling off infinite loop, and normalize entrance `fillMode` / warn when reversing entrance reveals.
- **Status:** Resolved (Checkpoint 5.3.1 Hardening — verified via `phase5-clip-and-section-reveals.spec.ts` & `phase5.checkpoint531-ux-runtime.test.ts`)
- **Target Resolution Checkpoint:** 5.3.1 Hardening

### QA-006 — `afterMotion` Chained Entrances Flash Visible Before Predecessor Completes & Deadlock on Missing DOM Predecessor
- **Severity:** P1 (Blocking)
- **Affected Functionality:** `motionRuntime.ts`, `motionExportEmitter.ts`
- **Reproduction Steps:** Chain binding B (`fade-in`) after binding A (`editorial-rise`), or target an `afterMotion` predecessor whose DOM element is hidden/missing.
- **Expected Behavior:** Chained entrance starts in pre-reveal pose without FOUC; missing DOM predecessors fail open cleanly so dependents still animate.
- **Actual Behavior:** Chained entrance flashed at `opacity: 1` before jumping to `0`, and missing DOM predecessors never triggered dependents.
- **Supporting Evidence:** `motionRuntime.ts:465-473, 614`; `motionExportEmitter.ts:293`.
- **Recommended Resolution:** Auto-demote missing-DOM `afterMotion` dependents to `onEnterViewport` in Pass 1, and apply clip-free pre-reveal pose to valid `afterMotion` entrances.
- **Status:** Resolved (Checkpoint 5.3.1 Hardening — verified via `phase5-clip-and-section-reveals.spec.ts` & `phase5.checkpoint531-ux-runtime.test.ts`)
- **Target Resolution Checkpoint:** 5.3.1 Hardening

### QA-007 — `once: false` Viewport Reveals Restart on Every Threshold Step & `replayAll()` Skips `offscreenEls.clear()`
- **Severity:** P1 (Blocking)
- **Affected Functionality:** `motionRuntime.ts`, `motionExportEmitter.ts`
- **Reproduction Steps:** Set `once: false` on a scroll-reveal binding and scroll slowly through `0.15 -> 0.25 -> 0.5`; or scroll a continuous loop offscreen then click Replay Preview.
- **Expected Behavior:** Repeatable reveals trigger once per viewport entry (re-arming after leaving); Replay immediately clears stale offscreen flags.
- **Actual Behavior:** Re-triggered at each threshold step; `offscreenEls` retained stale elements on Replay.
- **Supporting Evidence:** `motionRuntime.ts:673, 807-856`.
- **Recommended Resolution:** Track `currentlyIntersecting` per binding for `once: false` and call `offscreenEls.clear()` in `replayAll()`.
- **Status:** Resolved (Checkpoint 5.3.1 Hardening — verified via `phase5-clip-and-section-reveals.spec.ts` & `phase5.checkpoint531-ux-runtime.test.ts`)
- **Target Resolution Checkpoint:** 5.3.1 Hardening

### QA-008 — Edit-Mode Timeline Scrub + One-Shot Preview Race Condition
- **Severity:** P2 (Non-blocking)
- **Affected Functionality:** `PortfolioCanvas.tsx`, `editorStore.ts`
- **Reproduction Steps:** Scrub a clip-mask animation to `0ms` in Advanced Timeline, then click `▶ Preview` without clicking Reset Pose.
- **Expected Behavior:** Active scrub tears down cleanly before one-shot preview mounts.
- **Actual Behavior:** `editTempPreviewCtrlRef` captured scrubbed inline `clip-path` as `hadExplicitClipPath: true`.
- **Supporting Evidence:** `PortfolioCanvas.tsx:747-892`.
- **Recommended Resolution:** Clear `motionScrubRequest` inside `requestMotionPreview` and destroy `editScrubCtrlRef` prior to mounting `editTempPreviewCtrlRef`.
- **Status:** Resolved (Checkpoint 5.3.1 Hardening — verified via `phase5-clip-and-section-reveals.spec.ts` & `phase5.checkpoint531-ux-runtime.test.ts`)
- **Target Resolution Checkpoint:** 5.3.1 Hardening

### QA-009 — Export CSS `!important` Rules Override Animated `filter`, `borderRadius`, `color`, `bgColor`
- **Severity:** P2 (Non-blocking)
- **Affected Functionality:** `overrideEngine.ts`, Standalone HTML & Offline ZIP exports
- **Reproduction Steps:** Apply a custom color/fill/radius/bevel override plus a motion animating those channels, then export Standalone HTML.
- **Expected Behavior:** Exported runtime animates those channels identically to Studio Preview.
- **Actual Behavior:** `serializeOverrideRules` left `!important` on `color`, `background`, `border-radius`, and `filter`.
- **Supporting Evidence:** `src/engines/canvas/overrideEngine.ts:261-305`.
- **Recommended Resolution:** Omit `!important` on `color`, `background`, `border-radius`, and `filter` when the target has active motions (`hasAnim`).
- **Status:** Resolved (Checkpoint 5.3.1 Hardening — verified via `phase5-clip-and-section-reveals.spec.ts` & `phase5.checkpoint531-ux-runtime.test.ts`)
- **Target Resolution Checkpoint:** 5.3.1 Hardening

### QA-010 — Export Reduced-Motion Infinite `onEnterViewport` Stuck Invisible & Mobile Export Parity Gaps
- **Severity:** P1 (Blocking)
- **Affected Functionality:** `motionExportEmitter.ts`
- **Reproduction Steps:** Export a binding with `onEnterViewport` + `iterations: "infinite"` under `prefers-reduced-motion: reduce`, or export a mobile-only enabled binding (`enabled: false`, `responsive.mobile.enabled: true`), or test viewport width `761–768px`.
- **Expected Behavior:** Content never strands invisible under reduced motion; mobile-only bindings export cleanly; mobile breakpoint matches `768px`.
- **Actual Behavior:** `applyPrePose` hid infinite `onEnterViewport` before `startById` skipped it under reduced motion; mobile-only bindings were filtered out; breakpoint was `760px`.
- **Supporting Evidence:** `src/engines/motion/export/motionExportEmitter.ts:37, 86, 161, 266, 271`.
- **Recommended Resolution:** Align export emitter with `motionRuntime.ts` (include mobile-only bindings, skip pre-pose for infinite under reduced motion, match `768px`, evaluate mobile enabled state for `pendingSecReveals` and `hasContinuous`).
- **Status:** Resolved (Checkpoint 5.3.1 Hardening — verified via `phase5-clip-and-section-reveals.spec.ts` & `phase5.checkpoint531-ux-runtime.test.ts`)
- **Target Resolution Checkpoint:** 5.3.1 Hardening

### QA-011 — Non-Entrance Section Binding Prematurely Releases Waiting Children
- **Severity:** P2 (Non-blocking)
- **Affected Functionality:** `motionRuntime.ts`, `motionExportEmitter.ts`
- **Reproduction Steps:** Attach both an `onEnterViewport` reveal and an ambient/loop binding to the same section plus child entrances.
- **Expected Behavior:** Children wait until the section's `onEnterViewport` reveal starts.
- **Actual Behavior:** Any section binding starting called `releaseChildrenWaitingForSection`.
- **Supporting Evidence:** `motionRuntime.ts:434-436`.
- **Recommended Resolution:** Release waiting children only when an `onEnterViewport` section reveal triggers (or fails open / is disabled).
- **Status:** Resolved (Checkpoint 5.3.1 Hardening — verified via `phase5-clip-and-section-reveals.spec.ts` & `phase5.checkpoint531-ux-runtime.test.ts`)
- **Target Resolution Checkpoint:** 5.3.1 Hardening

### QA-012 — `magnetic-lift-hover` Instant Snap-Back & Mobile Preview Touch Simulation
- **Severity:** P2 (Non-blocking)
- **Affected Functionality:** `motionRuntime.ts`, `magnetic-lift-hover`
- **Reproduction Steps:** Hover off an element with `magnetic-lift-hover` in Preview, or switch to Mobile Preview on desktop browser.
- **Expected Behavior:** Smooth return on hover-out; tap-toggle testable in Mobile Preview.
- **Actual Behavior:** `stopBindingOnElement` removes run immediately; `isCoarsePointer` stays false on desktop Mobile Preview.
- **Supporting Evidence:** `motionRuntime.ts:202-205, 580-599`.
- **Recommended Resolution:** Support smooth hover-out return and allow `device === "mobile"` tap-toggle preview behavior.
- **Status:** Deferred to 5.4B / 5.4C
- **Target Resolution Checkpoint:** 5.4C

### QA-013 — Minor Metadata & Easing Parity (`section-horizon-glide`, `steps(..., start)`, `fillMode: "none"`)
- **Severity:** P3 (Polish)
- **Affected Functionality:** `presets.ts`, `sharedMotionKernel.ts`
- **Reproduction Steps:** Inspect `section-horizon-glide` primitive metadata; test `steps(4, start)` easing.
- **Expected Behavior:** `section-horizon-glide` tagged `optical-compositor`; `steps(..., start)` honored in `evalEase`.
- **Actual Behavior:** Tagged `clip-mask` without clip tracks; `evalEase` always stepped with `end` jump term.
- **Supporting Evidence:** `presets.ts:531`, `sharedMotionKernel.ts:124-128`.
- **Recommended Resolution:** Update `section-horizon-glide` primitive to `"optical-compositor"` and parse `start` jump term in `evalEase`.
- **Status:** Resolved (Checkpoint 5.3.1 Hardening — verified via `phase5-clip-and-section-reveals.spec.ts` & `phase5.checkpoint531-ux-runtime.test.ts`)
- **Target Resolution Checkpoint:** 5.3.1 Hardening
