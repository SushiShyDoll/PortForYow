import type { WorkerEnv } from "../types";

/**
 * Zero-dependency WebCrypto JWT helper for Cloudflare Workers.
 * Uses native `crypto.subtle` (minimal CPU overhead for Workers Free 10 ms budget).
 *
 * Verification priority (no `SUPABASE_JWT_SECRET` required for modern Supabase projects):
 * 1. Primary: Asymmetric JWKS verification (`ES256` / `RS256`) against
 *    `${SUPABASE_URL}/auth/v1/.well-known/jwks.json` with 10-min in-isolate caching
 *    plus strict `iss` and `aud` claim checks preventing cross-project token replay.
 * 2. Fallback: Official Supabase `GET ${SUPABASE_URL}/auth/v1/user` verification using
 *    `SUPABASE_SECRET_KEY` (`apikey` header) + caller's `Authorization: Bearer <user-jwt>`
 *    when a token's `kid` isn't in cached JWKS.
 * 3. Unit-test / legacy HS256: Only used when `SUPABASE_JWT_SECRET` is explicitly set.
 */

export interface VerifiedJwtClaims {
  sub: string;
  email?: string;
  role?: string;
  exp?: number;
  iss?: string;
  aud?: string | string[];
  [key: string]: unknown;
}

export function extractBearerToken(request: Request): string | null {
  const auth = request.headers.get("Authorization") || "";
  const match = /^Bearer\s+([A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+)$/i.exec(auth.trim());
  return match ? match[1] : null;
}

function base64UrlToBytes(input: string): Uint8Array {
  const padded =
    input.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (input.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

interface JwkKey extends JsonWebKey {
  kid?: string;
  alg?: string;
}

let cachedJwks: { url: string; keys: JwkKey[]; fetchedAt: number } | null = null;
const cachedImportedKeys = new Map<string, CryptoKey>();
const JWKS_CACHE_TTL_MS = 10 * 60 * 1000;

export function clearJwksCacheForTest(): void {
  cachedJwks = null;
  cachedImportedKeys.clear();
}

async function fetchSupabaseJwks(supabaseUrl: string, forceRefresh = false): Promise<JwkKey[]> {
  const url = `${supabaseUrl.replace(/\/+$/, "")}/auth/v1/.well-known/jwks.json`;
  if (
    !forceRefresh &&
    cachedJwks &&
    cachedJwks.url === url &&
    Date.now() - cachedJwks.fetchedAt < JWKS_CACHE_TTL_MS
  ) {
    return cachedJwks.keys;
  }
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = (await res.json()) as { keys?: JwkKey[] };
  const keys = Array.isArray(data.keys) ? data.keys : [];
  cachedJwks = { url, keys, fetchedAt: Date.now() };
  return keys;
}

function hasValidSupabaseIssuerAndAudience(payload: VerifiedJwtClaims, supabaseUrl: string): boolean {
  const expectedIss = `${supabaseUrl.replace(/\/+$/, "")}/auth/v1`;
  if (payload.iss && payload.iss !== expectedIss) return false;
  if (payload.aud !== undefined) {
    const auds = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
    if (!auds.includes("authenticated")) return false;
  }
  return true;
}

async function verifyViaSupabaseAuthUserEndpoint(
  token: string,
  supabaseUrl: string,
  apiKey: string
): Promise<VerifiedJwtClaims | null> {
  try {
    const res = await fetch(`${supabaseUrl.replace(/\/+$/, "")}/auth/v1/user`, {
      method: "GET",
      headers: {
        apikey: apiKey,
        Authorization: `Bearer ${token}`,
      },
    });
    if (!res.ok) return null;
    const user = (await res.json()) as { id?: string; email?: string; role?: string };
    if (typeof user.id !== "string" || !user.id) return null;
    return {
      sub: user.id,
      email: typeof user.email === "string" ? user.email : undefined,
      role: typeof user.role === "string" ? user.role : "authenticated",
    };
  } catch {
    return null;
  }
}

export async function verifyHs256Jwt(
  token: string,
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000)
): Promise<VerifiedJwtClaims | null> {
  const parts = token.split(".");
  if (parts.length !== 3 || !secret) return null;
  const [headerB64, payloadB64, sigB64] = parts;

  try {
    const header = JSON.parse(new TextDecoder().decode(base64UrlToBytes(headerB64))) as {
      alg?: string;
    };
    if (header.alg !== "HS256") return null;

    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );

    const data = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
    const sig = base64UrlToBytes(sigB64);
    const valid = await crypto.subtle.verify("HMAC", key, sig, data);
    if (!valid) return null;

    const payload = JSON.parse(
      new TextDecoder().decode(base64UrlToBytes(payloadB64))
    ) as VerifiedJwtClaims;
    if (typeof payload.sub !== "string" || !payload.sub) return null;
    if (typeof payload.exp === "number" && payload.exp <= nowSeconds) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function verifySupabaseRequestAuth(
  request: Request,
  env: WorkerEnv,
  nowSeconds = Math.floor(Date.now() / 1000)
): Promise<VerifiedJwtClaims | null> {
  const token = extractBearerToken(request);
  if (!token) return null;

  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;

  try {
    const header = JSON.parse(new TextDecoder().decode(base64UrlToBytes(headerB64))) as {
      alg?: string;
      kid?: string;
    };

    // 1. Primary path: Asymmetric JWKS (ES256 / RS256) — zero shared secret required
    if ((header.alg === "ES256" || header.alg === "RS256") && env.SUPABASE_URL) {
      let keys = await fetchSupabaseJwks(env.SUPABASE_URL, false);
      let jwk = header.kid ? keys.find((k) => k.kid === header.kid) : keys[0];
      if (!jwk && header.kid) {
        // Retry once with fresh JWKS in case Supabase rotated signing keys
        keys = await fetchSupabaseJwks(env.SUPABASE_URL, true);
        jwk = keys.find((k) => k.kid === header.kid);
      }

      if (jwk) {
        const importAlg =
          header.alg === "ES256"
            ? { name: "ECDSA", namedCurve: "P-256" }
            : { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
        const verifyAlg =
          header.alg === "ES256"
            ? { name: "ECDSA", hash: "SHA-256" }
            : { name: "RSASSA-PKCS1-v1_5" };

        const cacheKey = `${env.SUPABASE_URL}:${header.alg}:${jwk.kid || "default"}`;
        let key = cachedImportedKeys.get(cacheKey);
        if (!key) {
          key = await crypto.subtle.importKey("jwk", jwk, importAlg, false, ["verify"]);
          cachedImportedKeys.set(cacheKey, key);
        }
        const valid = await crypto.subtle.verify(
          verifyAlg,
          key,
          base64UrlToBytes(sigB64),
          new TextEncoder().encode(`${headerB64}.${payloadB64}`)
        );
        if (!valid) return null;

        const payload = JSON.parse(
          new TextDecoder().decode(base64UrlToBytes(payloadB64))
        ) as VerifiedJwtClaims;
        if (typeof payload.sub !== "string" || !payload.sub) return null;
        if (typeof payload.exp === "number" && payload.exp <= nowSeconds) return null;
        if (!hasValidSupabaseIssuerAndAudience(payload, env.SUPABASE_URL)) return null;
        return payload;
      }
    }

    // 2. Unit test / legacy HS256 override when SUPABASE_JWT_SECRET is explicitly configured
    if (header.alg === "HS256" && env.SUPABASE_JWT_SECRET) {
      return await verifyHs256Jwt(token, env.SUPABASE_JWT_SECRET, nowSeconds);
    }

    // 3. Official Supabase Auth fallback (`GET /auth/v1/user`) — sends `apikey: sb_secret_...` + user Bearer JWT
    if (env.SUPABASE_URL && env.SUPABASE_SECRET_KEY) {
      return await verifyViaSupabaseAuthUserEndpoint(
        token,
        env.SUPABASE_URL,
        env.SUPABASE_SECRET_KEY
      );
    }

    return null;
  } catch {
    return null;
  }
}
