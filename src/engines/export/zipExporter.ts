import { strToU8, zip, type AsyncZippable } from "fflate";
import { ALLOWED_UPLOAD_IMAGE_MIMES, escapeHtml } from "@/domain/security/sanitizers";
import {
  buildFontLicenseNotice,
  collectUsedFontFamilies,
  fetchOfflineFontsForZip,
} from "@/engines/export/fontCatalog";
import { buildStandaloneParts } from "@/engines/export/standaloneExporter";
import { refreshSignedAssetUrls, type AssetClientDeps } from "@/services/assets/assetClient";
import {
  assetUrlCache,
  collectAssetIdsFromValue,
  extractAssetId,
} from "@/services/assets/assetResolver";
import { slugifyHandle } from "@/services/supabase/auth";
import type { EditorDocumentSnapshot } from "@/types/editor";

const ALLOWED_ZIP_MEDIA_MIMES = new Set<string>([
  ...ALLOWED_UPLOAD_IMAGE_MIMES,
  "video/mp4",
  "video/webm",
]);

const MAX_ZIP_MEDIA_TOTAL_BYTES = 50 * 1024 * 1024; // 50 MiB total offline ZIP safeguard
const MAX_SINGLE_ASSET_WARN_BYTES = 10 * 1024 * 1024; // 10 MiB per-file warning threshold

export interface ExportPreflightReport {
  privateAssetIds: string[];
  inlineDataUriCount: number;
  externalUrlCount: number;
  externalVideoEmbedCount: number;
  estimatedInlineBytes: number;
  warnings: string[];
  requiresConfirmation: boolean;
}

export interface ZipExportProgress {
  phase: "preflight" | "media" | "fonts" | "compress" | "done";
  percent: number;
  detail: string;
}

export interface ZipExportResult {
  zipBytes: Uint8Array;
  filename: string;
  fileList: string[];
  deduplicatedCount: number;
  failedAssetIds: string[];
  oversizedAssetIds: string[];
  warnings: string[];
  totalMediaBytes: number;
  fontsPackagedOffline: boolean;
}

function mimeToExt(mime: string): string {
  const clean = mime.split(";")[0].trim().toLowerCase();
  const map: Record<string, string> = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/webp": "webp",
    "image/avif": "avif",
    "image/gif": "gif",
    "video/mp4": "mp4",
    "video/webm": "webm",
  };
  return map[clean] || "bin";
}

function fnv1aHex(bytes: Uint8Array): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < bytes.length; i++) {
    h ^= bytes[i];
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

function decodeDataUri(uri: string): { mime: string; bytes: Uint8Array } | null {
  const match = uri.match(/^data:([a-z0-9.+-]+\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!match) return null;
  const mime = match[1].toLowerCase();
  if (!ALLOWED_ZIP_MEDIA_MIMES.has(mime)) return null;
  const binStr = atob(match[2].replace(/\s+/g, ""));
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) {
    bytes[i] = binStr.charCodeAt(i);
  }
  return { mime, bytes };
}

/**
 * Inspects a portfolio snapshot before export so users are always warned about
 * missing/inaccessible assets, large embedded Base64 blobs, or online-only embeds.
 */
export function preflightExportAssets(snapshot: EditorDocumentSnapshot): ExportPreflightReport {
  const privateAssetIds = Array.from(collectAssetIdsFromValue(snapshot));
  let inlineDataUriCount = 0;
  let externalUrlCount = 0;
  let externalVideoEmbedCount = 0;
  let estimatedInlineBytes = 0;

  const visit = (val: unknown) => {
    if (typeof val === "string") {
      if (/^data:(image|video)\//i.test(val)) {
        inlineDataUriCount++;
        const commaIdx = val.indexOf(",");
        if (commaIdx > 0) {
          estimatedInlineBytes += Math.floor(((val.length - commaIdx - 1) * 3) / 4);
        }
      } else if (/^https?:\/\//i.test(val)) {
        if (/youtube-nocookie\.com\/embed|player\.vimeo\.com\/video/i.test(val)) {
          externalVideoEmbedCount++;
        } else if (/\.(png|jpe?g|webp|avif|gif|mp4|webm)(\?|$)|images\.unsplash\.com/i.test(val)) {
          externalUrlCount++;
        }
      }
      return;
    }
    if (Array.isArray(val)) {
      for (const item of val) visit(item);
      return;
    }
    if (val && typeof val === "object") {
      for (const v of Object.values(val as Record<string, unknown>)) visit(v);
    }
  };

  visit(snapshot.sections);
  visit(snapshot.freeElements);
  visit(snapshot.sidebarData);

  const warnings: string[] = [];
  if (estimatedInlineBytes > 10 * 1024 * 1024) {
    warnings.push(
      `Large embedded media detected (~${(estimatedInlineBytes / (1024 * 1024)).toFixed(1)} MB). Offline ZIP export will deduplicate and extract media files out of index.html.`
    );
  }
  if (externalVideoEmbedCount > 0) {
    warnings.push(
      `${externalVideoEmbedCount} external YouTube/Vimeo embed(s) require an active internet connection to play.`
    );
  }
  if (externalUrlCount > 0) {
    warnings.push(
      `${externalUrlCount} external image URL(s) are loaded from remote hosts and require internet access when viewed.`
    );
  }

  return {
    privateAssetIds,
    inlineDataUriCount,
    externalUrlCount,
    externalVideoEmbedCount,
    estimatedInlineBytes,
    warnings,
    requiresConfirmation: estimatedInlineBytes > 15 * 1024 * 1024 || externalVideoEmbedCount > 0,
  };
}

function deepRewriteMediaRefs(
  value: unknown,
  assetIdToRelPath: Map<string, string>,
  dataUriToRelPath: Map<string, string>
): unknown {
  if (typeof value === "string") {
    const assetId = extractAssetId(value);
    if (assetId) {
      return assetIdToRelPath.get(assetId) ?? "";
    }
    const mappedData = dataUriToRelPath.get(value);
    if (mappedData) return mappedData;
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => deepRewriteMediaRefs(item, assetIdToRelPath, dataUriToRelPath));
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = deepRewriteMediaRefs(v, assetIdToRelPath, dataUriToRelPath);
    }
    return out;
  }
  return value;
}

function collectDataUris(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") {
    if (/^data:(image|video)\//i.test(value)) out.push(value);
    return out;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectDataUris(item, out);
  } else if (value && typeof value === "object") {
    for (const v of Object.values(value as Record<string, unknown>)) collectDataUris(v, out);
  }
  return out;
}

/**
 * Builds an offline-ready static portfolio ZIP bundle using async fflate compression.
 * Compatible with BOTH direct `file:///.../index.html` browsing and any static web host.
 * Deduplicates media by asset ID and content hash, packages filtered licensed fonts
 * with license notices, and reports all missing/oversized asset warnings explicitly.
 */
export async function buildOfflineZipBundle(
  snapshot: EditorDocumentSnapshot,
  opts: {
    packageOfflineFonts?: boolean;
    onProgress?: (p: ZipExportProgress) => void;
    deps?: AssetClientDeps;
  } = {}
): Promise<ZipExportResult> {
  const report = (phase: ZipExportProgress["phase"], percent: number, detail: string) => {
    opts.onProgress?.({ phase, percent, detail });
  };

  report("preflight", 5, "Scanning portfolio assets and fonts...");
  const preflight = preflightExportAssets(snapshot);
  const warnings: string[] = [...preflight.warnings];
  const failedAssetIds: string[] = [];
  const oversizedAssetIds: string[] = [];

  const zipFiles: AsyncZippable = {};
  const assetIdToRelPath = new Map<string, string>();
  const dataUriToRelPath = new Map<string, string>();
  const contentHashToRelPath = new Map<string, string>();
  let deduplicatedCount = 0;
  let totalMediaBytes = 0;

  const fetchFn = opts.deps?.fetchImpl ?? fetch;

  // 1. Fetch & deduplicate private pf-asset://<uuid> media (images + direct R2 videos)
  if (preflight.privateAssetIds.length > 0) {
    report("media", 15, `Resolving ${preflight.privateAssetIds.length} managed asset(s)...`);
    await refreshSignedAssetUrls(preflight.privateAssetIds, false, opts.deps);

    for (let i = 0; i < preflight.privateAssetIds.length; i++) {
      const id = preflight.privateAssetIds[i];
      const pct = 15 + Math.round(((i + 1) / preflight.privateAssetIds.length) * 35);
      report("media", pct, `Packaging managed asset ${i + 1}/${preflight.privateAssetIds.length}...`);

      const signedUrl = assetUrlCache.getUsableUrl(id);
      if (!signedUrl) {
        failedAssetIds.push(id);
        warnings.push(`Managed asset ${id.slice(0, 8)} could not be resolved (missing or unauthorized).`);
        continue;
      }

      try {
        const res = await fetchFn(signedUrl);
        if (!res.ok) {
          failedAssetIds.push(id);
          warnings.push(`Managed asset ${id.slice(0, 8)} failed to download (HTTP ${res.status}).`);
          continue;
        }
        const rawMime = (res.headers.get("content-type") || "image/png").split(";")[0].trim().toLowerCase();
        if (!ALLOWED_ZIP_MEDIA_MIMES.has(rawMime)) {
          failedAssetIds.push(id);
          warnings.push(`Managed asset ${id.slice(0, 8)} has unsupported export MIME type (${rawMime}).`);
          continue;
        }
        const bytes = new Uint8Array(await res.arrayBuffer());
        if (bytes.byteLength === 0) {
          failedAssetIds.push(id);
          continue;
        }
        if (bytes.byteLength > MAX_SINGLE_ASSET_WARN_BYTES) {
          warnings.push(
            `Asset ${id.slice(0, 8)} is large (${(bytes.byteLength / (1024 * 1024)).toFixed(1)} MB).`
          );
        }
        if (totalMediaBytes + bytes.byteLength > MAX_ZIP_MEDIA_TOTAL_BYTES) {
          oversizedAssetIds.push(id);
          warnings.push(
            `Asset ${id.slice(0, 8)} exceeded the 50 MB offline ZIP budget and was not packaged.`
          );
          continue;
        }

        const contentKey = `${rawMime}:${bytes.byteLength}:${fnv1aHex(bytes)}`;
        const existingRel = contentHashToRelPath.get(contentKey);
        if (existingRel) {
          assetIdToRelPath.set(id, existingRel);
          deduplicatedCount++;
          continue;
        }

        const ext = mimeToExt(rawMime);
        const zipPath = `assets/asset-${id.slice(0, 12)}.${ext}`;
        const relPath = `./${zipPath}`;
        // Store already-compressed binary media at level 0 for speed
        zipFiles[zipPath] = [bytes, { level: 0 }];
        contentHashToRelPath.set(contentKey, relPath);
        assetIdToRelPath.set(id, relPath);
        totalMediaBytes += bytes.byteLength;
      } catch {
        failedAssetIds.push(id);
        warnings.push(`Network error while downloading managed asset ${id.slice(0, 8)}.`);
      }
    }
  }

  // 2. Extract & deduplicate inline data:image/* and data:video/* Base64 URIs into ./assets/
  const rawDataUris = collectDataUris(snapshot);
  for (const uri of rawDataUris) {
    if (dataUriToRelPath.has(uri)) {
      deduplicatedCount++;
      continue;
    }
    const decoded = decodeDataUri(uri);
    if (!decoded || decoded.bytes.byteLength === 0) continue;

    const hash = fnv1aHex(decoded.bytes);
    const contentKey = `${decoded.mime}:${decoded.bytes.byteLength}:${hash}`;
    const existingRel = contentHashToRelPath.get(contentKey);
    if (existingRel) {
      dataUriToRelPath.set(uri, existingRel);
      deduplicatedCount++;
      continue;
    }

    if (totalMediaBytes + decoded.bytes.byteLength > MAX_ZIP_MEDIA_TOTAL_BYTES) {
      warnings.push("An embedded media item exceeded the 50 MB offline ZIP budget and was left inline.");
      continue;
    }

    const ext = mimeToExt(decoded.mime);
    const zipPath = `assets/media-${hash}-${decoded.bytes.byteLength}.${ext}`;
    const relPath = `./${zipPath}`;
    zipFiles[zipPath] = [decoded.bytes, { level: 0 }];
    contentHashToRelPath.set(contentKey, relPath);
    dataUriToRelPath.set(uri, relPath);
    totalMediaBytes += decoded.bytes.byteLength;
  }

  // 3. Filter & optionally package licensed offline fonts
  const usedFonts = collectUsedFontFamilies(snapshot);
  let fontFaceCss = "";
  let fontsPackagedOffline = false;
  if (opts.packageOfflineFonts !== false) {
    report("fonts", 62, `Packaging ${usedFonts.length} licensed font famil${usedFonts.length === 1 ? "y" : "ies"}...`);
    const fontBundle = await fetchOfflineFontsForZip(usedFonts, fetchFn);
    fontFaceCss = fontBundle.fontFaceCss;
    fontsPackagedOffline = fontBundle.packagedOffline;
    warnings.push(...fontBundle.warnings);
    for (const [fontPath, fontBytes] of Object.entries(fontBundle.files)) {
      zipFiles[fontPath] = [fontBytes, { level: 0 }];
    }
  }

  // 4. Rewrite cloned snapshot media refs to relative ./assets/* paths and render shared HTML/CSS/JS
  const rewrittenSnapshot = deepRewriteMediaRefs(
    snapshot,
    assetIdToRelPath,
    dataUriToRelPath
  ) as EditorDocumentSnapshot;

  const parts = buildStandaloneParts(rewrittenSnapshot, fontFaceCss);
  const onlineFontFallbackTag =
    !fontsPackagedOffline && parts.googleFontsUrl
      ? `  <link rel="preconnect" href="https://fonts.googleapis.com" />\n  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />\n  <link href="${parts.googleFontsUrl}" rel="stylesheet" />\n`
      : "";

  const indexHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(rewrittenSnapshot.title || "Portfolio")}</title>
${onlineFontFallbackTag}  <link rel="stylesheet" href="./styles.css" />
</head>
<body>
  <div ${parts.canvasAttrs}>
    ${parts.bodyInnerHtml}
    ${parts.freeHtml}
  </div>
  <script src="./runtime.js"></script>
</body>
</html>`;

  const licenseTxt = buildFontLicenseNotice(usedFonts, fontsPackagedOffline);
  const readmeTxt = [
    `${rewrittenSnapshot.title || "PortForYow Portfolio"} — Offline Static Export`,
    "================================================================",
    "",
    "How to view locally:",
    "  1. Unzip this archive to any folder.",
    "  2. Double-click index.html (works directly via file:// with zero build step).",
    "",
    "How to host online for free:",
    "  Upload the extracted folder to GitHub Pages, Cloudflare Pages, Netlify Drop, or any static host.",
    "",
    "Included files:",
    "  - index.html         Standalone portfolio page (relative paths)",
    "  - styles.css         Portfolio runtime stylesheet + theme & layout overrides",
    "  - runtime.js         Zero-dependency interactive widgets (tabs, FAQ, filters, theme toggle)",
    "  - assets/            Deduplicated portfolio media & packaged fonts",
    "  - ASSETS_LICENSE.txt Font & asset license attributions",
  ].join("\n");

  zipFiles["index.html"] = [strToU8(indexHtml), { level: 6 }];
  zipFiles["styles.css"] = [strToU8(parts.cssText), { level: 6 }];
  zipFiles["runtime.js"] = [strToU8(parts.runtimeJs), { level: 6 }];
  zipFiles["ASSETS_LICENSE.txt"] = [strToU8(licenseTxt), { level: 6 }];
  zipFiles["README.txt"] = [strToU8(readmeTxt), { level: 6 }];

  report("compress", 82, "Compressing static ZIP archive asynchronously...");
  const zipBytes = await new Promise<Uint8Array>((resolve, reject) => {
    zip(zipFiles, (err, data) => {
      if (err) reject(err);
      else resolve(data);
    });
  });

  const slug = slugifyHandle(snapshot.handle || snapshot.title, "portfolio");
  const filename = `${slug}-portfolio.zip`;
  report("done", 100, `Ready (${(zipBytes.byteLength / 1024).toFixed(1)} KB)`);

  return {
    zipBytes,
    filename,
    fileList: Object.keys(zipFiles).sort(),
    deduplicatedCount,
    failedAssetIds,
    oversizedAssetIds,
    warnings,
    totalMediaBytes,
    fontsPackagedOffline,
  };
}

export function triggerBinaryDownload(bytes: Uint8Array, filename: string, mime: string): void {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
