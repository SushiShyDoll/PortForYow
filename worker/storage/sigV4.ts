/**
 * Zero-dependency WebCrypto AWS Signature Version 4 query-string presigner
 * tailored for Cloudflare R2 S3-compatible endpoints (`region = "auto"`, `service = "s3"`).
 *
 * Designed for minimal CPU overhead on Cloudflare Workers Free (10 ms CPU budget).
 */

export interface R2SigningConfig {
  endpoint: string; // e.g. https://<accountId>.r2.cloudflarestorage.com
  bucketName: string;
  accessKeyId: string;
  secretAccessKey: string;
  region?: string; // defaults to "auto"
}

export interface PresignUrlParams {
  method: "GET" | "PUT";
  objectKey: string;
  expiresInSeconds: number;
  headers?: Record<string, string>;
  queryParams?: Record<string, string>;
  now?: Date;
}

const enc = new TextEncoder();

interface CachedSigningKeyEntry {
  signingKey: CryptoKey;
  dateStamp: string;
  expiresAtMs: number;
}

const MAX_SIGNING_KEY_CACHE_ENTRIES = 8;
const signingKeyCache = new Map<string, CachedSigningKeyEntry>();
let sigV4CacheHits = 0;
let sigV4CacheMisses = 0;

export function clearSigV4SigningKeyCacheForTest(): void {
  signingKeyCache.clear();
  sigV4CacheHits = 0;
  sigV4CacheMisses = 0;
}

export function getSigV4SigningKeyCacheStatsForTest(): {
  size: number;
  hits: number;
  misses: number;
} {
  return {
    size: signingKeyCache.size,
    hits: sigV4CacheHits,
    misses: sigV4CacheMisses,
  };
}

function toHex(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let out = "";
  for (let i = 0; i < bytes.length; i += 1) {
    out += bytes[i].toString(16).padStart(2, "0");
  }
  return out;
}

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", enc.encode(input));
  return toHex(digest);
}

async function hmacSha256(key: Uint8Array | ArrayBuffer, data: string): Promise<Uint8Array> {
  const keyBytes = key instanceof Uint8Array ? key : new Uint8Array(key);
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    keyBytes,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", cryptoKey, enc.encode(data));
  return new Uint8Array(sig);
}

function computeUtcDayEndMs(date: Date): number {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + 1);
}

/**
 * Derives or retrieves a UTC-day-scoped AWS SigV4 signing CryptoKey (`kSigning`).
 * - Credential isolation: keyed by SHA-256 fingerprint of (accessKeyId + secretAccessKey),
 *   so raw credentials are never stored in cache keys and rotated/different keys never collide.
 * - Bounded lifetime & size: strictly expires at UTC midnight and capped at 8 entries.
 */
async function getOrDeriveSigningCryptoKey(
  accessKeyId: string,
  secretAccessKey: string,
  dateStamp: string,
  region: string,
  service: string,
  now: Date
): Promise<CryptoKey> {
  const nowMs = now.getTime();
  const credFingerprint = await sha256Hex(`${accessKeyId}\0${secretAccessKey}`);
  const cacheKey = `${credFingerprint}:${dateStamp}:${region}:${service}`;

  const existing = signingKeyCache.get(cacheKey);
  if (existing && existing.dateStamp === dateStamp && nowMs < existing.expiresAtMs) {
    sigV4CacheHits += 1;
    return existing.signingKey;
  }

  sigV4CacheMisses += 1;

  // Prune any expired entries before inserting
  for (const [k, entry] of signingKeyCache.entries()) {
    if (nowMs >= entry.expiresAtMs) {
      signingKeyCache.delete(k);
    }
  }

  const kDate = await hmacSha256(enc.encode(`AWS4${secretAccessKey}`), dateStamp);
  const kRegion = await hmacSha256(kDate, region);
  const kService = await hmacSha256(kRegion, service);
  const kSigningBytes = await hmacSha256(kService, "aws4_request");
  const signingKey = await crypto.subtle.importKey(
    "raw",
    kSigningBytes,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  // Enforce bounded cache size (FIFO eviction)
  while (signingKeyCache.size >= MAX_SIGNING_KEY_CACHE_ENTRIES) {
    const oldestKey = signingKeyCache.keys().next().value;
    if (oldestKey === undefined) break;
    signingKeyCache.delete(oldestKey);
  }

  signingKeyCache.set(cacheKey, {
    signingKey,
    dateStamp,
    expiresAtMs: computeUtcDayEndMs(now),
  });

  return signingKey;
}

function rfc3986Encode(str: string): string {
  return encodeURIComponent(str).replace(
    /[!'()*]/g,
    (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`
  );
}

function encodeCanonicalPath(bucket: string, objectKey: string): string {
  const segments = [bucket, ...objectKey.replace(/^\/+/, "").split("/")];
  return "/" + segments.map((seg) => rfc3986Encode(seg)).join("/");
}

function formatAmzDate(date: Date): { amzDate: string; dateStamp: string } {
  const iso = date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  return {
    amzDate: iso,
    dateStamp: iso.slice(0, 8),
  };
}

export async function presignR2Url(
  config: R2SigningConfig,
  params: PresignUrlParams
): Promise<{ url: string; expiresAt: string; signedHeaders: Record<string, string> }> {
  const region = config.region || "auto";
  const service = "s3";
  const now = params.now ?? new Date();
  const ttl = Math.max(10, Math.min(3600, Math.floor(params.expiresInSeconds)));
  const expiresAt = new Date(now.getTime() + ttl * 1000).toISOString();
  const { amzDate, dateStamp } = formatAmzDate(now);

  const baseUrl = new URL(config.endpoint);
  const canonicalUri = encodeCanonicalPath(config.bucketName, params.objectKey);

  // Normalize signed headers (always include host)
  const lowerHeaders: Record<string, string> = {
    host: baseUrl.host,
  };
  const outwardHeaders: Record<string, string> = {};
  for (const [k, v] of Object.entries(params.headers ?? {})) {
    const lk = k.trim().toLowerCase();
    const val = v.trim();
    if (!lk || !val) continue;
    lowerHeaders[lk] = val;
    outwardHeaders[k] = val;
  }

  const sortedHeaderKeys = Object.keys(lowerHeaders).sort();
  const signedHeadersStr = sortedHeaderKeys.join(";");
  const canonicalHeaders = sortedHeaderKeys.map((k) => `${k}:${lowerHeaders[k]}\n`).join("");

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const queryMap: Record<string, string> = {
    ...(params.queryParams ?? {}),
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Credential": `${config.accessKeyId}/${credentialScope}`,
    "X-Amz-Date": amzDate,
    "X-Amz-Expires": String(ttl),
    "X-Amz-SignedHeaders": signedHeadersStr,
  };

  const canonicalQuery = Object.keys(queryMap)
    .sort()
    .map((k) => `${rfc3986Encode(k)}=${rfc3986Encode(queryMap[k])}`)
    .join("&");

  const canonicalRequest = [
    params.method,
    canonicalUri,
    canonicalQuery,
    canonicalHeaders,
    signedHeadersStr,
    "UNSIGNED-PAYLOAD",
  ].join("\n");

  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    await sha256Hex(canonicalRequest),
  ].join("\n");

  const signingKey = await getOrDeriveSigningCryptoKey(
    config.accessKeyId,
    config.secretAccessKey,
    dateStamp,
    region,
    service,
    now
  );
  const sigBuf = await crypto.subtle.sign("HMAC", signingKey, enc.encode(stringToSign));
  const signature = toHex(sigBuf);

  const finalUrl = `${baseUrl.origin}${canonicalUri}?${canonicalQuery}&X-Amz-Signature=${signature}`;
  return {
    url: finalUrl,
    expiresAt,
    signedHeaders: outwardHeaders,
  };
}
