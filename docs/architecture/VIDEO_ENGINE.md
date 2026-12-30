# PortForYow — Hybrid Video Management Engine V2.0

**Status:** Proposed Target Architecture (Pending Owner Approval)
**Current Baseline:** Video components are **Missing** from the repository (`cornerEngine.ts:541` anticipates `<video>` tag capability, but no video section, free element, embed parser, or R2 video upload exists yet).

---

## 1. Hybrid Video Strategy

PortForYow supports **three complementary video sources** behind one unified `VideoComponent` interface so creators can showcase reels, product demos, and ambient loops without incurring heavy video-transcoding bills at MVP:

| Source Type | Best Use Cases | Storage Cost to SWI | Key Constraints |
| :--- | :--- | :--- | :--- |
| **1. Approved External Embeds (YouTube, Vimeo)** | Long-form case studies, showreels, 4K demos, talks (>20 MB) | `$0` (hosted & adaptive-bitrate streamed by provider) | Subject to provider branding, iframe sandbox, privacy (`youtube-nocookie.com`), requires internet for offline export |
| **2. Direct R2 Video Uploads** | Short UI demos, hero ambient loops, motion reels (`<= 20 MB`, MP4 H.264/AAC or WebM VP9/Opus) | Counts against user's 50 MB R2 quota; `$0` egress | **R2 is object storage, NOT a transcoding service** — MVP accepts already browser-optimized files only |
| **3. Compatible External Video URLs** | Self-hosted CDN MP4/WebM links (e.g., user's own S3/Cloudflare/Mux URL) | `$0` | Strict HTTPS + safe URL validation; CORS/availability controlled by external host; no server proxying |

---

## 2. Unified Video Component Schema

```ts
export type VideoSource =
  | {
      kind: "embed";
      provider: "youtube" | "vimeo";
      videoId: string;           // Strictly validated regex ID — NEVER raw user <iframe> HTML!
      startSeconds?: number;
      privacyEnhanced: true;     // Always uses youtube-nocookie.com / dnt=1
    }
  | {
      kind: "r2_asset";
      assetId: string;           // References public.assets (category = "video")
      mimeType: "video/mp4" | "video/webm";
    }
  | {
      kind: "external_url";
      url: string;               // Strictly validated https:// URL ending/serving mp4/webm
      mimeType?: "video/mp4" | "video/webm";
    };

export interface VideoComponentProps {
  source: VideoSource;
  posterAssetId?: string;        // Optional custom poster frame stored in R2 thumbnails/
  aspectRatio: "16/9" | "4/3" | "1/1" | "9/16" | "21/9" | "auto";
  controls: boolean;             // Default true for content videos; false allowed only when muted + loop
  autoplay: boolean;             // Enforces muted=true & playsInline=true when enabled
  loop: boolean;
  muted: boolean;
  preload: "none" | "metadata";  // Never "auto" by default to protect bandwidth & performance
  captionTrackAssetId?: string;  // Future WebVTT captions for accessibility
  title: string;                 // Required accessible label / iframe title
}
```

---

## 3. Playback, Performance, Accessibility & Privacy Architecture

1. **Zero Raw Iframe HTML**: Users paste a standard YouTube or Vimeo link (`https://youtu.be/...`, `https://vimeo.com/...`). The domain parser extracts only the canonical `provider` + alphanumeric `videoId` and renders a strictly constructed `<iframe sandbox="allow-scripts allow-same-origin allow-presentation" referrerpolicy="strict-origin-when-cross-origin" loading="lazy" />` using `https://www.youtube-nocookie.com/embed/{id}` or `https://player.vimeo.com/video/{id}?dnt=1`.
2. **Facade / Lazy Loading**: In published and exported portfolios, external embeds render a lightweight **click-to-load poster facade** by default (avoiding 500 KB–1 MB of third-party YouTube/Vimeo scripts on initial page paint) until scrolled near viewport or clicked.
3. **HTTP Byte-Range Requests (`206 Partial Content`)**: Cloudflare R2 natively supports HTTP `Range` requests on both presigned GET URLs and Worker/CDN endpoints, allowing `<video>` scrubbing and instant first-frame playback without downloading the entire 20 MB file upfront.
4. **Editor vs. Preview Gating**: In Studio **Edit** mode, `<video>` and embed facades render paused with a clean click-capture overlay so clicking selects, drags, resizes, or rounds corners (reusing `CornersConfig`!) without accidentally starting playback. Playback activates in **Preview**, **Published**, and **Exported** modes.
5. **Browser Autoplay & Mobile Compliance**:
   - Any video with `autoplay: true` automatically enforces `muted`, `playsInline`, and `disableRemotePlayback` to satisfy iOS Safari and Chrome autoplay policies.
   - In `prefers-reduced-motion: reduce`, autoplay is automatically paused on load and a static poster (or first frame) + manual play button is displayed.
6. **Accessibility**: Mandatory descriptive `title`/`aria-label`, keyboard-focusable controls, clear contrast on custom play overlays, and optional WebVTT captions track support.
7. **Direct Upload Validation (MVP)**:
   - Allowed MIME types: `video/mp4` (H.264 + AAC strongly recommended) and `video/webm` (VP9/AV1 + Opus).
   - Hard size cap: **20 MB** per file (configurable), subject to user's **50 MB** total quota.
   - Client-side pre-flight probe (loading into an off-DOM `<video>` via `URL.createObjectURL(file)`) validates browser decodability, captures `width`, `height`, `durationSec`, and extracts a lightweight **WebP poster thumbnail** (`users/{userId}/thumbnails/{id}.webp`) before uploading to R2!

---

## 4. Export Compatibility Matrix

| Video Source | ZIP Export (Offline Bundle) | Single-File HTML Export | Behavior Offline |
| :--- | :--- | :--- | :--- |
| **R2 Direct Video (`<= 20 MB`)** | Bundled into `./assets/{assetId}.mp4` + `./assets/{poster}.webp` | Links to public CDN URL (never Base64-inlined into HTML!) | Fully offline in ZIP; requires network in single HTML |
| **YouTube / Vimeo Embed** | Renders privacy-enhanced embed iframe + poster fallback | Same | Requires internet; displays clean fallback card with external link when offline |
| **External Video URL** | Preserves validated `https://` `<video src>` | Same | Requires internet & host availability |

---

## 5. Future Video Compression & Transcoding Options Evaluation

**Do NOT deploy paid transcoding infrastructure during MVP.** When user demand justifies automatic optimization or larger video uploads (>20 MB), evaluate these four paths:

| Option | Processing Cost | Browser / Mobile Impact | Security & Reliability | Architectural Verdict |
| :--- | :--- | :--- | :--- | :--- |
| **Client-side WebCodecs API** | `$0` server cost | Fast hardware-accelerated encoding on modern Chrome/Edge/Safari 16.4+; inconsistent codec coverage on older Android/Firefox | Zero server attack surface; runs in browser sandbox | **Best Phase 4–5 optional pre-upload optimizer** (progressive enhancement with fallback) |
| **Client-side FFmpeg.wasm** | `$0` server cost | Requires `~25–30 MB` WASM download + `Cross-Origin-Opener-Policy` / `Cross-Origin-Embedder-Policy` headers (which break third-party YouTube/Vimeo iframes & Unsplash images!); very slow & memory-heavy on mobile | Client sandboxed | **Not recommended** due to COOP/COEP incompatibility with embeds & poor mobile UX |
| **Self-Hosted Server FFmpeg Worker** | Compute-heavy (`$20–$100+/mo` dedicated container/queue; exceeds serverless CPU limits) | Zero browser burden; reliable H.264 + HLS output | High security surface (FFmpeg CVEs on untrusted video inputs require strict ephemeral container sandboxing) | **Premature for MVP**; only viable at >50K users with Pro subscriptions |
| **Managed Video Service (Cloudflare Stream / Mux)** | Cloudflare Stream: `$5 / 1,000 min stored` + `$1 / 1,000 min delivered` (paid add-on) | Instant adaptive HLS/DASH bitrate streaming, thumbnails, mobile perfection | High security; zero FFmpeg maintenance; pairs natively with Cloudflare ecosystem | **Recommended Paid Pro-Tier Upgrade** once video usage monetizes (requires owner approval) |
