# PortForYow — Security Architecture V2.0

**Status:** Proposed Target Architecture & Remediation Plan (Pending Owner Approval)
**Trust Model:** Treat ALL user-generated portfolios, inline text, theme/style overrides, uploaded files (images, videos, SVGs, Lottie JSON), external URLs, `postMessage` payloads, and AI-generated outputs as **untrusted input**.

---

## 1. Verified Vulnerabilities in Current Codebase & Live Infrastructure

Every item below was directly observed in the audited worktree or live Supabase project on 2026-12-27:

| ID | Severity | Finding & Verified Location | Target Remediation (Phase 1) |
| :--- | :--- | :--- | :--- |
| **SEC-01** | **Critical** | **Stored & Exported XSS via unescaped `<img src>` & `id` interpolation** into `dangerouslySetInnerHTML` and exported HTML (`src/engines/canvas/sectionRenderer.ts` — 25 `<img src>` sites + 29 `id="${sec.id}"` sites). | Implement `sanitizeImageUrl()` + `escapeHtml()` on every attribute immediately (Phase 1); eliminate `dangerouslySetInnerHTML` via React component renderers (Phase 3). |
| **SEC-02** | **High** | **`javascript:` / `data:text/html` URL injection in links** (`sectionRenderer.ts:102, 651, 731, 747` — `escapeHtml(l.href)` does not block dangerous protocols). | Enforce `sanitizeHref()` allowing strictly `https:`, `http:`, `mailto:`, `tel:`, and `#anchor` (fallback `"#"`). |
| **SEC-03** | **High** | **CSS Injection / `<style>` tag breakout in Export** (`standaloneExporter.ts:385-391`, `overrideEngine.ts:230-297`, `sectionManager.ts:271-321`). | Validate CSS colors, lengths, font stacks, and shadows against strict grammars; strip/escape `</style>`, `{`, `}`, `;`, and `url(javascript:)` before serializing `<style>`. |
| **SEC-04** | **High** | **Unsanitized SVG uploads accepted** (`StudioPage.tsx:260-291` accepts `image/svg+xml` as raw Base64 data URL). | Disallow raw `image/svg+xml` for user uploads in MVP (raster PNG/JPEG/WebP/AVIF/GIF only), OR sanitize server-side with strict DOMPurify SVG profile + serve with `Content-Security-Policy: sandbox` & `Content-Disposition: attachment` on direct open. |
| **SEC-05** | **Medium** | **Live Supabase Security Advisor Warnings (`0028`/`0029`)**: `public.rls_auto_enable()` (`SECURITY DEFINER`) is callable by `anon` and `authenticated` via PostgREST RPC. | Revoke `EXECUTE` on `public.rls_auto_enable()` from `PUBLIC`, `anon`, and `authenticated` in Phase 1 migration (requires owner approval). |
| **SEC-06** | **Medium** | **Wildcard `postMessage("*")` & missing `event.origin` check** (`InspectModal.tsx:33,132`, `StudioPage.tsx:67-71`). | Lock `targetOrigin` and incoming `event.origin` check strictly to `window.location.origin`. |
| **SEC-07** | **Medium** | **Missing Content-Security-Policy (CSP) & security headers** (`index.html`, no edge header config in repo). | Deploy strict CSP, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy` via Cloudflare Worker `_headers` / response middleware (and temporary `vercel.json` during non-commercial dev). |
| **SEC-08** | **Medium** | **Unversioned DB RLS & unscoped client queries** (`src/services/supabase/portfolios.ts` relies exclusively on remote RLS not stored in Git). | Commit `supabase/migrations/` to Git, add automated pgTAP/RLS cross-user isolation tests, and add defense-in-depth `.eq("user_id", user.id)` checks where applicable. |

---

## 2. Authentication, Authorization & Cross-User Isolation

1. **Authentication & Anti-Bypass Beta Admission**:
   - Handled by Supabase Auth (Google OAuth primary during private beta to avoid Supabase's built-in SMTP rate limits; email/password preserved for solo dev/low-volume invitees).
   - **Never rely on frontend beta gates alone**: Beta admission (`beta_admissions` / `beta_allowlist`) is enforced in BOTH PostgreSQL RLS write policies (`is_admitted_beta_user((SELECT auth.uid()))`) and Cloudflare Worker middleware so unauthorized users cannot bypass admission via direct Supabase Auth or PostgREST calls.
2. **Server-Side Ownership Verification**:
   - Every `/api/v1/*` handler extracts `Bearer` token → verifies JWT via WebCrypto JWKS / `supabaseAdmin.auth.getUser(token)` → derives `actorUserId = user.id`.
   - **Never trust** client-provided `userId`, `ownerId`, `objectKey`, or raw `renderedHtml`.
   - Every mutation verifies `resource.user_id === actorUserId` (or `resource.owner_id === actorUserId`) inside Postgres before touching R2 or external providers.
3. **Database Row-Level Security (RLS)**:
   - Enabled on 100% of `public` tables (see [DATABASE_DESIGN.md](./DATABASE_DESIGN.md#4-row-level-security-rls-policy-matrix)).
   - Sensitive server tables (`oauth_connections`, `audit_logs`, `platform_controls`, `beta_invites`) deny ALL direct `anon`/`authenticated` PostgREST access.
   - Quota & asset ledger tables (`assets`, `user_storage_usage`) are read-only to clients; mutations happen exclusively via validated Cloudflare Worker API + atomic Postgres RPCs.

---

## 3. Secret Management (Zero-Budget Cloudflare Workers + Supabase)

**Zero-Budget Rule:** Cutting hosting/monitoring costs NEVER justifies lowering security boundaries. Every secret, ownership check, sanitizer, and origin isolation rule remains mandatory.

| Secret Category | Storage Location | Exposure Policy |
| :--- | :--- | :--- |
| Public client config (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`) | Build env vars + local `.env.local` (gitignored) | Safe for browser bundle (RLS-enforced) |
| Privileged backend secrets (`SUPABASE_SECRET_KEY` (`sb_secret_*`), `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_ENDPOINT`, and future `AI_PROVIDER_API_KEY`, `GITHUB_APP_PRIVATE_KEY`, `OAUTH_TOKEN_ENCRYPTION_KEY`) | **Server-only Cloudflare Worker Secrets** (`wrangler secret put` — never `VITE_*`, never in `wrangler.jsonc`) | NEVER in browser bundles, `localStorage`, error responses, telemetry logs, or Git |
| User BYOA OAuth tokens (`oauth_connections`, Post-Beta) | Encrypted at rest with AES-256-GCM (WebCrypto `crypto.subtle`) + versioned key ID in Supabase Postgres | Decrypted only in memory inside Cloudflare Worker during explicit publish call; immediately discarded |

---

## 4. Published Portfolio Origin Isolation & CSP (Zero-Domain-Cost Isolation)

### 4.1 Origin Isolation (Mandatory Before Public Hosting — `\$0` on `*.workers.dev`)
- **Zero-Budget Beta Origins**:
  - **Authenticated App Origin**: `https://portforyow-app.<account>.workers.dev` (Studio, Dashboard, Auth, `/api/v1/*`).
  - **Published User Content Origin**: `https://portforyow-sites.<account>.workers.dev` (public snapshots & published asset proxy).
- **Future Custom Domain Origins**: `https://portforyow.com` (app) vs `https://portforyow.site` (user portfolios).
- **Why**: Browsers isolate cookies, `localStorage`, `IndexedDB`, and DOM access strictly by origin. Deploying the public viewer as a separate free Cloudflare Worker gives PortForYow **enterprise-grade cross-origin session isolation at `\$0`** without buying a domain upfront!

### 4.2 Content Security Policy (CSP) & CPU-Abuse Guardrails
- **Studio App Worker**:
  - `default-src 'self'`
  - `script-src 'self'` (no `'unsafe-eval'`, no inline scripts)
  - `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com`
  - `img-src 'self' data: blob: https://*.r2.cloudflarestorage.com https://portforyow-sites.*.workers.dev https://images.unsplash.com`
  - `media-src 'self' blob: https://*.r2.cloudflarestorage.com https://portforyow-sites.*.workers.dev`
  - `frame-src 'self' https://www.youtube-nocookie.com https://player.vimeo.com`
  - `connect-src 'self' https://*.supabase.co https://*.r2.cloudflarestorage.com`
  - `frame-ancestors 'self'` (allows `InspectModal` same-origin preview while blocking third-party clickjacking)
- **Published Portfolios Worker (`portforyow-sites`)**:
  - Stricter CSP: `connect-src 'none'` (unless user configured a form endpoint), `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self' https://formspree.io ...`.
- **10 ms CPU & Payload DoS Protection**: Enforce max JSON request body sizes (`<= 512 KB` on draft saves, `<= 16 KB` on upload/AI requests) in the Worker before `JSON.parse` to prevent CPU exhaustion attacks against Cloudflare Workers Free's 10 ms CPU budget.

---

## 5. File Upload, SVG, Lottie, External URL & AI Security

1. **File Upload Validation**:
   - Strict MIME allowlist: Images (`image/png`, `image/jpeg`, `image/webp`, `image/avif`, `image/gif`), Videos (`video/mp4`, `video/webm`), Motion (`application/json` for validated Lottie only).
   - Server-side `HeadObject` size verification + magic-byte signature verification (first 16 bytes via R2 Range GET) during `/finalize`.
   - `Content-Disposition` and `X-Content-Type-Options: nosniff` headers on all served assets.
2. **SVG & Lottie Sanitization**:
   - User SVG uploads blocked in MVP; if enabled later, pass server-side through DOMPurify SVG profile stripping `<script>`, `<foreignObject>`, `on*` attributes, and external `<use href>`.
   - Lottie JSON uploads validated against a strict structural schema that rejects/strips all expression scripts (`"x"` properties) and external asset URLs.
3. **External URL Validation**:
   - Links: `https:`, `http:`, `mailto:`, `tel:`, `#` only.
   - Embeds: Strict regex extraction of YouTube/Vimeo video IDs — never raw `<iframe>` HTML.
   - External image/video URLs: `https:` only; block private/loopback IP ranges (`127.0.0.1`, `169.254.169.254`, `10.0.0.0/8`, `localhost`) on any server-side fetch/probe to prevent SSRF!
4. **AI Prompt Injection & Abuse Controls**:
   - Strict separation of system prompt vs untrusted user/document data.
   - Output MUST validate against Zod `EditorCommand` schema; never executes code or touches locked elements.
   - Per-user & per-IP sliding-window rate limits on `/api/v1/ai/*`, `/api/v1/assets/upload-url`, `/api/v1/portfolios/*/publish`, and auth endpoints.

---

## 6. Account Deletion, Data Retention & Audit Logging

- **Full Account Deletion (`DELETE /api/v1/account`)**:
  1. Require recent re-authentication + explicit confirmation.
  2. Immediately unpublish all active `published_snapshots` and purge edge CDN caches.
  3. Revoke all external GitHub/Vercel OAuth tokens in `oauth_connections`.
  4. Enqueue R2 prefix purge for `users/{userId}/*` (verified complete via async job).
  5. Cascade-delete Postgres rows (`portfolios`, `portfolio_versions`, `assets`, `asset_references`, `user_storage_usage`, `profiles`) and remove the `auth.users` identity via Supabase Admin API.
- **Data Retention**:
  - Soft-deleted assets: purged from R2 after 7 days.
  - Abandoned `pending` uploads: purged after 15 minutes (DB) / 24 hours (`temporary/` R2 lifecycle rule).
  - Security `audit_logs`: retained 90 days (MVP) / 365 days (Pro/Team) with anonymized actor ID after account deletion.
- **Audit Events Logged**: Login failures (Supabase Auth logs), asset uploads/deletes, quota denials, publish/unpublish/rollback, OAuth connect/revoke, AI quota/policy rejections, and account deletion.
