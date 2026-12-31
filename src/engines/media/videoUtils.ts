export type VideoEmbedProvider = "youtube" | "vimeo";

export interface ParsedVideoEmbed {
  provider: VideoEmbedProvider;
  videoId: string;
  embedUrl: string;
  posterUrl?: string;
  requiresInternet: true;
}

export const MAX_DIRECT_VIDEO_BYTES = 20 * 1024 * 1024; // 20 MiB direct video upload cap
export const ALLOWED_DIRECT_VIDEO_MIMES = new Set(["video/mp4", "video/webm"]);

const YT_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const VIMEO_ID_RE = /^\d{5,15}$/;

/**
 * Strictly parses ONLY allowlisted YouTube and Vimeo URLs into privacy-enhanced
 * embed URLs (`youtube-nocookie.com` / `player.vimeo.com`).
 * Blocks all arbitrary domains, javascript:/data: schemes, and malformed IDs.
 */
export function parseAllowlistedVideoEmbed(rawUrl: string): ParsedVideoEmbed | null {
  const trimmed = String(rawUrl || "").trim();
  if (!trimmed || /[\r\n\0<>"]/.test(trimmed)) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;

  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");

  // YouTube variants: youtube.com/watch?v=, youtu.be/, youtube.com/embed/, youtube-nocookie.com/embed/, youtube.com/shorts/
  if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
    let vid = "";
    if (parsed.pathname === "/watch") {
      vid = parsed.searchParams.get("v") || "";
    } else if (parsed.pathname.startsWith("/embed/")) {
      vid = parsed.pathname.slice("/embed/".length).split("/")[0] || "";
    } else if (parsed.pathname.startsWith("/shorts/")) {
      vid = parsed.pathname.slice("/shorts/".length).split("/")[0] || "";
    }
    if (YT_ID_RE.test(vid)) {
      return {
        provider: "youtube",
        videoId: vid,
        embedUrl: `https://www.youtube-nocookie.com/embed/${vid}`,
        posterUrl: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
        requiresInternet: true,
      };
    }
    return null;
  }

  if (host === "youtu.be") {
    const vid = parsed.pathname.replace(/^\/+/, "").split("/")[0] || "";
    if (YT_ID_RE.test(vid)) {
      return {
        provider: "youtube",
        videoId: vid,
        embedUrl: `https://www.youtube-nocookie.com/embed/${vid}`,
        posterUrl: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
        requiresInternet: true,
      };
    }
    return null;
  }

  // Vimeo variants: vimeo.com/<id>, player.vimeo.com/video/<id>
  if (host === "vimeo.com") {
    const segs = parsed.pathname.split("/").filter(Boolean);
    const vid = segs[segs.length - 1] || "";
    if (VIMEO_ID_RE.test(vid)) {
      return {
        provider: "vimeo",
        videoId: vid,
        embedUrl: `https://player.vimeo.com/video/${vid}?dnt=1`,
        requiresInternet: true,
      };
    }
    return null;
  }

  if (host === "player.vimeo.com" && parsed.pathname.startsWith("/video/")) {
    const vid = parsed.pathname.slice("/video/".length).split("/")[0] || "";
    if (VIMEO_ID_RE.test(vid)) {
      return {
        provider: "vimeo",
        videoId: vid,
        embedUrl: `https://player.vimeo.com/video/${vid}?dnt=1`,
        requiresInternet: true,
      };
    }
    return null;
  }

  return null;
}

export function validateDirectVideoFile(
  file: Pick<File, "type" | "name" | "size">
): { ok: true } | { ok: false; message: string } {
  const mime = String(file.type || "").split(";")[0].trim().toLowerCase();
  const ext = String(file.name || "").split(".").pop()?.toLowerCase() || "";
  if (!ALLOWED_DIRECT_VIDEO_MIMES.has(mime) || (ext !== "mp4" && ext !== "webm")) {
    return { ok: false, message: "Only MP4 and WebM direct videos are supported." };
  }
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return { ok: false, message: "Video file appears to be empty." };
  }
  if (file.size > MAX_DIRECT_VIDEO_BYTES) {
    return {
      ok: false,
      message: "Direct video uploads must be 20 MB or smaller. Use a YouTube/Vimeo embed for longer videos.",
    };
  }
  return { ok: true };
}

/**
 * Extracts a lightweight WebP poster frame from a local MP4/WebM File in the browser
 * so direct videos display an instant thumbnail in Edit/Preview/Export.
 * Returns null gracefully if the environment cannot decode the video (e.g., headless jsdom).
 */
export async function extractVideoPosterWebp(
  file: File,
  maxWidth = 960
): Promise<File | null> {
  if (typeof document === "undefined" || typeof URL === "undefined" || !URL.createObjectURL) {
    return null;
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "metadata";
    video.src = objectUrl;

    await new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(() => reject(new Error("Poster decode timeout")), 5000);
      video.onloadeddata = () => {
        window.clearTimeout(timer);
        resolve();
      };
      video.onerror = () => {
        window.clearTimeout(timer);
        reject(new Error("Video decode error"));
      };
    });

    if (video.duration > 0.4) {
      video.currentTime = Math.min(0.5, video.duration / 2);
      await new Promise<void>((resolve) => {
        const timer = window.setTimeout(resolve, 1500);
        video.onseeked = () => {
          window.clearTimeout(timer);
          resolve();
        };
      });
    }

    const vw = video.videoWidth || 640;
    const vh = video.videoHeight || 360;
    const scale = vw > maxWidth ? maxWidth / vw : 1;
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(vw * scale));
    canvas.height = Math.max(1, Math.round(vh * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/webp", 0.8)
    );
    if (!blob || blob.size === 0) return null;
    const baseName = file.name.replace(/\.[^.]+$/, "") || "video";
    return new File([blob], `${baseName}-poster.webp`, { type: "image/webp" });
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
