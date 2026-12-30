/**
 * Format-specific binary file validator for PortForYow Asset Engine.
 * Goes beyond short magic-byte checks by parsing container headers, validating
 * image dimensions (PNG IHDR, JPEG SOF, WebP VP8/VP8L/VP8X, GIF logical screen,
 * AVIF/MP4 ISO-BMFF ftyp brands, WebM EBML DocType), and rejecting SVG/HTML/script
 * payloads and MIME spoofing.
 */

export type AllowedUploadMime =
  | "image/png"
  | "image/jpeg"
  | "image/webp"
  | "image/avif"
  | "image/gif"
  | "video/mp4"
  | "video/webm";

export const ALLOWED_IMAGE_MIMES = new Set<AllowedUploadMime>([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/avif",
  "image/gif",
]);

export const ALLOWED_VIDEO_MIMES = new Set<AllowedUploadMime>(["video/mp4", "video/webm"]);

export interface BinaryValidationResult {
  valid: boolean;
  detectedMime?: AllowedUploadMime;
  width?: number;
  height?: number;
  reason?: string;
}

const MAX_IMAGE_DIM = 16_384;

function asciiSlice(bytes: Uint8Array, start: number, len: number): string {
  if (start < 0 || start + len > bytes.length) return "";
  let out = "";
  for (let i = 0; i < len; i += 1) {
    out += String.fromCharCode(bytes[start + i]);
  }
  return out;
}

function readUint16BE(b: Uint8Array, off: number): number {
  return (b[off] << 8) | b[off + 1];
}

function readUint16LE(b: Uint8Array, off: number): number {
  return b[off] | (b[off + 1] << 8);
}

function readUint32BE(b: Uint8Array, off: number): number {
  return ((b[off] << 24) | (b[off + 1] << 16) | (b[off + 2] << 8) | b[off + 3]) >>> 0;
}

function readUint32LE(b: Uint8Array, off: number): number {
  return (b[off] | (b[off + 1] << 8) | (b[off + 2] << 16) | (b[off + 3] << 24)) >>> 0;
}

function hasDangerousMarkupPrefix(bytes: Uint8Array): boolean {
  const sampleLen = Math.min(bytes.length, 512);
  let text = "";
  for (let i = 0; i < sampleLen; i += 1) {
    const c = bytes[i];
    if (c >= 9 && c <= 126) text += String.fromCharCode(c);
  }
  const lower = text.trimStart().toLowerCase();
  return (
    lower.startsWith("<svg") ||
    lower.startsWith("<?xml") ||
    lower.startsWith("<!doctype html") ||
    lower.startsWith("<html") ||
    lower.startsWith("<script") ||
    lower.includes("<script") ||
    lower.includes("<svg")
  );
}

function validatePng(bytes: Uint8Array): BinaryValidationResult | null {
  if (
    bytes.length < 24 ||
    bytes[0] !== 0x89 ||
    bytes[1] !== 0x50 ||
    bytes[2] !== 0x4e ||
    bytes[3] !== 0x47 ||
    bytes[4] !== 0x0d ||
    bytes[5] !== 0x0a ||
    bytes[6] !== 0x1a ||
    bytes[7] !== 0x0a
  ) {
    return null;
  }
  const ihdrLen = readUint32BE(bytes, 8);
  const chunkType = asciiSlice(bytes, 12, 4);
  if (chunkType !== "IHDR" || ihdrLen !== 13) {
    return { valid: false, reason: "Malformed PNG IHDR chunk" };
  }
  const width = readUint32BE(bytes, 16);
  const height = readUint32BE(bytes, 20);
  if (width < 1 || height < 1 || width > MAX_IMAGE_DIM || height > MAX_IMAGE_DIM) {
    return { valid: false, reason: "PNG dimensions out of allowed bounds" };
  }
  if (bytes.length >= 26) {
    const bitDepth = bytes[24];
    const colorType = bytes[25];
    const validDepths = new Set([1, 2, 4, 8, 16]);
    const validColors = new Set([0, 2, 3, 4, 6]);
    if (!validDepths.has(bitDepth) || !validColors.has(colorType)) {
      return { valid: false, reason: "Invalid PNG IHDR bit depth or color type" };
    }
  }
  return { valid: true, detectedMime: "image/png", width, height };
}

function validateJpeg(bytes: Uint8Array): BinaryValidationResult | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  // Walk JPEG segment markers to locate SOF0..SOF3 and verify real dimensions
  let pos = 2;
  while (pos + 4 <= bytes.length) {
    if (bytes[pos] !== 0xff) {
      return { valid: false, reason: "Malformed JPEG marker stream" };
    }
    while (pos < bytes.length && bytes[pos] === 0xff) pos += 1;
    if (pos >= bytes.length) break;
    const marker = bytes[pos];
    pos += 1;
    if (marker === 0xd9 || marker === 0xda) {
      // End of image or Start of Scan reached before SOF
      break;
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (pos + 2 > bytes.length) break;
    const segLen = readUint16BE(bytes, pos);
    if (segLen < 2) return { valid: false, reason: "Invalid JPEG segment length" };
    const isSof =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);
    if (isSof && pos + 7 <= bytes.length) {
      const height = readUint16BE(bytes, pos + 3);
      const width = readUint16BE(bytes, pos + 5);
      if (width < 1 || height < 1 || width > MAX_IMAGE_DIM || height > MAX_IMAGE_DIM) {
        return { valid: false, reason: "JPEG dimensions out of allowed bounds" };
      }
      return { valid: true, detectedMime: "image/jpeg", width, height };
    }
    pos += segLen;
  }
  // If the first chunk was large EXIF metadata and we only read a prefix range,
  // still accept when valid JPEG APP0/APP1 marker is present at offset 2
  if (bytes[2] === 0xff && (bytes[3] === 0xe0 || bytes[3] === 0xe1 || bytes[3] === 0xdb)) {
    return { valid: true, detectedMime: "image/jpeg" };
  }
  return { valid: false, reason: "JPEG missing valid frame header" };
}

function validateWebp(bytes: Uint8Array): BinaryValidationResult | null {
  if (bytes.length < 16) return null;
  if (asciiSlice(bytes, 0, 4) !== "RIFF" || asciiSlice(bytes, 8, 4) !== "WEBP") return null;
  const riffSize = readUint32LE(bytes, 4);
  if (riffSize < 8) return { valid: false, reason: "Invalid WebP RIFF size" };
  const chunk = asciiSlice(bytes, 12, 4);
  if (chunk === "VP8 " && bytes.length >= 30) {
    // Lossy VP8 bitstream frame tag + start code 9D 01 2A
    if (bytes[23] !== 0x9d || bytes[24] !== 0x01 || bytes[25] !== 0x2a) {
      return { valid: false, reason: "Malformed WebP VP8 start code" };
    }
    const width = readUint16LE(bytes, 26) & 0x3fff;
    const height = readUint16LE(bytes, 28) & 0x3fff;
    if (width < 1 || height < 1 || width > MAX_IMAGE_DIM || height > MAX_IMAGE_DIM) {
      return { valid: false, reason: "WebP dimensions out of bounds" };
    }
    return { valid: true, detectedMime: "image/webp", width, height };
  }
  if (chunk === "VP8L" && bytes.length >= 25) {
    if (bytes[20] !== 0x2f) return { valid: false, reason: "Malformed WebP VP8L signature" };
    const bits = readUint32LE(bytes, 21);
    const width = (bits & 0x3fff) + 1;
    const height = ((bits >> 14) & 0x3fff) + 1;
    return { valid: true, detectedMime: "image/webp", width, height };
  }
  if (chunk === "VP8X" && bytes.length >= 30) {
    const width = 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16));
    const height = 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16));
    if (width < 1 || height < 1 || width > MAX_IMAGE_DIM || height > MAX_IMAGE_DIM) {
      return { valid: false, reason: "WebP VP8X dimensions out of bounds" };
    }
    return { valid: true, detectedMime: "image/webp", width, height };
  }
  return { valid: false, reason: "Unsupported or truncated WebP chunk header" };
}

function validateGif(bytes: Uint8Array): BinaryValidationResult | null {
  if (bytes.length < 10) return null;
  const sig = asciiSlice(bytes, 0, 6);
  if (sig !== "GIF87a" && sig !== "GIF89a") return null;
  const width = readUint16LE(bytes, 6);
  const height = readUint16LE(bytes, 8);
  if (width < 1 || height < 1 || width > MAX_IMAGE_DIM || height > MAX_IMAGE_DIM) {
    return { valid: false, reason: "GIF dimensions out of bounds" };
  }
  return { valid: true, detectedMime: "image/gif", width, height };
}

function validateIsoBmff(bytes: Uint8Array): BinaryValidationResult | null {
  if (bytes.length < 16 || asciiSlice(bytes, 4, 4) !== "ftyp") return null;
  const boxSize = readUint32BE(bytes, 0);
  if (boxSize < 16 || boxSize > 4096) {
    return { valid: false, reason: "Invalid ISO-BMFF ftyp box size" };
  }
  const inspectEnd = Math.min(bytes.length, boxSize);
  const brands = new Set<string>();
  brands.add(asciiSlice(bytes, 8, 4));
  for (let off = 16; off + 4 <= inspectEnd; off += 4) {
    brands.add(asciiSlice(bytes, off, 4));
  }
  if (brands.has("avif") || brands.has("avis")) {
    return { valid: true, detectedMime: "image/avif" };
  }
  const mp4Brands = ["isom", "iso2", "mp41", "mp42", "avc1", "M4V ", "dash", "msnv"];
  if (mp4Brands.some((b) => brands.has(b))) {
    return { valid: true, detectedMime: "video/mp4" };
  }
  return { valid: false, reason: "Unsupported ISO-BMFF container brand" };
}

function validateWebm(bytes: Uint8Array): BinaryValidationResult | null {
  if (
    bytes.length < 16 ||
    bytes[0] !== 0x1a ||
    bytes[1] !== 0x45 ||
    bytes[2] !== 0xdf ||
    bytes[3] !== 0xa3
  ) {
    return null;
  }
  const headerAscii = asciiSlice(bytes, 0, Math.min(bytes.length, 64)).toLowerCase();
  if (!headerAscii.includes("webm")) {
    return { valid: false, reason: "EBML container is not WebM DocType" };
  }
  return { valid: true, detectedMime: "video/webm" };
}

export function normalizeAllowedMime(raw: string): AllowedUploadMime | null {
  const clean = raw.trim().toLowerCase();
  if (clean === "image/jpg") return "image/jpeg";
  if (ALLOWED_IMAGE_MIMES.has(clean as AllowedUploadMime)) return clean as AllowedUploadMime;
  if (ALLOWED_VIDEO_MIMES.has(clean as AllowedUploadMime)) return clean as AllowedUploadMime;
  return null;
}

/**
 * Validates leading object bytes against structural format headers and cross-checks
 * against the claimed MIME type to stop extension/MIME spoofing and polyglot payloads.
 */
export function validateAssetBinary(
  headerBytes: Uint8Array,
  claimedMime: string
): BinaryValidationResult {
  const normalizedClaim = normalizeAllowedMime(claimedMime);
  if (!normalizedClaim) {
    return { valid: false, reason: `Disallowed MIME type: ${claimedMime}` };
  }
  if (!headerBytes || headerBytes.length < 10) {
    return { valid: false, reason: "Uploaded object is empty or truncated" };
  }
  if (hasDangerousMarkupPrefix(headerBytes)) {
    return { valid: false, reason: "Executable markup (SVG/HTML/script) is prohibited" };
  }

  const detectors = [
    validatePng,
    validateJpeg,
    validateWebp,
    validateGif,
    validateIsoBmff,
    validateWebm,
  ];

  for (const detect of detectors) {
    const res = detect(headerBytes);
    if (res) {
      if (!res.valid) return res;
      if (res.detectedMime !== normalizedClaim) {
        return {
          valid: false,
          reason: `MIME mismatch: claimed ${normalizedClaim}, detected ${res.detectedMime}`,
        };
      }
      return res;
    }
  }

  return { valid: false, reason: "Unrecognized or invalid binary format header" };
}
