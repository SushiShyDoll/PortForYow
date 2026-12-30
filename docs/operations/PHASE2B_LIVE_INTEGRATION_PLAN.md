# PortForYow — Phase 2B Controlled Live Integration & Staging Runbook

**Status:** Preflight complete and hardened locally. **Awaiting explicit owner approval** before creating cloud resources, applying remote migrations, modifying R2 CORS, setting Worker secrets, or deploying staging.

---

## 1. Preflight Audit Findings & Local Hardening Completed

| Area | Finding Discovered During Preflight | Resolution Implemented Locally |
|---|---|---|
| **JWT Verification (`SUPABASE_JWT_SECRET`)** | Live read-only check of `https://andshonhztmlimdgpmmh.supabase.co/auth/v1/.well-known/jwks.json` confirmed Supabase issues **asymmetric `ES256` (P-256)** tokens (`kid: 6762c185-...`). | **`SUPABASE_JWT_SECRET` is NOT required.** `worker/lib/auth.ts` verifies ES256/RS256 via cached JWKS with strict `iss` & `aud` checks (preventing cross-project token replay) plus official `GET /auth/v1/user` fallback. |
| **TOCTOU Race During Finalization** | Previously `getObjectRange()` and `copyObject()` did not pin the object's `ETag`, leaving a narrow window where an attacker with the 120s presigned PUT URL could swap bytes between validation and promotion. | `CloudflareR2StorageAdapter` now passes native `onlyIf: { etagMatches }` + size verification on both validation read and promotion copy; `AssetService` rejects tampering with `409 UPLOAD_MODIFIED_DURING_FINALIZATION`, deletes the temp object, and releases quota. |
| **Concurrent Finalization & Promotion Peak Headroom** | Concurrent `/finalize` calls could race on temp deletion, and transient temp+final coexistence briefly occupies `2x` the file size in R2. | `AssetService` handles concurrent finalization races idempotently; both `p2_reserve_asset_upload` SQL RPC and `MemoryAssetRepository` now reserve `2x` transient peak headroom against the 9 GiB global cap. |
| **Standalone HTML Export Portability** | Synchronously resolving `pf-asset://<uuid>` emitted 15-minute expiring R2 SigV4 URLs into downloaded HTML files. | Added `exportAssetInliner.ts` (`downloadStandaloneHtmlWithAssets`) to inline private `pf-asset://` images as durable `data:<mime>;base64,...` URIs in a cloned export snapshot (never mutating editor state); `buildStandaloneHtml` refuses to emit raw `pf-asset://` or `X-Amz-Signature=` URLs. |
| **Staging Isolation** | `wrangler.jsonc` had no dedicated `env.staging` target or R2 namespace separation. | Added isolated `env.staging` (`portforyow-app-staging`) in `wrangler.jsonc` plus optional server-controlled `R2_KEY_PREFIX` (`staging/`). |

---

## 2. Recommended Isolated Staging Topology (`\$0/month`)

### A. Staging Database (Verified Available Free Slot)
- Live read-only inspection confirmed you currently use **1 of 2** Supabase Free projects (`andshonhztmlimdgpmmh` — `PortForYow`, `ap-south-1`).
- **Recommendation**: Create a second free Supabase project (`PortForYow-Staging`, `ap-south-1`) to test `20261223130819_create_portfolios_table.sql`, `20261228000001_phase1_security_hygiene.sql`, and `20261230000001_phase2_asset_engine.sql` against real PostgreSQL 17, real RLS, real RPC locking, and real Google OAuth — **zero risk to the existing `PortForYow` project**.
- *(Alternative if you prefer local Postgres first: install PostgreSQL 17 client tools + Docker Desktop + Supabase CLI for `supabase start`.)*

### B. Staging Cloudflare R2 Storage (Choose One Before Approval)
- **Option 1 (Recommended — Strongest Isolation, `\$0`)**: Create a dedicated private staging R2 bucket (e.g., `portforyow-staging-assets`) with bucket-scoped staging API credentials, and set `R2_KEY_PREFIX=""` in `wrangler.jsonc` staging vars. Zero risk of staging CORS or tests ever touching your primary bucket or `platform/*` assets.
- **Option 2 (Zero Extra Buckets, `\$0`)**: Reuse your existing private R2 bucket with `R2_KEY_PREFIX="staging/"` in `env.staging` so all staging objects are strictly confined under `staging/users/{userId}/...` (preserving `platform/*` and future production `users/*`). Requires adding the staging `workers.dev` origin to the existing bucket's CORS rules.

### C. Dedicated Staging Worker
- Configured in `wrangler.jsonc` under `env.staging` (`name: "portforyow-app-staging"`), completely separate from production (`portforyow-app`) and Vercel Hobby (`portforyow.vercel.app`).

---

## 3. Exact Environment Variable Placement Matrix

| Variable | Frontend Build (`.env.staging` / Vite) | Local Worker (`.dev.vars`, gitignored) | Staging Worker (`wrangler secret put --env staging`) | Required? |
|---|---|---|---|---|
| `VITE_SUPABASE_URL` | Yes (staging project URL) | No | No | Yes (public) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Yes (staging publishable/anon key) | No | No | Yes (public) |
| `VITE_ENABLE_R2_ASSETS` | Yes (`true` in staging build ONLY; `false` elsewhere) | No | No | Yes (public flag) |
| `SUPABASE_URL` | No | Yes (staging URL) | Yes (`wrangler secret put`) | **Yes** |
| `SUPABASE_SERVICE_ROLE_KEY` | **NEVER** | Yes (staging service role) | Yes (`wrangler secret put`) | **Yes** |
| `SUPABASE_JWT_SECRET` | **NEVER** | **Not required** | **Not required** | **No** (verified ES256 JWKS) |
| `R2_ACCOUNT_ID` | **NEVER** | Yes | Yes (`wrangler secret put`) | **Yes** |
| `R2_BUCKET_NAME` | **NEVER** | Yes (staging bucket) | Yes (`wrangler secret put`) | **Yes** |
| `R2_ENDPOINT` | **NEVER** | Yes (`https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com`) | Yes (`wrangler secret put`) | **Yes** |
| `R2_ACCESS_KEY_ID` | **NEVER** | Yes (staging bucket-scoped key) | Yes (`wrangler secret put`) | **Yes** |
| `R2_SECRET_ACCESS_KEY` | **NEVER** | Yes (staging bucket-scoped secret) | Yes (`wrangler secret put`) | **Yes** |

---

## 4. Exact Manual Secret Configuration Steps & `wrangler secret put` Side Effects

> **Critical Wrangler Side-Effect Warning:**
> - `wrangler secret put <NAME> --env staging` **immediately creates and activates a new deployment** on an existing Worker — AND fails if `portforyow-app-staging` has not been deployed once yet.
> - **Safe Sequence**: Deploy `portforyow-app-staging` FIRST with `FLAG_R2_UPLOADS="false"` (and `UPLOADS_KILL_SWITCH="false"`), set all 7 secrets via `wrangler secret put --env staging` (or upload together with `wrangler secret bulk --env staging` to trigger only ONE deployment instead of 7!), and only flip `FLAG_R2_UPLOADS="true"` once secrets, R2 binding, CORS, and staging DB migrations are verified.

Run locally in your own terminal (never paste values into chat):

```powershell
# 1. Authenticate Wrangler to your dedicated PortForYow Cloudflare account
npx wrangler login

# 2. Initial dark-launch deploy of staging Worker (FLAG_R2_UPLOADS is still "false")
npm run build
npx wrangler deploy --env staging

# 3. Configure all 7 staging Worker secrets interactively (never echoed to chat or Git)
npx wrangler secret put SUPABASE_URL --env staging
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY --env staging
npx wrangler secret put R2_ACCOUNT_ID --env staging
npx wrangler secret put R2_BUCKET_NAME --env staging
npx wrangler secret put R2_ENDPOINT --env staging
npx wrangler secret put R2_ACCESS_KEY_ID --env staging
npx wrangler secret put R2_SECRET_ACCESS_KEY --env staging
```

---

## 5. Controlled Live Integration Checklist (Executed ONLY After Approval)

1. **Staging DB Validation**: Apply all 3 migrations to `PortForYow-Staging`, verify RLS rejects direct client writes to `assets`/`user_storage_usage`/`platform_controls`, verify `p2_*` RPCs reject `anon`/`authenticated` calls, verify backup/restore with `scripts/db-backup.ps1`.
2. **Staging R2 CORS**: Apply [docs/operations/R2_CORS_CONFIG.json](./R2_CORS_CONFIG.json) (with exact `portforyow-app-staging.<subdomain>.workers.dev` origin) while keeping the bucket strictly private.
3. **Auth & Existing Flows**: Configure `https://portforyow-app-staging.<subdomain>.workers.dev/**` in staging Supabase Auth Redirect URLs + Google OAuth; verify Google OAuth login & existing portfolio saving.
4. **Live R2 & Security Tests (2 small test accounts, < 50 KB test PNGs)**:
   - Authorized upload → verify temp object promoted & deleted, final object exists under expected prefix, SigV4 interoperates with real R2.
   - Authorized retrieval, expired URL refresh, and browser CORS headers.
   - Cross-user rejection (Account B blocked with `403` on Account A's asset).
   - Presigned PUT replay / TOCTOU rejection + spoofed SVG rejection + oversized upload rejection.
   - Reference-protected deletion (`409 ASSET_IN_USE`), force-detach, and `retained_deleted_bytes` cleanup reconciliation.
   - Emergency `UPLOADS_KILL_SWITCH=true` immediate `503` verification.
   - Measure actual Worker edge CPU time via `npx wrangler tail --env staging` (confirm `< 10 ms` Free limit).
5. **Feature-Enabled Regression Test (`VITE_ENABLE_R2_ASSETS=true` in staging build only)**:
   - Verify upload, styling, drag/resize, asymmetric corners, save/reopen, expired URL reload, undo/redo, desktop/mobile switch, Preview mode, and standalone HTML export (zero `pf-asset://`, zero expiring R2 URLs, legacy Base64 & external URLs preserved).
6. **Production Cutover (Separate Future Approval Required)**:
   - Only after staging passes 100% and a verified `pg_dump` backup of `andshonhztmlimdgpmmh` is saved, request separate approval to apply `20261228000001_phase1_security_hygiene.sql` and `20261230000001_phase2_asset_engine.sql` to live Supabase.
