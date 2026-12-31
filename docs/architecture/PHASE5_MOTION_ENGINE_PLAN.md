# PortForYow — Phase 5: Visual Motion Graphics & Animation Engine
## Approved Architecture & Expanded Section Motion Strategy

- **Branch:** `feat/motion-engine`
- **Worktree:** `motion_engine`
- **Baseline Commit:** `cbfe2f8` (`feat/component-customization` preserved untouched as Phase 4 reference)
- **Status:** Checkpoints **5.0, 5.1, and 5.2** implemented & verified; Checkpoints **5.3–5.6** await separate owner approval.
- **Infrastructure Policy:** `$0/month` Free-Tier-First — zero new npm dependencies, zero DB migrations, zero live Supabase/R2 writes, zero paid AI APIs, zero production deployment.

---

## 1. Mandatory Owner Amendments Incorporated

1. **Isolated Worktree & Branch**: Work exclusively in `motion_engine` (`feat/motion-engine` from `cbfe2f8`); never modify `feat/component-customization` or merge to `main`.
2. **Deterministic Channel-Level Motion Composition**: Merge independent channels (`x`+`y` → `translate`, `scaleX`+`scaleY` → `scale`, `rotate` → `rotate`) via CSS Individual Transform Properties so base component `transform` (`x`, `y`, `rot`, `scale`, `flipX`, `flipY`) and `transformOrigin` are never clobbered. Resolve same-channel contention deterministically (`Interaction 400 > Entrance 300 > Scroll 200 > Loop 100 > priority > order`).
3. **Single-Source Shared Motion Runtime Kernel**: Both `motionRuntime.ts` (Studio Preview & temporary Edit preview) and `motionExportEmitter.ts` (Standalone HTML & Offline ZIP exports) execute the exact same `createMotionCoreKernel()` implementation (`src/engines/motion/runtime/sharedMotionKernel.ts`).
4. **Dependency & Sequencing Graph Validation**: Reject/break circular `afterMotion` cycles, self-references, waiting on infinite/looping animations, and missing/deleted/disabled targets.
5. **Strict Property-Specific Schema & Security Safeguards**: Bounded counts (`<= 64` bindings, `<= 12` tracks, `<= 24` keyframes), finite per-property numeric bounds, allowlisted easings, transform-origins, and procedural effect IDs, plus script-context-safe export JSON escaping and permanent legacy `ov.anim` removal.
6. **Honest Motion Asset & Effect Capability Gating**: Never present unimplemented procedural effects or motion assets as clickable/functional controls. Expose only natively supported media controls in Checkpoint 5.5.
7. **Checkpoint 5.4 Creative Quality Gate**: Prioritize **Glass Shatter Reveal** and **Paper Burn Reveal** prototypes first and hold a creative quality review before expanding across reusable primitives.
8. **Early Export Parity & Accessibility**: Verified in Studio Preview, Standalone HTML (`file://`), and Offline ZIP (`file://` and HTTP) from Checkpoint 5.1 onward; full `prefers-reduced-motion: reduce` handling and accessible `Pause Motion` toggle for continuous motion.

---

## 2. Expanded Section Motion Taxonomy (3 Categories × 6 Collections)

To support broad professional graphic design aesthetics beyond glass shattering and paper burning, Section Motion is organized along **three independent filtering axes**:

1. **Motion Target:** `All` | `Component` | `Section` | `Asset`
2. **Section Motion Category** *(active whenever Motion Target = `Section`)*:
   - **Reveals (`reveal`)**: Effects that introduce an individual section into view on scroll or load without disturbing sibling sections.
   - **Transitions (`transition`)**: Coordinated scroll-driven effects bridging two adjacent sections (outgoing section → incoming section).
   - **Ambient (`ambient`)**: Continuous decorative section motion (light sweeps, scanlines, subtle particles/petals) with off-screen pausing, accessible `Pause Motion` toggle, and `prefers-reduced-motion: reduce` suppression.
3. **Design Collection (Multi-Tag Aesthetic Styles):** `All Styles` | `Anime & Manga` | `Elegant & Luxury` | `Cinematic & VFX` | `Experimental & Editorial` | `Retro & Y2K` | `Organic & Artistic`

---

## 3. Inter-Section Transition Architecture (Adjacent Section Coordination)

Coordinated transitions between two adjacent sections (`Section A` outgoing → `Section B` incoming) must **never use scroll-jacking or forced scroll interception** (`wheel` / `touchmove` `preventDefault()` is strictly prohibited).

### Architectural Design
- **Native Document Flow Preserved:** Both sections remain normal block-flow `.pf-section-wrap` nodes in the DOM so anchor links (`#projects`, `#contact`), browser back/forward scroll restoration, `Find in Page`, screen readers, and keyboard `Tab` navigation continue working without obstruction.
- **Passive Scroll-Progress Geometry:** A single shared `IntersectionObserver` tracks which transition boundary pairs `(secA, secB)` are within `1 viewport height` of the screen. Only active pairs subscribe to a passive `scroll` listener (`{ passive: true }`) scheduled through one coalesced `requestAnimationFrame` pass:
  - Transition progress `p ∈ [0, 1]` is derived deterministically from `secB.getBoundingClientRect().top` traversing the configurable viewport entry band `[viewportH * endRatio → viewportH * startRatio]`.
  - Scrolling upward naturally decreases `p` from `1 → 0`, delivering **100% native reversible scrolling** with zero scroll lag or hijacking.
- **Layering & Non-Destructive Clipping:**
  - During `0 < p < 1`, the incoming section (`secB`) receives an elevated ephemeral stacking context (`z-index` above `secA` when overlapping) and writes solely to CSS Individual Transform Properties (`translate`/`scale`/`rotate`), `opacity`, `filter`, `clip-path`, or a `pointer-events: none` transition overlay canvas positioned strictly over the boundary.
  - Once `p === 0` or `p === 1`, ephemeral transition styles and overlays are released immediately so resting layouts, sticky sidebars, and text selection remain pristine.
- **Independent Child Component Preservation:** Because section transitions apply only to `.pf-section-wrap[data-sec-id]` or its non-interactive overlay layer, child components (`[data-el-id]`) retain their own independent entrance, hover, and loop animations inside the section without transform conflict.
- **Configurable Direction & Schema (`SectionTransitionConfig`):**
  - `adjacentTarget`: `"previous" | "next"`
  - `direction`: `"up" | "down" | "left" | "right" | "diagonal" | "radial"`
  - `reversible`: `boolean` (scrubs bidirectionally when `true`, latches at `1` when `false`)
  - `scrollDriven`: `boolean` (scrubs with scroll progress vs plays a timed transition on boundary crossing)
  - `mobileFallback`: `"fade" | "slide" | "instant"` (automatically downgrades heavy canvas/3D transitions on narrow/coarse-pointer/low-power mobile devices)
- **Reduced-Motion Alternative:** Under `prefers-reduced-motion: reduce`, inter-section transitions degrade cleanly to instant cut or `<= 180ms` opacity crossfade with zero spatial displacement, blur, or distortion.

---

## 4. Seven Reusable Effect Primitives (Zero New Dependencies)

Rather than authoring 30 bespoke one-off engines, the entire 30-effect catalog is powered by **7 compact, reusable, deterministic primitives** (each lazy-loaded only when used and tree-shaken cleanly into standalone exports):

| Primitive ID | Rendering Mechanism | Shared Capabilities | Powered Catalog Effects |
| --- | --- | --- | --- |
| **`clip-mask`** | Native CSS `clip-path` (`inset`, `polygon`, `circle`) + SVG `<clipPath>` | Zero-GC GPU compositing, directional angles, shutter blades, typography stencil masks, 100% vanilla HTML/ZIP parity | Silk Curtain Reveal *(5.2)*, Horizon Glide *(5.2)*, Manga Panel Wipe, Sword Slash Reveal, Circular Iris Reveal, Camera Shutter, Typography Mask |
| **`optical-compositor`** | Native CSS `opacity`, `filter: blur()`, `scale`, CSS gradient sheen pseudo-layer | GPU-accelerated crossfades, rack-focus depth transitions, diagonal metallic light sweeps, 0 B external assets | Section Rise *(5.2)*, Depth Settle *(5.2)*, Cinematic Crossfade, Soft Focus Transition, Golden Light Sweep |
| **`retro-signal`** | Stepped CSS `clip-path` horizontal slices + repeating scanline overlay + optional Canvas 2D pixel grid | Deterministic CRT collapse/expand, horizontal glitch tearing, moving scanlines, blocky pixel dissolve, VHS tracking wobble | CRT Transition, Pixel Dissolve, Digital Glitch, Scanline Sweep, VHS Distortion |
| **`noise-erosion`** | Deterministic 2D Simplex/Value noise field on bounded Canvas 2D overlay (`<= 0.5x` internal resolution, DPR-capped) | Seeded organic erosion fronts with optional ember glow, watercolor bleed edge, torn-paper silhouette, halftone dot threshold, ink bloom | Paper Burning *(5.4 gate)*, Ink Spreading, Watercolor Bloom, Brush Stroke Reveal, Paper Tear, Smoke Dissolve, Halftone Dissolve, Liquid Morph |
| **`fracture-mesh`** | Seeded Voronoi / rectangular polygon mesh on Canvas 2D overlay with rigid-body gravity + spin | Non-destructive frosted cover fracturing into shards or flip-away mosaic tiles revealing intact HTML below | Glass Shattering *(5.4 gate)*, Mosaic Tile Reveal |
| **`particle-ribbon`** | Pooled 2D Canvas particles / directional speed lines (`<= 80` desktop / `<= 32` mobile cap, off-screen auto-pause) | High-energy manga speed lines, falling petals, ambient dust/embers, edge disintegration burst | Speed-Line Transition, Particle Disintegration, Petal Dispersion, Ambient Particle Drift |
| **`surface-fold`** | CSS 3D `perspective` + `rotateX/Y` + synchronized dynamic crease lighting gradient | Crisp tactile book/comic/magazine page turns and diagonal poster corner peel with automatic 2D slide fallback on mobile | Comic Page Turn, Magazine Page Flip, Poster Peel |

---

## 5. Complete 30-Effect Evaluation Matrix

All 30 catalog entries require **0 bytes of R2/external media storage** (100% deterministic math/CSS/Canvas) and support `prefers-reduced-motion: reduce`.

| Collection | Effect | Category | Primitive | Creative Value | Visual Quality | Complexity | Browser Perf | Mobile Compat | Export Parity | Rollout Wave |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Anime & Manga** | Manga Panel Wipe | Reveal | `clip-mask` | High | High | Low | Excellent (GPU) | Native | Full Vanilla CSS/JS | **Wave 1** |
| **Anime & Manga** | Sword Slash Reveal | Reveal | `clip-mask` | Very High | High | Low-Med | Excellent (GPU) | Native | Full Vanilla CSS/JS | **Wave 1** |
| **Anime & Manga** | Speed-Line Transition | Transition | `particle-ribbon` | High | High | Medium | Good (Canvas) | Cap 32 lines | Vanilla Canvas | Wave 2 |
| **Anime & Manga** | Comic Page Turn | Transition | `surface-fold` | High | High | Medium | Good (3D CSS) | 2D Slide fallback | Full Vanilla CSS/JS | Wave 2 |
| **Anime & Manga** | Halftone Dissolve | Reveal | `noise-erosion` | Med-High | Medium | Med-High | Fair-Good | Fade fallback | Vanilla Canvas | Wave 3 |
| **Elegant & Luxury** | Silk Curtain Reveal *(live 5.2)* | Reveal | `clip-mask` | High | Very High | Low | Excellent (GPU) | Native | Full Vanilla CSS/JS | **Wave 1 (Live)** |
| **Elegant & Luxury** | Circular Iris Reveal | Reveal | `clip-mask` | High | Very High | Low | Excellent (GPU) | Native | Full Vanilla CSS/JS | **Wave 1** |
| **Elegant & Luxury** | Cinematic Crossfade | Transition | `optical-compositor` | High | Very High | Low | Excellent (GPU) | Native | Full Vanilla CSS/JS | **Wave 1** |
| **Elegant & Luxury** | Soft Focus Transition | Transition | `optical-compositor` | High | Very High | Low | Good (`blur` capped) | Native (`blur<=6px`) | Full Vanilla CSS/JS | **Wave 1** |
| **Elegant & Luxury** | Golden Light Sweep | Ambient | `optical-compositor` | High | Very High | Low | Excellent (GPU) | Native | Full Vanilla CSS/JS | **Wave 1** |
| **Cinematic & VFX** | Glass Shattering *(5.4 gate)* | Reveal | `fracture-mesh` | Very High | Very High | High | Good (pooled shards) | Reduced shard count | Vanilla Canvas | **Wave 1 (Gate)** |
| **Cinematic & VFX** | Paper Burning *(5.4 gate)* | Reveal | `noise-erosion` | Very High | Very High | High | Good (0.5x noise buf) | Low-res / fade fallback | Vanilla Canvas | **Wave 1 (Gate)** |
| **Cinematic & VFX** | Smoke Dissolve | Transition | `noise-erosion` | Med-High | Medium | High | Fair (soft alpha fill) | Fade fallback | Vanilla Canvas | Wave 3 |
| **Cinematic & VFX** | Camera Shutter | Transition | `clip-mask` | High | High | Low-Med | Excellent (GPU) | Native | Full Vanilla CSS/JS | **Wave 1** |
| **Cinematic & VFX** | Particle Disintegration | Transition | `particle-ribbon` | Med-High | Medium | High | Fair (DOM-to-particle) | Fade fallback | Vanilla Canvas | Wave 3 |
| **Experimental & Editorial** | Paper Tear | Reveal | `noise-erosion` | High | High | Medium | Good (clipped edge) | Native polygon | Vanilla Canvas/Clip | Wave 2 |
| **Experimental & Editorial** | Poster Peel | Transition | `surface-fold` | High | High | Med-High | Good (3D + mask) | Slide fallback | Full Vanilla CSS/JS | Wave 2 |
| **Experimental & Editorial** | Magazine Page Flip | Transition | `surface-fold` | High | Very High | Medium | Good (3D CSS) | Slide fallback | Full Vanilla CSS/JS | Wave 2 |
| **Experimental & Editorial** | Mosaic Tile Reveal | Reveal | `fracture-mesh` | High | High | Medium | Good (grid tiles) | Coarse grid cap | Vanilla Canvas | Wave 2 |
| **Experimental & Editorial** | Typography Mask | Reveal | `clip-mask` | Very High | High | Med-High | Good (SVG `<text>`) | Fade fallback | Full Vanilla SVG/JS | Wave 3 |
| **Retro & Y2K** | CRT Transition | Transition | `retro-signal` | High | Very High | Low-Med | Excellent (GPU) | Native | Full Vanilla CSS/JS | **Wave 1** |
| **Retro & Y2K** | Pixel Dissolve | Reveal | `retro-signal` | High | High | Medium | Good (Canvas blocks) | Coarse blocks | Vanilla Canvas | Wave 2 |
| **Retro & Y2K** | Digital Glitch | Transition | `retro-signal` | High | High | Low-Med | Excellent (slices) | Native | Full Vanilla CSS/JS | **Wave 1** |
| **Retro & Y2K** | Scanline Sweep | Ambient | `retro-signal` | Med-High | High | Low | Excellent (GPU) | Native | Full Vanilla CSS/JS | **Wave 1** |
| **Retro & Y2K** | VHS Distortion | Ambient | `retro-signal` | Medium | Medium | Medium | Fair (continuous) | Disabled/static | Vanilla Canvas | Wave 3 |
| **Organic & Artistic** | Ink Spreading | Reveal | `noise-erosion` | Very High | Very High | Medium | Good (0.5x noise) | Low-res / fade | Vanilla Canvas | **Wave 1** |
| **Organic & Artistic** | Watercolor Bloom | Reveal | `noise-erosion` | High | High | Medium | Good (soft radial) | Low-res / fade | Vanilla Canvas | Wave 2 |
| **Organic & Artistic** | Brush Stroke Reveal | Reveal | `noise-erosion` | High | High | Medium | Good (path mask) | Native SVG mask | Vanilla Canvas/SVG | Wave 2 |
| **Organic & Artistic** | Liquid Morph | Transition | `noise-erosion` | Med-High | Medium | High | Fair (SVG/Canvas) | Fade fallback | Vanilla Canvas | Wave 3 |
| **Organic & Artistic** | Petal Dispersion | Ambient | `particle-ribbon` | High | High | Medium | Good (pooled <=32) | Cap 14 petals | Vanilla Canvas | Wave 2 |

---

## 6. Recommended Realistic Initial Collection (Staged Rollout)

Do **not** implement all 30 effects at once. Build incrementally via reusable primitives:

### Wave 1 — Checkpoint 5.4 Initial Collection (12 Effects via 5 Core Primitives)
1. **Creative Quality Gate First (2 Prototypes — mandatory review before Wave 1 expansion):**
   - **Glass Shattering** (`fracture-mesh` — Cinematic & VFX · Reveal)
   - **Paper Burning** (`noise-erosion` — Cinematic & VFX · Reveal)
2. **High-Value Reusable Primitive Presets (unlocked with minimal incremental code once the 5 primitives exist):**
   - *Via `clip-mask` (4)*: **Silk Curtain Reveal** *(already live in 5.2)*, **Circular Iris Reveal**, **Manga Panel Wipe**, **Sword Slash Reveal**, **Camera Shutter** *(Transition)*
   - *Via `optical-compositor` (3)*: **Cinematic Crossfade** *(Transition)*, **Soft Focus Transition** *(Transition)*, **Golden Light Sweep** *(Ambient)*
   - *Via `retro-signal` (3)*: **CRT Transition** *(Transition)*, **Digital Glitch** *(Transition)*, **Scanline Sweep** *(Ambient)*
   - *Via `noise-erosion` (1)*: **Ink Spreading** *(Reveal — shares engine directly with Paper Burning!)*

> **Why Wave 1 works:** Building just 5 focused primitives delivers **all 6 design collections** and **all 3 section motion categories (Reveals, Transitions, Ambient)** with crisp visual quality, tiny bundle footprint, and reliable Standalone HTML/ZIP export parity.

### Wave 2 — Post-5.4 Editorial, Anime & Organic Expansion (10 Effects)
- Unlocks `surface-fold` (**Comic Page Turn**, **Magazine Page Flip**, **Poster Peel**), `particle-ribbon` (**Speed-Line Transition**, **Petal Dispersion**), and secondary presets on existing primitives (**Paper Tear**, **Mosaic Tile Reveal**, **Pixel Dissolve**, **Watercolor Bloom**, **Brush Stroke Reveal**).

### Wave 3 — Specialized / Heavy Effects (Deferred Until Measured Performance Allows)
- **Halftone Dissolve**, **Smoke Dissolve**, **Particle Disintegration**, **Typography Mask**, **VHS Distortion**, **Liquid Morph** (higher CPU/fill-rate or DOM-rasterization complexity; defer until Wave 1–2 telemetry confirms smooth 60fps on mid-tier mobile devices).

---

## 7. Updated 6-Checkpoint Roadmap

- **Checkpoint 5.0 *(Complete — `96f1bf7`)***: Worktree `motion_engine` (`feat/motion-engine`) & approved architecture plan.
- **Checkpoint 5.1 *(Complete — `83a5c79`)***: Motion Foundation, strict schema & graph validator, channel compositor, legacy remediation, shared runtime + early Standalone HTML & Offline ZIP PoC.
- **Checkpoint 5.2 *(Complete — `4e85871`, `c1827ca` + Expanded Section Taxonomy)***: Single-source `sharedMotionKernel`, lazy-loaded visual Motion Library (Target × Section Category × Design Collection filters), canvas drag-and-drop with zoom-crisp highlights & lock/conflict handling, non-destructive Edit preview, and Basic Motion Inspector.
- **Checkpoint 5.3 *(Complete — `eb5bbed`, `5b7ac6d`, `2594196`)***: Advanced Multi-Track Keyframe Timeline, scrubbing, `afterMotion` sequencing UI, passive `scrollProgress`, UX refinement (compact sticky Motion Library, Component Tree indicators, collapsible Meyu, Undo-first section delete, Replay Preview, Section Child Stagger), and Checkpoint 5.3.1 Hardening (`QA-001`–`QA-011`, `QA-013` including clip-mask viewport reveal deadlock fix).
- **Checkpoint 5.4A *(Complete — `f486487`)***: Procedural Section Prototypes — **Glass Shatter Reveal** (`fracture-mesh`) & **Paper Burn Reveal** (`noise-erosion`) with lazy `ProceduralOverlayManager`, `ProceduralParamsPanel` (inline sliders + 2D Origin Picker + Canvas Origin Picker), live thumbnails, tree-shaken export parity, QA P1/P2 fixes, and independent Creative Director `APPROVE`.
- **Checkpoint 5.4B *(Complete — `6ac94ae`)***: Expanded Section Collections & Native-Flow Inter-Section Transitions — **16/30** catalog blueprints implemented across all **6 design collections** and all **3 section categories** (**10 Reveals**, **6 Bidirectional Scroll Transitions**, **3 Offscreen-Paused Ambient Loops**) using zero-asset self-contained Canvas 2D primitives + Creative Director `APPROVE`. Remaining 14 Wave 2/3 blueprints remain honestly deferred (`implemented: false`).
- **Checkpoint 5.4C *(Complete — `bd60896`)***: Performance & Runtime Hardening — `QA-012` smooth hover/focus return, per-element dirty-tick gating, `scrollProgress` progress caching & below-the-fold deferral, WebKit GPU backing-store zeroing on teardown, mobile DPR (`<= 1.5`) / area (`<= 900k px`) / grid (`32k`/`28k`) enforcement, verified on desktop & `390×844 @3x DPR` mobile emulation (`StudioPage` `499.18 kB`, 0 chunk warnings).
- **Checkpoint 5.5 *(Manual QA Handoff — Current Stop Gate)***: Consolidated automated QA (TypeScript, Build, Secret Scan, Vitest, full Playwright functional + untouched visual baselines), updated `QA_BACKLOG.md`, and `PHASE5_MANUAL_QA.md`.
- **Checkpoint 5.6 *(Awaits Owner Manual QA Approval)***: `free.motion` Motion Graphic Asset Integration (Animated WebP, Transparent WebM, MP4, GIF; Asset Library & R2 quota parity), Audit Mode motion budgets, P2 micro-optimizations (`QA-020`), and physical mobile hardware validation (`QA-021`).
