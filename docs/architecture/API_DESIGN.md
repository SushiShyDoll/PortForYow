# PortForYow — API Design & Backend Runtime Architecture V2.1 (Zero-Budget MVP)

**Status:** Proposed Target Architecture — V2.1 Revision (Pending Owner Approval; no hosting migration executed yet)
**Current Baseline:** Direct browser-to-Supabase PostgREST CRUD (`src/services/supabase/portfolios.ts`, `auth.ts`), zero custom API endpoints, zero Supabase Edge Functions, frontend currently previewed on Vercel Hobby.

---

## 1. Hosting & Backend Runtime Reassessment (Zero-Budget Evaluation)

PortForYow requires a single custom backend runtime for privileged operations that cannot execute in the browser: Cloudflare R2 presigned URL signing and object verification, atomic quota enforcement, beta admission & kill switches, managed snapshot serving, and future Meyu LLM & BYOA OAuth flows.

| Criterion | **Cloudflare Workers Free (+ Static Assets)** | **Cloudflare Pages Free** | **Supabase Edge Functions Free** | **Vercel Hobby (Free)** | **Future Paid Options** |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Commercial Use Allowed?** | **Yes** (no commercial prohibition on Workers/R2 Free) | **Yes** | **Yes** | **No** (strictly non-commercial personal/hobby only) | Yes (Workers Paid `\$5/mo`, Vercel Pro `\$20/seat/mo`, Supabase Pro `\$25/mo`) |
| **Static SPA Hosting & Bandwidth** | **Unlimited free requests & bandwidth** (up to 20,000 files, 25 MiB/file); official Cloudflare direction for new projects | Unlimited free static requests & bandwidth (maintenance mode for new features) | Not a static frontend host (requires separate frontend host!) | `100 GB` Fast Data Transfer hard cap (pauses on overrun) | Workers Paid `\$5/mo` (100K files); Vercel Pro `\$20/mo` |
| **Dynamic API Quota** | **`100,000` req/day ACCOUNT-WIDE** across ALL Workers on the Cloudflare account (App Worker + Public Portfolio Worker combined!); `10 ms` CPU time/req (**I/O wait excluded**); `128 MB` RAM; `50` subrequests | Shares the exact same account-wide `100K`/day & `10 ms` CPU limits | `500,000` invocations/mo (Deno isolates) | `1M` Fluid Compute invocations/mo, `4` Active CPU hrs, `360 GB-hrs` memory | Workers Paid `\$5/mo` (`10M` req/mo, up to `30s+` CPU); Vercel Pro `\$20/mo` credit |
| **R2 Integration** | **Native zero-hop `R2Bucket` binding** (`head`, `get`, `delete`) + lightweight WebCrypto SigV4 (`aws4fetch`) — *must be compatibility-tested locally & on Workers staging before Phase 2* | Same R2 bindings via Pages Functions | External HTTPS S3 signing only (no native R2 binding) | External HTTPS S3 SDK over public internet (`@aws-sdk/client-s3`) | Same native R2 bindings on Workers Paid |
| **React + Vite + TS Compatibility** | First-class Vite support (`wrangler.jsonc` `"not_found_handling": "single-page-application"` + single-repo `/worker` TypeScript) — *verified locally via `wrangler dev` in Phase 1* | Good Vite build support, but Cloudflare directs new apps to Workers Static Assets | Requires dual toolchain (separate Deno import maps + separate frontend host) | Native Vite SPA support (currently deployed here for non-commercial dev) | Identical codebase portable across Workers Paid or Node/Vercel |
| **Supabase Auth & OAuth Compatibility** | Full compatibility once `*.workers.dev` (and later custom domain) is added to Supabase Auth Redirect URLs + Google OAuth | Same | Same | Same | Same |
| **Execution-Limit Risk (10 ms CPU)** | **Must be validated by real benchmarks (not assumed)**: WebCrypto JWT verify, Postgres REST/RPC fetch, R2 `head()`, and SigV4 signing are designed for minimal CPU (I/O wait is excluded), while heavy ZIP export stays client-side. Actual CPU timings MUST be measured in Phase 1/2 testing before production cutover. | Same | 150s wall-clock, Deno cold starts | 300s Fluid Compute | Workers Paid (`\$5/mo`) removes 10 ms CPU cap (up to 30s+ CPU) |

### V2.1 Recommendation: **Single Runtime — Cloudflare Workers Free (Static Assets + `/api/v1/*` API)**
- **Why this replaces V2.0's Vercel Functions recommendation**:
  1. **Zero Mandatory Monthly Cost & Commercial-Use Safe**: Avoids Vercel's `\$20/seat/mo` Pro requirement the moment beta users or monetization start, while remaining `\$0/month` on Cloudflare's Free tier.
  2. **One Unified Deployment**: Hosts both the built React/Vite SPA (`dist/`) and `/api/v1/*` backend routes in a single Git-connected Cloudflare Worker — avoiding dual backend runtimes (no Supabase Edge Functions needed!).
  3. **Native R2 Synergy**: Direct in-network R2 bindings eliminate heavy `@aws-sdk/client-s3` bundle bloat (keeping Worker CPU well under the `10 ms` Free limit!) and make R2 object verification, safe deletion, and authorized public delivery nearly zero-latency.
  4. **Cheapest Paid Upgrade Ladder**: When traffic or future LLM streaming/SSR outgrows the 10 ms CPU cap or 100K/day request limit, **Cloudflare Workers Paid is only `\$5/month`** (vs. `\$20/seat/mo` on Vercel Pro).
- **Non-Commercial Development Transition**: Existing Vercel Hobby preview (`portforyow.vercel.app`) may remain active for strictly non-commercial solo development until the owner approves migrating production hosting to Cloudflare Workers (Phase 1B/2).
- **10 ms CPU Discipline & Verification Requirement**: Because Cloudflare Workers Free enforces a `10 ms` CPU limit per dynamic invocation (and `100,000` requests/day **account-wide** across all Workers):
  - Keep **ZIP/HTML Export packaging client-side** in the browser (`EXPORT_ENGINE`).
  - Use **WebCrypto (`crypto.subtle`)** for Supabase JWT verification & R2 SigV4 URL signing (`aws4fetch`) — avoid bundling heavy Node crypto or full AWS SDK v3 into the Free Worker.
  - Keep **PostgreSQL transactional RPCs** (`reserve_asset_upload`, `finalize_asset_upload`) inside Postgres (`plpgsql`) so the Worker performs only lightweight JSON orchestration.
  - **No Unverified Benchmarks**: Do NOT treat CPU estimates as verified results. Measure actual CPU execution time on representative operations (JWT verify, Postgres RPC, R2 binding `head()`, SigV4 presigning, snapshot serving) during Phase 1/2 Workers testing before committing to production cutover.

---

## 2. Authentication, Server-Enforced Beta Admission, Security & Conventions

### 2.1 Private Beta Auth Strategy (Google OAuth Primary + Supabase SMTP Limits)
- **Supabase Built-In SMTP Restriction**: Supabase's default built-in email service is strictly rate-limited (intended for low-volume testing, e.g., ~2 auth emails/hour) and not reliable for bursty beta signups or password resets.
- **Primary Beta Sign-In**: Make **Google OAuth** the primary recommended sign-in/signup flow during the private beta (zero SMTP quota consumed, verified email identity from Google).
- **Email/Password Preservation**: Preserve existing email/password login, signup, and password recovery code in `LoginPage.tsx` and `SignupPage.tsx` for solo dev and low-volume invitees, with clear UI guidance recommending Google OAuth during beta (and supporting custom SMTP like Resend/Brevo free tier only if email signup volume grows later).

### 2.2 Server- & Database-Enforced Beta Admission (Anti-Bypass)
Frontend gates alone are trivially bypassed by calling Supabase Auth or PostgREST directly with the public `VITE_SUPABASE_PUBLISHABLE_KEY`. Admission MUST be enforced at BOTH the **PostgreSQL RLS layer** and the **Cloudflare Worker API layer**:
1. **Admission Registry (`public.beta_admissions` / `public.beta_allowlist`)**: Stores approved `email` (lowercased) or redeemed `user_id` + `status = 'admitted'`, capped by `platform_controls.max_registered_users` (`20 → 50 → 100`).
2. **Database RLS Enforcement (Stops Direct PostgREST Bypass)**: Every write policy (`INSERT`/`UPDATE`) on `public.portfolios`, `public.portfolio_versions`, and `public.assets` includes a helper predicate `AND public.is_admitted_beta_user((SELECT auth.uid()))` when `require_beta_admission = true`! Even if an unapproved user creates a Supabase Auth identity directly via `supabase.auth.signUp()`, PostgreSQL RLS blocks them from creating portfolios or mutating records until their email is on the allowlist or they redeem a valid `beta_invites` code via `POST /api/v1/beta/redeem-invite`.
3. **Optional Supabase Auth Hook**: In Phase 2/6, optionally enable a Supabase `Before User Created` Postgres Auth Hook checking `beta_allowlist` so uninvited accounts cannot even be created during closed beta (while keeping invite-code redemption possible for invited Google OAuth users).
4. **Worker Middleware (`worker/middleware/auth.ts`)**: Verifies Supabase JWT via WebCrypto JWKS / `auth.getUser`, confirms `is_admitted_beta_user(user.id)` before issuing R2 upload URLs or publishing, and enforces cached `platform_controls` kill switches (`UPLOADS_KILL_SWITCH`, `AI_KILL_SWITCH`, `PUBLISH_KILL_SWITCH`).

### 2.2 Standard Response & Error Envelope
All endpoints return JSON with `Content-Type: application/json` and explicit `X-Request-Id` correlation headers:

```ts
// Success
{ "ok": true, "data": { ... }, "requestId": "req_..." }

// Error
{
  "ok": false,
  "error": {
    "code": "QUOTA_EXCEEDED" | "UNAUTHORIZED" | "FORBIDDEN" | "VALIDATION_ERROR" | "CONFLICT" | "RATE_LIMITED" | "NOT_FOUND" | "UPSTREAM_ERROR",
    "message": "Human-readable safe summary",
    "details": { ... } // Optional structured field errors (never stack traces or secrets)
  },
  "requestId": "req_..."
}
```

### 2.3 Validation & Zero-Cost Rate Limiting
- Every request body and query parameter is validated with **Zod** schemas before any DB or external call.
- **Zero-Cost MVP Rate Limiting**: Sliding-window rate limits backed by **PostgreSQL** (`rate_limit_events` / `ai_usage_logs` + atomic `check_rate_limit` SQL RPC) — **zero Redis subscription required** for Solo through 1,000-user scale! (Upstash Redis remains an optional post-10K upgrade.)
  - Upload presign limit: `10` requests / hour and `30` / day per user.
  - Publish limit: `10` publishes / hour per user.
  - Public API / contact relay: `60` requests / min per IP (supplemented by Cloudflare's built-in DDoS protection).

---

## 3. Core API Contracts

### 3.1 Portfolio Draft & Version History APIs
*(Simple single-user draft CRUD may continue using Supabase PostgREST under strict RLS, or route through `/api/v1/portfolios` for unified validation and optimistic locking.)*

| Method & Path | Auth | Purpose | Key Request / Response Fields |
| :--- | :--- | :--- | :--- |
| `PATCH /api/v1/portfolios/:id/draft` | User (owner) | Optimistic-locked autosave of `PortfolioDocumentV2` + sync `asset_references` | Req: `{ expectedRevision, document }` → Res: `{ revision, updatedAt, syncedAssetIds }` (`409 CONFLICT` on stale revision) |
| `GET /api/v1/portfolios/:id/versions` | User (owner) | List version history snapshots | Res: `{ versions: [{ id, versionNumber, label, triggerSource, createdAt }] }` |
| `POST /api/v1/portfolios/:id/versions` | User (owner) | Create named manual checkpoint | Req: `{ label }` → Res: `{ version }` |
| `POST /api/v1/portfolios/:id/versions/:versionId/restore` | User (owner) | Non-destructively restore a snapshot to draft (creates pre-restore checkpoint first) | Res: `{ document, revision, backupVersionId }` |

### 3.2 Cloudflare R2 Asset Engine APIs (MVP Phase 2)

| Method & Path | Auth | Purpose | Key Request / Response Fields |
| :--- | :--- | :--- | :--- |
| `POST /api/v1/assets/upload-url` | User | Check `UPLOADS_KILL_SWITCH`, rate limit, MIME/size/quota; atomically reserve `assets` row (`pending`) + `reserved_bytes`; generate server-side key; return short-lived SigV4 presigned PUT URL (120s TTL) | Req: `{ filename, mimeType, sizeBytes, category }` → Res: `{ assetId, uploadUrl, requiredHeaders, expiresAt }` |
| `POST /api/v1/assets/:assetId/finalize` | User (owner) | Worker calls native `env.PORTFORYOW_BUCKET.head(objectKey)` (+ 16-byte range check for magic bytes) to verify existence, actual size, and MIME; commits `verified` status & moves `reserved_bytes → used_bytes` | Req: `{ width?, height?, durationSec?, alt? }` → Res: `{ asset, signedReadUrl, storageUsage }` |
| `GET /api/v1/assets` | User | List user's verified assets + SWI platform asset library + current quota usage | Query: `?scope=user\|platform&category=image\|video\|motion&cursor=...` → Res: `{ items, nextCursor, usage }` |
| `POST /api/v1/assets/sign-read` | User | Batch-issue short-lived SigV4 presigned GET URLs (15 min TTL) for authorized private assets in the active Studio session | Req: `{ assetIds: string[] }` → Res: `{ urls: Record<assetId, { url, expiresAt }> }` |
| `DELETE /api/v1/assets/:assetId` | User (owner) | Safe delete: rejects with `409 ASSET_IN_USE` + referencing portfolio list unless `forceDetach=true`; marks soft-deleted & decrements quota | Res: `{ deleted: true, reclaimedBytes }` or `409 { references: [...] }` |
| `Scheduled Trigger (Cron)` | Cloudflare Cron | Daily Worker scheduled handler releasing expired `pending` reservations and purging soft-deleted R2 objects after 7-day grace window (`$0` on Workers Free — up to 5 cron triggers included!) | Logs `{ expiredReservations, purgedObjects }` |

### 3.3 Beta Admission, Feature Flags & Usage APIs (MVP Phase 1–2)

| Method & Path | Auth | Purpose | Key Request / Response Fields |
| :--- | :--- | :--- | :--- |
| `GET /api/v1/config/runtime` | Public / User | Return active feature flags (`r2Uploads`, `managedPublish`, `meyuLlm`, `byoaPublish`, `signupsOpen`) & maintenance notices | Res: `{ flags, betaCapReached, notices }` |
| `POST /api/v1/beta/redeem-invite` | User | Validate optional invite code and admit user within `max_beta_users` cap | Req: `{ code }` → Res: `{ admitted: true }` |

### 3.4 Meyu AI Engine APIs *(Feature-Flagged OFF in Zero-Budget MVP)*

*(Endpoints remain behind `ENABLE_MEYU_LLM=false` and `AI_KILL_SWITCH` until a paid LLM API budget is approved; local deterministic regex Meyu runs 100% client-side at `\$0`.)*

| Method & Path | Auth | Purpose | Key Request / Response Fields |
| :--- | :--- | :--- | :--- |
| `POST /api/v1/ai/command` | User | Send prompt + scoped document context to provider-independent AI adapter; returns validated `EditorCommand[]` plan + human summary (does NOT mutate DB directly — client previews & confirms) | Req: `{ portfolioId, prompt, selectedNodeIds, device, mode }` → Res: `{ planId, summary, commands, requiresConfirmation, estimatedImpact, usageRemaining }` |
| `POST /api/v1/ai/audit` | User | Run structured accessibility, contrast, hierarchy, and copy audit on current document | Req: `{ portfolioId, documentSummary }` → Res: `{ score, findings: [{ severity, nodeId, issue, suggestedCommand? }] }` |
| `GET /api/v1/ai/usage` | User | Return user's daily/monthly AI quota remaining | Res: `{ usedToday, limitToday, usedMonth, limitMonth }` |

### 3.4 Publishing & BYOA APIs

| Method & Path | Auth | Purpose | Key Request / Response Fields |
| :--- | :--- | :--- | :--- |
| `POST /api/v1/portfolios/:id/publish` | User (owner) | Validate document + slug availability, freeze immutable `published_snapshots` row, ensure public asset availability, mark live | Req: `{ slug, seo? }` → Res: `{ snapshotId, liveUrl, publishedAt }` |
| `POST /api/v1/portfolios/:id/unpublish` | User (owner) | Set active snapshot `status = 'unpublished'` and purge CDN cache | Res: `{ status: "draft" }` |
| `POST /api/v1/portfolios/:id/rollback` | User (owner) | Switch active published snapshot to an earlier `snapshotId` | Req: `{ snapshotId }` → Res: `{ activeSnapshotId, liveUrl }` |
| `GET /api/v1/public/portfolios/:slug` | Public (Anon) | Fetch active published snapshot metadata/document for isolated public renderer (with strong CDN `Cache-Control` + ETag) | Res: `{ snapshot }` (`404` if unpublished) |
| `GET /api/v1/integrations/oauth/:provider/start` | User | Initiate minimal-scope GitHub or Vercel OAuth with signed PKCE/state token | Res: `302` redirect to provider |
| `GET /api/v1/integrations/oauth/:provider/callback` | User | Exchange code, encrypt token, store in `oauth_connections` | Res: `302` back to Studio publish modal |
| `POST /api/v1/portfolios/:id/publish/byoa` | User (owner) | Push generated static portfolio bundle to user's GitHub repo and/or trigger user's Vercel deployment | Req: `{ provider, repoName, createIfMissing, deployToVercel }` → Res: `{ deploymentId, repoUrl, liveUrl, status }` |
| `DELETE /api/v1/integrations/oauth/:provider` | User | Revoke provider token & mark `oauth_connections.revoked_at` | Res: `{ revoked: true }` |

### 3.5 Account & Security APIs

| Method & Path | Auth | Purpose | Key Request / Response Fields |
| :--- | :--- | :--- | :--- |
| `GET /api/v1/account/storage` | User | Return detailed storage breakdown by category and portfolio | Res: `{ usedBytes, reservedBytes, quotaBytes, byCategory }` |
| `DELETE /api/v1/account` | User (re-authenticated) | Full account deletion: unpublish all sites, revoke OAuth tokens, enqueue R2 object purge for `users/{userId}/*`, delete Postgres records and Supabase Auth user | Req: `{ confirmText: "DELETE" }` → Res: `{ deleted: true }` |
