/**
 * Authoritative server-side object key generation and prefix enforcement.
 * Clients NEVER specify object keys or user UUID paths.
 */

export type PlatformAssetPrefixCategory =
  | "images"
  | "icons"
  | "backgrounds"
  | "motion"
  | "videos";

export type UserAssetCategory = "image" | "video" | "generated" | "thumbnail";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const PLATFORM_PREFIXES: Record<PlatformAssetPrefixCategory, string> = {
  images: "platform/images/",
  icons: "platform/icons/",
  backgrounds: "platform/backgrounds/",
  motion: "platform/motion/",
  videos: "platform/videos/",
};

const USER_CATEGORY_FOLDER: Record<UserAssetCategory, string> = {
  image: "images",
  video: "videos",
  generated: "generated",
  thumbnail: "thumbnails",
};

const MIME_TO_EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
  "video/mp4": "mp4",
  "video/webm": "webm",
};

export function assertSafeUuid(raw: string, label: string): string {
  const clean = raw.trim().toLowerCase();
  if (!UUID_RE.test(clean)) {
    throw new Error(`Invalid ${label} UUID`);
  }
  return clean;
}

export function extensionForMime(mimeType: string): string | null {
  return MIME_TO_EXT[mimeType.trim().toLowerCase()] ?? null;
}

/**
 * Generates a single-use temporary upload key under `users/{userId}/temporary/`.
 * Presigned PUT URLs are ONLY ever issued for temporary keys, never immutable final keys.
 */
export function buildUserTempUploadKey(userId: string, uploadToken: string, mimeType: string): string {
  const safeUser = assertSafeUuid(userId, "userId");
  const safeToken = assertSafeUuid(uploadToken, "uploadToken");
  const ext = extensionForMime(mimeType);
  if (!ext) throw new Error(`Unsupported MIME type for upload key: ${mimeType}`);
  return `users/${safeUser}/temporary/${safeToken}.${ext}`;
}

/**
 * Generates the immutable finalized asset key under `users/{userId}/{category}/`.
 */
export function buildUserFinalAssetKey(
  userId: string,
  category: UserAssetCategory,
  assetId: string,
  mimeType: string
): string {
  const safeUser = assertSafeUuid(userId, "userId");
  const safeAsset = assertSafeUuid(assetId, "assetId");
  const folder = USER_CATEGORY_FOLDER[category];
  if (!folder) throw new Error(`Unsupported user asset category: ${category}`);
  const ext = extensionForMime(mimeType);
  if (!ext) throw new Error(`Unsupported MIME type for final key: ${mimeType}`);
  return `users/${safeUser}/${folder}/${safeAsset}.${ext}`;
}

/**
 * Generates a curated platform asset key under `platform/{category}/`.
 */
export function buildPlatformAssetKey(
  category: PlatformAssetPrefixCategory,
  assetId: string,
  ext: string
): string {
  const safeAsset = assertSafeUuid(assetId, "assetId");
  const safeExt = ext.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!safeExt) throw new Error("Invalid extension");
  return `${PLATFORM_PREFIXES[category]}${safeAsset}.${safeExt}`;
}

/**
 * Validates that an object key strictly belongs to the given user or platform scope
 * and contains zero path-traversal segments.
 */
export function isObjectKeyAuthorizedForUser(
  objectKey: string,
  scope: "user" | "platform",
  userId: string | null
): boolean {
  if (!objectKey || objectKey.includes("..") || objectKey.includes("\\") || objectKey.startsWith("/")) {
    return false;
  }
  if (scope === "platform") {
    return Object.values(PLATFORM_PREFIXES).some((prefix) => objectKey.startsWith(prefix));
  }
  if (!userId || !UUID_RE.test(userId)) return false;
  const normalizedUser = userId.toLowerCase();
  const allowedPrefixes = [
    `users/${normalizedUser}/images/`,
    `users/${normalizedUser}/videos/`,
    `users/${normalizedUser}/generated/`,
    `users/${normalizedUser}/thumbnails/`,
    `users/${normalizedUser}/temporary/`,
  ];
  return allowedPrefixes.some((p) => objectKey.startsWith(p));
}

/**
 * Sanitizes client-supplied filenames for metadata display only (never used in object keys).
 */
export function sanitizeOriginalFilename(raw: string): string {
  const base = String(raw || "untitled")
    .split(/[/\\]/)
    .pop() || "untitled";
  const cleaned = base
    .replace(/[\r\n\0<>:"|?*]+/g, "_")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 180);
  return cleaned || "untitled";
}
