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
- **Affected Functionality:** `motionRuntime.ts`, `motionExportEmitter.ts`, `magnetic-lift-hover`
- **Reproduction Steps:** Hover off an element with `magnetic-lift-hover` in Preview, or switch to Mobile Preview on desktop browser.
- **Expected Behavior:** Smooth return on hover-out (`reverseBindingOnElement` / `reverseById`) back to rest pose instead of abrupt snap-back.
- **Actual Behavior (Before Fix):** `stopBindingOnElement` removed the run immediately on `pointerleave`/`focusout`.
- **Supporting Evidence:** `motionRuntime.ts`, `motionExportEmitter.ts`.
- **Recommended Resolution:** Reverse interactive hover/focus bindings smoothly back to `progress = 0` over `<= 220ms` before splicing cleanly.
- **Status:** Resolved (Checkpoint 5.4C — verified via `phase5-performance-hardening.spec.ts`)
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

### QA-014 — Paper Burn `charWidth` Parameter Clamped at 2.2× Intended Width
- **Severity:** P1 (Blocking)
- **Affected Functionality:** `noiseErosionPrimitive.ts`, `presets.ts` (`PAPER_BURN_PARAMS`)
- **Reproduction Steps:** Apply Paper Burn Reveal with default `charWidth = 1` or adjust Char Rim slider between `0.3` and `2.0`.
- **Expected Behavior:** `charWidth` scales the tight charred rim smoothly across `[0.2, 2.0]`.
- **Actual Behavior (Before Fix):** `noiseErosionPrimitive.ts` clamped `charWidth` to `[0.04, 0.24]`, pinning default `1` to `0.24` and producing a broad muddy char band.
- **Supporting Evidence:** Identified independently by QA Engineer (`2bee4296`) and corroborated visually by Creative Director (`e89e042b`).
- **Status:** Resolved (Checkpoint 5.4A — verified by Creative Director `APPROVE` on refined `04-paper-burn-mid-reveal.png`)
- **Target Resolution Checkpoint:** 5.4A

### QA-015 — `CanvasOriginPickerOverlay` Listener Cleanup & `Escape` Clearing Section Selection
- **Severity:** P1 (Blocking)
- **Affected Functionality:** `CanvasOriginPickerOverlay.tsx`, `PortfolioCanvas.tsx`
- **Reproduction Steps:** Click `Pick on Canvas` on a procedural section motion, then press `Escape`.
- **Expected Behavior:** `Escape` closes only Canvas Origin Picker mode while keeping the section selected and Motion Inspector open; unmounting mid-drag cancels any active transaction and detaches window listeners.
- **Actual Behavior (Before Fix):** `StudioPage.tsx` `document` bubble listener fired before `window` bubble listener, deselecting the entire section.
- **Supporting Evidence:** Identified by QA Engineer (`2bee4296`).
- **Status:** Resolved (Checkpoint 5.4A — capture-phase `Escape` + unmount teardown verified in `phase5-procedural-prototypes.spec.ts`)
- **Target Resolution Checkpoint:** 5.4A

### QA-016 — Export `procRender` Missing `failOpen()` on Missing Factory or Null 2D Context
- **Severity:** P1 (Blocking)
- **Affected Functionality:** `motionExportEmitter.ts`
- **Reproduction Steps:** Run exported procedural motion on an environment where `canvas.getContext("2d")` returns `null`.
- **Expected Behavior:** Binding fails open immediately without allocating detached canvases every rAF.
- **Status:** Resolved (Checkpoint 5.4A — `failOpen(it.id)` called on `!fac` or `!ctx`, plus `[...runs]` safe iteration)
- **Target Resolution Checkpoint:** 5.4A

### QA-017 — Tall Section Scroll-Driven Inter-Section Transitions Progress Too Slowly
- **Severity:** P1 (Blocking)
- **Affected Functionality:** `motionRuntime.ts`, `motionExportEmitter.ts` (`section-poster-peel`, `section-camera-shutter`, `section-cinematic-crossfade`, `section-soft-focus-transition`, `section-crt-transition`, `section-digital-glitch`)
- **Reproduction Steps:** Apply `Poster Peel` to Wabi-Sabi Zen `Built Monographs` (~2000px tall) and scroll it into primary reading view.
- **Expected Behavior:** Inter-section entry transitions progress from `0` to `1` strictly as the incoming section's top enters and rises into reading view (`[0.05, 0.72]` of viewport height), clearing cleanly regardless of section height, and reversing smoothly on scroll up.
- **Actual Behavior (Before Fix):** Dividing by `vh + rectHeight` left tall sections only ~26% unveiled at `rectTop = 0`.
- **Status:** Resolved (Checkpoint 5.4B — viewport-anchored entry geometry verified in `phase5-expanded-collections-transitions.spec.ts` & `08-poster-peel-scroll-transition.png`)
- **Target Resolution Checkpoint:** 5.4B

### QA-018 — Double-Easing Compression on Procedural Section Presets
- **Severity:** P1 (Blocking)
- **Affected Functionality:** `presets.ts` (`section-ink-spread`, `section-circular-iris`, `section-manga-panel-wipe`, etc.)
- **Reproduction Steps:** Scrub `Ink Spreading` to `40%` (`520ms / 1300ms`).
- **Expected Behavior:** `40%` timeline scrub renders genuine mid-reveal ink progression.
- **Actual Behavior (Before Fix):** `silk-out` timing easing stacked on top of internal `easeOutCubic` pushed `40%` to `99.7%` completion.
- **Status:** Resolved (Checkpoint 5.4B — set `timing.easing: "linear"` on internally eased procedural presets; verified in `06-ink-spread-mid-reveal.png`)
- **Target Resolution Checkpoint:** 5.4B

### QA-019 — `tick()` Redrawing Paused Off-Screen Ambient Loops & Eager Below-the-Fold `scrollProgress` Canvas Allocation
- **Severity:** P1 (Performance)
- **Affected Functionality:** `motionRuntime.ts`, `motionExportEmitter.ts`, `proceduralRuntime.ts`
- **Supporting Evidence:** Identified independently by Performance Engineer (`adde7f89`) during Checkpoint 5.4C audit.
- **Resolution:** Added per-element `dirty` gating in `tick()`, added `iterations === "infinite"` to `offscreenPauseEls`, added `lastScrollProgById` progress caching + below-the-fold deferral for `scrollProgress` procedural transitions, skipped redundant `render(1)` calls once hidden, lowered mobile noise-grid caps (`32k`/`28k`), and zeroed `canvas.width/height` on teardown for WebKit GPU reclamation.
- **Status:** Resolved (Checkpoint 5.4C — verified via `phase5-performance-hardening.spec.ts` & 123/123 Vitest)
- **Target Resolution Checkpoint:** 5.4C

### QA-020 — Remaining P2 Micro-Optimizations (Ambient Sprite Pre-Baking, `CanvasPattern` Scanlines, Debounced `ResizeObserver`, `StudioPage` Bundle Headroom)
- **Severity:** P2 (Non-blocking — Post-5.5 Optimization)
- **Affected Functionality:** `foldAndPetalPrimitive.ts`, `opticalSignalPrimitive.ts`, `proceduralRuntime.ts`, `StudioPage` chunk (`499.18 kB`, `0.82 kB` below 500 kB warning limit)
- **Supporting Evidence:** Performance Engineer (`adde7f89`) Checkpoint 5.4C assessment.
- **Status:** Open — Tracked for Checkpoint 5.6 / Post-Manual-QA Polish
- **Target Resolution Checkpoint:** 5.6

### QA-021 — Physical Low-End Mobile Hardware Validation (iOS Safari / Budget Android Chrome)
- **Severity:** P2 (Validation Requirement — Pre-Beta)
- **Affected Functionality:** Multi-section procedural reveals, WebKit canvas pool limits, momentum-scroll noise field build timing, slow-network lazy chunk arrival
- **Supporting Evidence:** Desktop Chromium & `390×844 @3x DPR` Playwright emulation passed cleanly (`<= 900k px` backing cap enforced), but emulated desktop runs cannot substitute for low-end physical mobile hardware.
- **Status:** Open — Requires Owner Physical Device Testing during Manual QA / Pre-Beta
- **Target Resolution Checkpoint:** Manual QA / Pre-Beta
