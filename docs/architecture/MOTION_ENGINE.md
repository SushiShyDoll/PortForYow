# PortForYow — Hybrid Motion Graphics Engine V2.0

**Status:** Proposed Target Architecture (Pending Owner Approval)
**Current Baseline:** **Partially implemented & currently broken.** Audit verified that `overrideEngine.ts:217` writes `data-pf-anim` with 8 preset IDs (`fade-in`, `slide-up`, `slide-left`, `slide-right`, `zoom-in`, `pop-bounce`, `float-gentle`, `pulse-soft`), while `src/styles/studio.css:6743-7034` only styles `[data-el-anim="..."]` with different preset IDs and unset CSS custom properties (`--el-x`, `--el-y`, `--el-rot`, `--el-sx`, `--el-sy`, `--el-op`). Export (`overrideEngine.ts:229-301`) omits animations completely.

---

## 1. Hybrid Architecture: Pre-Rendered Assets + Real-Time Animations

PortForYow adopts a **selective hybrid motion architecture** — picking the smallest, fastest web-native technology for each use case rather than shipping every graphics library indiscriminately.

### 1.1 Pre-Rendered Motion Assets (Hosted on Cloudflare R2)

| Format | Technical Evaluation | Target Use Cases in PortForYow | Recommendation |
| :--- | :--- | :--- | :--- |
| **Animated WebP** | 60–80% smaller than GIF, 24-bit color + alpha transparency, ~97%+ browser support, works natively in `<img>` | Stickers, animated badges, micro-illustrations, Meyu motion decals (`<= 1 MB`) | **Primary raster motion format** |
| **MP4 (H.264) / WebM (VP9)** | Hardware-decoded, smallest file size for photographic/3D motion loops (`<video autoplay muted loop playsinline>`) | Ambient backgrounds, 3D showreel loops, hero motion backdrops | **Primary full-bleed / loop video format** |
| **SVG-based assets (Static / CSS-animated)** | Resolution-independent, tiny payload, theme-colorable via `currentColor` | Dividers, geometric patterns, animated icons, morphing accents | **Approved (strictly sanitized — zero `<script>` / `on*` handlers)** |
| **GIF** | Legacy 256-color palette, huge file sizes, poor alpha edges | User-uploaded legacy memes/clips (accepted with size cap, strongly encourage WebP/MP4) | **Supported for user uploads; not used for SWI platform assets** |
| **APNG** | Larger than Animated WebP, weaker compression tooling | No clear advantage over Animated WebP | **Not prioritized** |

### 1.2 Real-Time Animation Technologies

| Technology | Bundle Cost | Performance | Export Portability | Target Use Cases & Decision |
| :--- | :--- | :--- | :--- | :--- |
| **CSS Animations & Transitions** | `0 KB` | GPU-composited (`transform`, `opacity`, `clip-path`) | 100% portable in static HTML/CSS | **Primary engine** for entrance, hover, exit, and ambient looping presets |
| **Web Animations API (WAAPI) + IntersectionObserver** | `0 KB` (browser native, ~1.5 KB runtime helper) | GPU-composited, programmatic play/pause/scrub for Studio preview & future timeline | 100% portable (tiny vanilla JS snippet in export) | **Primary controller** for scroll-triggered animations, preview replay, and future keyframe timeline scrubbing |
| **Lottie (`lottie-web` light / `@dotlottie/player-component`)** | `~40–65 KB` gzipped (**lazy-loaded only when a portfolio contains a Lottie node**) | Smooth vector motion graphics from After Effects / LottieFiles | Exportable via lightweight player or bundled script | **Selected for vector motion graphics** (platform & user-uploaded `.json` / `.lottie` assets, strictly schema-validated) |
| **GSAP** | `~25–45 KB` + commercial licensing considerations for SaaS visual builders | Excellent, but licensing restrictions for SaaS products offering builder tools add legal/cost overhead | Requires bundling licensed runtime into user exports | **Not selected** (SaaS redistribution licensing friction; CSS + WAAPI covers 95%+ of needs cleanly) |
| **Canvas 2D / WebGL** | High complexity & mobile GPU battery drain | Easy to exceed mobile thermal/FPS budgets | Heavy runtime dependency in export | **Deferred** (only curated, bounded SWI shader/particle presets in future Pro tiers — never arbitrary user WebGL code) |

---

## 2. Serializable `MotionConfig` Model

Stored cleanly on every `ElementNode.motion` in `PortfolioDocumentV2` — **zero executable user JavaScript**, 100% JSON-serializable, and shared identically across Editor, Preview, Published Hosting, and Export:

```ts
export type MotionTrigger = "onLoad" | "onScroll" | "onHover" | "loop" | "onExit";

export interface MotionEffectSpec {
  id: string;                    // Unique effect id within node (allows composing entrance + hover + loop!)
  trigger: MotionTrigger;
  preset:
    | "none"
    | "fade-in"
    | "slide-up"
    | "slide-down"
    | "slide-left"
    | "slide-right"
    | "zoom-in"
    | "pop-bounce"
    | "blur-reveal"
    | "float-gentle"
    | "pulse-soft"
    | "hover-lift"
    | "hover-scale"
    | "hover-glow"
    | "custom-keyframes";        // Reserved for future timeline milestone
  durationMs: number;            // Clamped 100..5000 ms
  delayMs: number;               // Clamped 0..5000 ms
  easing: "ease" | "ease-out" | "ease-in-out" | "spring-soft" | "linear" | string;
  distancePx?: number;           // Configurable slide/float amplitude (clamped 0..200)
  scaleFrom?: number;            // Configurable zoom factor (clamped 0.5..1.5)
  scrollThreshold?: number;      // IntersectionObserver threshold (0.05..0.8)
  once?: boolean;                // Replay once vs every scroll entry (default true)
  iterations?: number | "infinite";
  keyframes?: Array<{            // Future timeline-ready declarative keyframes (GPU props only!)
    offset: number;              // 0..1
    opacity?: number;
    translateX?: number;
    translateY?: number;
    scale?: number;
    rotateDeg?: number;
  }>;
}

export interface MotionConfig {
  enabled: boolean;
  effects: MotionEffectSpec[];
  respectReducedMotion: true;    // Enforced platform-wide
}
```

### Immediate Remediation of Current Broken Motion System (Phase 1 / Phase 5)
1. Unify on ONE canonical attribute (`data-pf-motion`) and ONE preset registry shared between `MotionEngine`, `StudioLeftDrawer`, `PortfolioCanvas`, and `standaloneExporter`.
2. Preserve user `transform` overrides (`translate`, `rotate`, `scale`) cleanly by applying motion transforms on an outer motion wrapper or via individual CSS Transform properties (`translate`, `rotate`, `scale` — supported in all modern browsers!) so entrance/float animations **never overwrite** a user's dragged position or rotation!
3. Emit deterministic motion CSS + a ~1.5 KB `IntersectionObserver` trigger script into both Published Hosting and Standalone Export.

---

## 3. Animated Backgrounds, Components & Assets

- **Animated Backgrounds (Section-level)**: Support 3 curated, low-CPU background layers on sections:
  1. Pure CSS subtle gradient/aurora drift (GPU opacity/transform).
  2. Platform/user **MP4/WebM ambient loop** (auto-muted, `<= 20 MB`, paused on reduced motion and off-screen via `IntersectionObserver`).
  3. Platform **Lottie / sanitized SVG** ambient pattern.
- **Animated Components**: Any component with `capabilities.motion === true` supports combining 1 entrance/scroll effect + 1 hover effect + 1 optional subtle loop effect.
- **Platform & User Motion Assets**: Stored in Cloudflare R2 under `platform/motion/` and `users/{userId}/images/` (Animated WebP) or `users/{userId}/videos/` (WebM/MP4). Lottie JSON uploads are strictly validated against a safe JSON subset (stripping JavaScript expressions `x` / `ef` script fields that Lottie supports, preventing Lottie-based XSS!).

---

## 4. Performance Budgets, Cleanup & Accessibility

- **GPU-Only Animation Allowlist**: Motion presets animate ONLY composited properties (`opacity`, `translate`, `scale`, `rotate`, `clip-path`, light `filter: blur`) — never layout-thrashing properties (`top`, `left`, `width`, `height`, `margin`).
- **Performance Budget**:
  - Soft warning in Studio Audit Mode when a page exceeds `> 12` simultaneous looping animations or `> 3` autoplaying background videos.
  - Off-screen looping animations and videos automatically pause when outside the viewport (`IntersectionObserver` pause/resume) to save mobile battery and GPU memory.
- **Lifecycle Cleanup**: Every `IntersectionObserver`, WAAPI `Animation` instance, and Lottie player instance is disconnected/destroyed cleanly on React unmount, template switch, or mode switch (`Edit ↔ Preview`).
- **Accessibility (`prefers-reduced-motion: reduce`)**:
  - Automatically disables parallax, looping motion, bounces, and large translations; replaces entrance animations with instant visibility or subtle `< 150 ms` opacity cross-fade; pauses ambient videos and Lottie loops on first frame.
- **Security**: **Zero arbitrary user JavaScript** is ever allowed in animation configs or Lottie expression fields.
