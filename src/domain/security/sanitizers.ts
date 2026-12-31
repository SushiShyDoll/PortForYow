/**
 * Pure, DOM-free security sanitizers shared across canvas rendering,
 * standalone HTML/CSS export, file upload validation, and Worker APIs.
 */

export function escapeHtml(str: unknown): string {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Sanitizes DOM `id` and `[data-el-id]` / `[data-sec-id]` identifiers for safe
 * interpolation into HTML attributes and CSS attribute selectors.
 */
export function sanitizeDomId(raw: unknown, fallback = "pf_node"): string {
  const cleaned = String(raw ?? "")
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .slice(0, 128);
  return cleaned || fallback;
}

const SAFE_RASTER_DATA_URI_RE =
  /^data:image\/(?:png|jpeg|jpg|webp|avif|gif);base64,[A-Za-z0-9+/=\s]+$/i;

/**
 * Validates and sanitizes an image URL for `<img src="...">` rendering and export.
 * Allows https://, http://, local relative /assets/... or ./assets/..., and safe raster
 * data:image/(png|jpeg|webp|avif|gif);base64,... URIs.
 * Explicitly blocks javascript:, vbscript:, data:text/html, data:image/svg+xml, and quotes.
 */
export function sanitizeImageUrl(raw: unknown): string {
  const s = String(raw ?? "").trim();
  if (!s) return "";
  // Reject control chars, newlines, quotes, or angle brackets that could break attributes
  if (/[\r\n\0<>"]/.test(s)) return "";

  if (SAFE_RASTER_DATA_URI_RE.test(s)) {
    return s;
  }
  if (/^(?:\/assets\/|\.\/assets\/)[A-Za-z0-9._/-]+$/.test(s)) {
    return s;
  }
  try {
    const parsed = new URL(s);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.href;
    }
  } catch {
    // Reject invalid URLs
  }
  return "";
}

/**
 * Validates and sanitizes link URLs for `<a href="...">` rendering and export.
 * Allows https:, http:, mailto:, tel:, safe #anchors, and safe relative /paths.
 * Blocks javascript:, vbscript:, data:, and protocol-relative //phishing URLs.
 */
export function sanitizeHref(raw: unknown, fallback = "#"): string {
  const s = String(raw ?? "").trim();
  if (!s) return fallback;
  if (/[\r\n\0<>"]/.test(s)) return fallback;

  if (s.startsWith("#")) {
    return /^#[A-Za-z0-9_-]*$/.test(s) ? s : fallback;
  }
  if (s.startsWith("/") && !s.startsWith("//")) {
    return /^\/[A-Za-z0-9._~:/?#[\]@!$&'()*+,;=%-]*$/.test(s) ? s : fallback;
  }
  try {
    const parsed = new URL(s);
    if (
      parsed.protocol === "https:" ||
      parsed.protocol === "http:" ||
      parsed.protocol === "mailto:" ||
      parsed.protocol === "tel:"
    ) {
      return parsed.href;
    }
  } catch {
    // Reject invalid schemes
  }
  return fallback;
}

/**
 * Sanitizes an arbitrary CSS property value before emitting into a `<style>` block.
 * Prevents `</style>` tag breakout, rule injection (`{`, `}`, `;`), `expression()`,
 * `@import`, and `url(javascript:...)`.
 */
export function sanitizeCssValue(raw: unknown, fallback = ""): string {
  const s = String(raw ?? "").trim();
  if (!s) return fallback;
  if (
    /<\/?style/i.test(s) ||
    /[{};<>]/.test(s) ||
    /expression\s*\(/i.test(s) ||
    /@import/i.test(s) ||
    /url\s*\(\s*['"]?\s*(?:javascript|vbscript|data\s*:\s*text\/html)/i.test(s) ||
    /[\r\n\0]/.test(s)
  ) {
    return fallback;
  }
  return s;
}

/**
 * Validates a CSS color or gradient token cleanly.
 */
export function sanitizeCssColor(raw: unknown, fallback = ""): string {
  const safe = sanitizeCssValue(raw, "");
  if (!safe) return fallback;
  if (
    /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(safe) ||
    /^(?:transparent|inherit|currentColor)$/i.test(safe) ||
    /^(?:rgb|rgba|hsl|hsla)\([0-9.,%\s/+-]+\)$/i.test(safe) ||
    /^(?:linear|radial|conic)-gradient\([A-Za-z0-9#.,%\s()+-]+\)$/i.test(safe) ||
    /^var\(--pf-[a-z0-9-]+\)$/i.test(safe)
  ) {
    return safe;
  }
  return fallback;
}

/**
 * Allowed raster image MIME types for user uploads in MVP.
 * Raw SVG (`image/svg+xml`) is intentionally excluded to prevent stored SVG XSS.
 */
export const ALLOWED_UPLOAD_IMAGE_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/avif",
  "image/gif",
]);

export function isAllowedUploadImageFile(mimeType: string, fileName = ""): boolean {
  const cleanMime = mimeType.trim().toLowerCase();
  const cleanName = fileName.trim().toLowerCase();
  if (cleanMime === "image/svg+xml" || cleanName.endsWith(".svg") || cleanName.endsWith(".svgz")) {
    return false;
  }
  return ALLOWED_UPLOAD_IMAGE_MIMES.has(cleanMime);
}
