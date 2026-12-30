/**
 * Zero-dependency WebCrypto JWT helper scaffold for Cloudflare Workers.
 * Uses native `crypto.subtle` (sub-millisecond CPU cost within the 10 ms Free plan budget).
 *
 * Phase 1: Provides HS256 verification scaffold + token extraction.
 * Phase 2: Will extend to verify Supabase JWKS (ES256/RS256) with edge caching
 *          for authenticated R2 upload and beta-allowlist endpoints.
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
  const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (input.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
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

    const payload = JSON.parse(new TextDecoder().decode(base64UrlToBytes(payloadB64))) as VerifiedJwtClaims;
    if (typeof payload.sub !== "string" || !payload.sub) return null;
    if (typeof payload.exp === "number" && payload.exp <= nowSeconds) return null;
    return payload;
  } catch {
    return null;
  }
}
