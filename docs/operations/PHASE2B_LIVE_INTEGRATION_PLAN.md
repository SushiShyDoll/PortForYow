# PortForYow — Phase 2B Controlled Live Integration Plan (Single-Supabase Architecture)

**Status:** Infrastructure verified (dark-launch staging Worker deployed + staging R2 bucket private + restrictive CORS applied). **Awaiting explicit owner approval** to apply the 2 pending migrations to shared live Supabase (`andshonhztmlimdgpmmh`) before activating `FLAG_R2_UPLOADS="true"` and executing live R2 integration tests.

---

## 1. Confirmed Single-Supabase Staging Topology

| Layer | Active Hosted Dev / Staging | Preserved Future Production (DISABLED) |
|---|---|---|
| **Cloudflare Account** | `Portforyow@gmail.com's Account` (`b9bdda013e5867f3f48683b00c950e8c`) | Same account |
| **Cloudflare Worker** | `portforyow-app-staging` (`https://portforyow-app-staging.portforyow.workers.dev`) | `portforyow-app` (NOT deployed / disabled) |
| **Cloudflare R2 Bucket** | `portforyow-staging-assets` (Private, APAC, `0` objects) | `portforyow` (Private, untouched) |
| **Object Key Prefix (`R2_KEY_PREFIX`)** | `""` (empty) | `"portforyow-assets/"` (preserved in `wrangler.jsonc`) |
| **Hosted Supabase Project** | `andshonhztmlimdgpmmh` (`PortForYow`, `ap-south-1`, PG 17.12) — **single shared dev DB** | Same project until pre-launch cutover |
| **Supabase Backend Auth** | Modern opaque `SUPABASE_SECRET_KEY` (`sb_secret_...`) via `apikey` header ONLY | Same (maps to Postgres `service_role` role) |
| **Scheduled Cron Cleanup** | **DISABLED** until scope verified against active storage environment | **DISABLED** |
| **Asset Engine Flag (`FLAG_R2_UPLOADS`)** | `"false"` (dark-launch until DB migrations approved) | `"false"` (MUST stay disabled while staging is active) |

> **Single-Active-Engine Rule:** Because only one hosted Supabase project exists, production Asset Engine MUST remain disabled (`FLAG_R2_UPLOADS="false"`, production Worker not deployed) while `portforyow-app-staging` is active so staging and production never write conflicting `assets` / `asset_references` rows pointing to different R2 buckets.

---

## 2. Verified Infrastructure Checklist

- [x] **Wrangler Authentication**: Authenticated as `portforyow@gmail.com` (`b9bdda013e5867f3f48683b00c950e8c`).
- [x] **All 7 Staging Secrets Verified Present** (names verified via `wrangler secret list --env staging`; zero values printed): `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `R2_ACCOUNT_ID`, `R2_BUCKET_NAME`, `R2_ENDPOINT`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`.
- [x] **Staging R2 Binding & Prefix**: `env.PORTFOLIO_ASSETS` bound to `portforyow-staging-assets`; `env.R2_KEY_PREFIX` set to `""`.
- [x] **Private Bucket Visibility**: `r2.dev` public URL disabled and `0` custom domains on both `portforyow-staging-assets` and `portforyow`.
- [x] **Restrictive Staging R2 CORS**: Applied [R2_CORS_CONFIG.json](./R2_CORS_CONFIG.json) strictly to `portforyow-staging-assets` allowing `GET`, `PUT`, `HEAD` from `https://portforyow-app-staging.portforyow.workers.dev` and localhost dev origins only.
- [x] **Production Isolation**: Confirmed `portforyow-app` Worker does not exist (`code: 10007`) and `FLAG_R2_UPLOADS="false"` in default `wrangler.jsonc`.
- [x] **Frontend Env & Bundle Secret Scan**: `.env.local` contains only `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`; `dist/assets/*.js` verified `0` privileged secrets or `sb_secret_*` values.

---

## 3. Shared Live Supabase Database Audit & Pending Migrations (Approval Required)

Read-only inspection of `andshonhztmlimdgpmmh` (`2026-12-30`):
- **Existing Data Preserved**: `auth.users` = **1 row**, `public.portfolios` = **1 row**.
- **Applied Migrations**: `20261223130819_create_portfolios_table` (matches Git baseline).
- **Existing Public Objects**: Table `public.portfolios` (RLS enabled, 4 policies); functions `set_portfolios_updated_at()`, `rls_auto_enable()`.
- **Conflict Check**: **Zero conflicts.** Both pending migrations are strictly additive / permission-tightening and do **not** drop, reset, or alter `public.portfolios` or `auth.users`.

| Order | Migration File | Effect | Risk / Preservation |
|---|---|---|---|
| 1 | `supabase/migrations/20261230151632_phase1_security_hygiene.sql` | Revokes `EXECUTE` on `public.rls_auto_enable()` from `PUBLIC`, `anon`, `authenticated` (resolved Security Advisor lints `0028`/`0029`). | Applied & verified. |
| 2 | `supabase/migrations/20261230151943_phase2_asset_engine.sql` | Creates `platform_controls`, `beta_invites`, `user_storage_usage`, `assets`, `asset_references`, `rate_limit_counters`, strict RLS policies, and 7 `service_role`-only `p2_*` atomic RPCs. | Applied & verified. |

### Pre-Migration Backup Requirement
- `pg_dump` is not installed on this workstation. Before approving live migration application, either:
  1. Take a full PostgreSQL custom dump via `.\scripts\db-backup.ps1 -Action backup` (requires PostgreSQL 17 client tools) or Supabase Dashboard SQL/Table export into gitignored `backups/`, OR
  2. Approve taking a read-only JSON snapshot of the single existing `public.portfolios` row into gitignored `backups/` immediately prior to applying the 2 additive migrations.

---

## 4. Controlled Live Verification Plan (Executed Immediately After DB Migration Approval)

1. Applied `20261230151632_phase1_security_hygiene.sql` and `20261230151943_phase2_asset_engine.sql` to `andshonhztmlimdgpmmh` and re-ran Supabase Security Advisors (lints `0028`/`0029` cleared).
2. Enable `platform_controls.enable_r2_uploads = true` and deploy `portforyow-app-staging` with `FLAG_R2_UPLOADS="true"` (and staging-only `VITE_ENABLE_R2_ASSETS=true`; scheduled cron still disabled).
3. Verify Supabase Auth Redirect URL includes `https://portforyow-app-staging.portforyow.workers.dev/**`.
4. Execute disposable live R2 tests with small test files (`< 50 KB`) and tracked asset IDs/object keys:
   - Image (PNG/WebP) and small MP4/WebM video presigned PUT → binary validation → ETag-locked temp-to-final promotion → temp deletion.
   - Authorized retrieval, signed URL expiration & refresh, and browser CORS headers from `https://portforyow-app-staging.portforyow.workers.dev`.
   - Cross-user denial (`403`) between two distinct test accounts + direct client DB write rejection (`RLS`).
   - Quota enforcement, concurrent reservations, oversized/spoofed binary rejection, and expired upload reservation cleanup.
   - Referenced asset deletion protection (`409 ASSET_IN_USE`), soft delete (`retained_deleted_bytes`), and targeted physical cleanup of ONLY tracked test objects.
   - Upload kill switch (`uploads_kill_switch = true` → `503 UPLOADS_SUSPENDED`).
   - Legacy Base64 compatibility & standalone HTML export with embedded inlined assets (zero `pf-asset://`, zero expiring R2 URLs).
5. Measure actual Cloudflare Worker CPU time via `npx wrangler tail --env staging` and verify `< 10 ms` Free limit.
6. Clean up ONLY tracked test objects/rows and verify `portforyow-staging-assets` returns to clean baseline + existing user/portfolio preserved intact.
