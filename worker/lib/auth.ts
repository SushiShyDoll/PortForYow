import type { WorkerEnv } from "../types";

/**
 * Zero-dependency WebCrypto JWT helper for Cloudflare Workers.
 * Uses native `crypto.subtle` (minimal CPU overhead for Workers Free 10 ms budget).
 *
 * Supports:
 * - HS256 verification via `SUPABASE_JWT_SECRET` (local tests & legacy Supabase projects)
 * - RS256 / ES256 JWKS verification via `${SUPABASE_URL}/auth/v1/.well-known/jwks.json`
 *   with in-isolate JWKS caching for modern Supabase asymmetric signing keys.
 */

export interface VerifiedJwtClaims {
  sub: string;
  email?: string;
  role?: string;
  exp?: number;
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
const JWKS_CACHE_TTL_MS = 10 * 60 * 1000;

async function fetchSupabaseJwks(supabaseUrl: string): Promise<JwkKey[]> {
  const url = `${supabaseUrl.replace(/\/+$/, "")}/auth/v1/.well-known/jwks.json`;
  if (cachedJwks && cachedJwks.url === url && Date.now() - cachedJwks.fetchedAt < JWKS_CACHE_TTL_MS) {
    return cachedJwks.keys;
  }
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = (await res.json()) as { keys?: JwkKey[] };
  const keys = Array.isArray(data.keys) ? data.keys : [];
  cachedJwks = { url, keys, fetchedAt: Date.now() };
  return keys;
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

    if (header.alg === "HS256" && env.SUPABASE_JWT_SECRET) {
      return await verifyHs256Jwt(token, env.SUPABASE_JWT_SECRET, nowSeconds);
    }

    if ((header.alg === "ES256" || header.alg === "RS256") && env.SUPABASE_URL) {
      const keys = await fetchSupabaseJwks(env.SUPABASE_URL);
      const jwk = header.kid ? keys.find((k) => k.kid === header.kid) : keys[0];
      if (!jwk) return null;

      const importAlg =
        header.alg === "ES256"
          ? { name: "ECDSA", namedCurve: "P-256" }
          : { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
      const verifyAlg =
        header.alg === "ES256"
          ? { name: "ECDSA", hash: "SHA-256" }
          : { name: "RSASSA-PKCS1-v1_5" };

      const key = await crypto.subtle.importKey("jwk", jwk, importAlg, false, ["verify"]);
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
      return payload;
    }

    return null;
  } catch {
    return null;
  }
}
