#!/usr/bin/env node
/**
 * PortForYow — Platform Asset Seeding Utility (Dry-Run By Default)
 *
 * Validates a manifest of license-verified SWI platform assets (`platform/<category>/*`)
 * before uploading to staging R2 and registering `scope = 'platform'` rows in Supabase.
 *
 * Safety Guardrails:
 *   - Runs in `--dry-run` mode by default (ZERO R2 or DB writes).
 *   - Refuses to target the production `portforyow` bucket unless explicitly overridden by owner.
 *   - Enforces <= 1 MiB target size per image/icon/background asset and required `license_meta`.
 *
 * Usage:
 *   node scripts/seed-platform-assets.mjs --manifest path/to/manifest.json [--dry-run]
 */
import fs from "node:fs";
import path from "node:path";

const ALLOWED_CATEGORIES = new Set(["images", "icons", "backgrounds", "motion", "videos"]);
const ALLOWED_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/avif",
  "image/gif",
  "video/mp4",
  "video/webm",
]);
const MAX_DEFAULT_ASSET_BYTES = 1024 * 1024; // 1 MiB target for platform assets
const MAX_VIDEO_ASSET_BYTES = 5 * 1024 * 1024; // 5 MiB cap for platform ambient loops

export function validatePlatformSeedEntry(entry, baseDir) {
  const errors = [];
  if (!entry || typeof entry !== "object") {
    return { ok: false, errors: ["Entry must be a JSON object."] };
  }
  const { file, category, slug, mimeType, licenseMeta } = entry;
  if (!ALLOWED_CATEGORIES.has(category)) {
    errors.push(`Invalid category "${category}" (allowed: ${Array.from(ALLOWED_CATEGORIES).join(", ")}).`);
  }
  if (!ALLOWED_MIMES.has(mimeType)) {
    errors.push(`Unsupported MIME type "${mimeType}".`);
  }
  if (!slug || !/^[a-z0-9][a-z0-9-_]{1,63}$/.test(slug)) {
    errors.push(`Invalid slug "${slug}" (use lowercase alphanumeric, hyphens, underscores).`);
  }
  if (!licenseMeta || typeof licenseMeta !== "object" || !licenseMeta.license || !licenseMeta.attribution) {
    errors.push("Missing required licenseMeta.license and licenseMeta.attribution.");
  }

  let sizeBytes = Number(entry.sizeBytes || 0);
  if (file && baseDir) {
    const abs = path.resolve(baseDir, file);
    if (!fs.existsSync(abs)) {
      errors.push(`File not found: ${abs}`);
    } else {
      sizeBytes = fs.statSync(abs).size;
    }
  }
  const limit = category === "videos" ? MAX_VIDEO_ASSET_BYTES : MAX_DEFAULT_ASSET_BYTES;
  if (sizeBytes <= 0 || sizeBytes > limit) {
    errors.push(`Asset size ${sizeBytes} bytes outside allowed range (1..${limit} bytes).`);
  }

  const ext = (file ? path.extname(file) : "").replace(/^\./, "").toLowerCase() || "webp";
  const objectKey = `platform/${category}/${slug}.${ext}`;

  return {
    ok: errors.length === 0,
    errors,
    plan: {
      objectKey,
      category,
      mimeType,
      sizeBytes,
      licenseMeta,
    },
  };
}

export function validatePlatformSeedManifest(entries, baseDir) {
  const seenKeys = new Set();
  const valid = [];
  const invalid = [];

  for (const entry of entries) {
    const res = validatePlatformSeedEntry(entry, baseDir);
    if (!res.ok) {
      invalid.push({ entry, errors: res.errors });
      continue;
    }
    if (seenKeys.has(res.plan.objectKey)) {
      invalid.push({ entry, errors: [`Duplicate objectKey: ${res.plan.objectKey}`] });
      continue;
    }
    seenKeys.add(res.plan.objectKey);
    valid.push(res.plan);
  }

  return { valid, invalid, totalBytes: valid.reduce((sum, p) => sum + p.sizeBytes, 0) };
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, "/")}`) {
  const args = process.argv.slice(2);
  const manifestIdx = args.indexOf("--manifest");
  const isApply = args.includes("--apply");

  if (manifestIdx === -1 || !args[manifestIdx + 1]) {
    console.log("Usage: node scripts/seed-platform-assets.mjs --manifest <manifest.json> [--dry-run]");
    process.exit(0);
  }

  const manifestPath = path.resolve(args[manifestIdx + 1]);
  const raw = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const result = validatePlatformSeedManifest(Array.isArray(raw) ? raw : [], path.dirname(manifestPath));

  console.log(`Dry-run summary: ${result.valid.length} valid, ${result.invalid.length} invalid, total=${(result.totalBytes / 1024).toFixed(1)} KB`);
  if (result.invalid.length > 0) {
    for (const bad of result.invalid) {
      console.error("  [INVALID]", bad.entry?.slug || bad.entry?.file, "->", bad.errors.join("; "));
    }
    process.exit(1);
  }

  if (isApply) {
    console.error("Live platform seeding (--apply) requires explicit owner approval and staging R2 credentials. Aborting.");
    process.exit(2);
  }
}
