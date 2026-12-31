# PortForYow — Pre-Launch Operational & Security Checklist

**Status:** Active Tracking Document (Phase 4 Closure Baseline — `feat/component-customization`)
**Constraint:** Zero-Budget MVP (`$0/month` recurring infrastructure spend) with single hosted Supabase Free project (`andshonhztmlimdgpmmh`) and private Cloudflare R2 storage.

This checklist records every remaining operational, security, and verification task that MUST be completed before opening a controlled 20-user private beta or cutting over production hosting to Cloudflare Workers.

---

## 1. Full Database Restoration Drill *(Pending)*

- **Current Status:** The pre-migration logical backup (`backups/portforyow-20261230-231211.dump`, `130,733 B`, verified via `pg_restore --list` and SHA-256 checksum) captured the pre-Phase-2 schema. A **fresh post-Phase-2 logical backup** (including Phase 1 security hygiene and Phase 2 Asset Engine schema, tables, RLS policies, and RPCs) MUST be taken before any Phase 3 live migration, and a full end-to-end restore into an isolated PostgreSQL 17 instance has **not yet been executed**.
- **Required Steps:**
  1. Run `scripts/db-backup.ps1` to capture a current post-Phase-2 logical backup including `public.assets`, `asset_references`, `user_storage_usage`, `platform_controls`, `beta_invites`, `rate_limit_counters`, `auth.*`, and `supabase_migrations.schema_migrations`.
  2. Provision an isolated local Supabase stack (`supabase start` via Docker Desktop, which includes Supabase's managed roles `anon`, `authenticated`, `service_role`, `supabase_auth_admin`, `postgres`) or an isolated PostgreSQL 17 instance with those roles pre-created — never touch live `andshonhztmlimdgpmmh`.
  3. **Full-Fidelity Ownership & Privilege Restore (Preferred on Supabase Local Stack):**
     - Restore WITHOUT `--no-owner --no-privileges` (using `pg_restore --clean --if-exists --exit-on-error` against the Supabase local stack) so object ownership, `SECURITY DEFINER` function owners, and explicit `GRANT`/`REVOKE` ACLs are restored directly from the archive.
     - Note: `--no-owner --no-privileges` is ONLY for quick data-only inspection on a vanilla local PostgreSQL server lacking Supabase's managed roles, and MUST be followed by re-applying `supabase/migrations/*.sql` ACL/grant statements if used for security verification.
  4. Verify restored data AND security posture:
     - Row counts across `auth.users`, `public.portfolios`, `public.assets`, `public.platform_controls`, and `supabase_migrations.schema_migrations`.
     - Required PostgreSQL roles (`anon`, `authenticated`, `service_role`, `postgres`), object ownership (`pg_tables.tableowner`, `pg_proc.proowner`), and table/function `GRANT`/`REVOKE` permissions (confirming `anon`/`authenticated` CANNOT execute `rls_auto_enable()` or `p2_*` `SECURITY DEFINER` RPCs, and `service_role` CAN).
     - Active RLS (`relrowsecurity = true`) and policy definitions on every `public.*` table.
  5. Record restore duration (RTO), any role/extension warnings, and sign off in `docs/operations/DATABASE_BACKUPS.md`.

---

## 2. Automated Backup Scheduling *(Pending)*

- **Current Status:** Manual backup workflow (`scripts/db-backup.ps1` using PostgreSQL 17 `pg_dump` over Supabase IPv4 Session Pooler) is verified, but runs only on demand.
- **Required Steps:**
  1. Schedule an automated weekly logical backup (e.g., encrypted `pg_dump` via private GitHub Actions scheduled workflow with repository secrets, or Windows Task Scheduler on maintainer workstation) at `$0` cost.
  2. Encrypt backup artifacts at rest before any off-machine storage and retain a 4-week rolling window.
  3. Add backup failure alerting (email/GitHub Action failure notification) and run a quarterly restoration drill.

---

## 3. Scheduled Asset Cleanup Verification *(Pending — Cron Disabled)*

- **Current Status:** `AssetService.runCleanup()` is implemented and unit-tested locally, while `wrangler.jsonc` `triggers.crons` remains **commented out / disabled** per single-Supabase safety guardrails.
- **Required Steps:**
  1. Before uncommenting `"crons": ["0 3 * * *"]` in `wrangler.jsonc`, verify that `runCleanup()` strictly targets only the active Worker environment's R2 bucket and `R2_KEY_PREFIX`, and never purges objects belonging to another environment sharing the Supabase database.
  2. Run a controlled staging dry-run and live purge test with:
     - 1 expired `pending` reservation (`expires_at < now()`), verifying reservation release and temp object deletion.
     - 1 `deleted` asset past its 7-day retention window, verifying physical R2 deletion and `retained_deleted_bytes` decrement.
     - 1 active `verified` asset, proving untouched preservation.
  3. Confirm scheduled Worker execution stays within Cloudflare Workers Free CPU limits and zero-error `wrangler tail` logs.

---

## 4. Google OAuth Browser Verification on Staging *(Pending)*

- **Current Status:** Email/password sign-in, session persistence, and ES256 JWKS verification were verified live on `https://portforyow-app-staging.portforyow.workers.dev` via real Chromium automation. Interactive Google OAuth sign-in has **not yet been verified** on the staging Cloudflare Worker origin.
- **Required Steps:**
  1. Add `https://portforyow-app-staging.portforyow.workers.dev/**` to **Supabase Dashboard → Authentication → URL Configuration → Redirect URLs**.
  2. Confirm Google Cloud OAuth consent screen / authorized origins and Supabase callback URL remain valid.
  3. Manually complete a full browser Google OAuth sign-in flow on `https://portforyow-app-staging.portforyow.workers.dev/login`, verify redirect to `/portfolios`, open Studio, and verify cloud portfolio save + reload.

---

## 5. Worker Per-Request CPU Optimization & Pre-Beta Performance Hardening *(Hardening Required Before Beta)*

- **Completed Pre-Phase 3 Optimization (`portforyow-app-staging` version `3fd23a30`):**
  - Added UTC-day-scoped SigV4 `kSigning` `CryptoKey` cache in `worker/storage/sigV4.ts` (SHA-256 credential isolation, strict UTC midnight expiration, bounded to 8 entries).
  - Coalesced per-request R2 operation metrics in `worker/index.ts` (eliminated 4 redundant HTTPS TLS round-trips per `finalize`).
  - Eliminated redundant post-finalize `getAssetById` fetch, batched `sign-read` into 1 PostgREST `id=in.(...)` query, and replaced Worker `zod` validators with strict zero-dependency guards (Worker bundle shrunk **11.5x**: `833.30 KiB` → **`72.69 KiB`** / `17.30 KiB` gzip).
- **Phase 4 Controlled Live Staging Telemetry (`portforyow-app-staging` version `a586baae`, `wrangler tail --format json`, `0` `exceededCpu` errors):**
  - `GET /api/v1/health` (`n=3`): **0 ms** median (`0–1 ms` CPU, `0–1 ms` wall).
  - `GET /api/v1/assets` (`n=3`): **8 ms** median (`4–9 ms` CPU, `124–619 ms` wall).
  - `POST /api/v1/assets/sign-read` (**10 assets**, `n=5`): **7 ms** median (`5–13 ms` CPU, `206–265 ms` wall).
  - `POST /api/v1/assets/sign-read` (**20 assets**, `n=5`): **6 ms** median (`4–13 ms` CPU; earlier cold burst `20 ms`, `399–659 ms` wall).
  - `POST /api/v1/assets/sign-read` (**30 assets**, `n=5`): **5 ms** median (`4–8 ms` CPU, `179–456 ms` wall).
  - `POST /api/v1/assets/upload-url` (`n=1`, 68 B PNG): **11 ms** CPU (`182 ms` wall).
  - `POST /api/v1/assets/:id/finalize` (`n=1`, 68 B PNG): **18 ms** CPU (`1,243 ms` wall).
- **Pre-Beta Performance Hardening Requirement (Mandatory Before 20-User Beta):**
  - While warm batched `sign-read` (10–30 assets) stayed well within budget (`5–7 ms` median CPU) and Cloudflare Workers Free tolerated occasional `11–20 ms` edge bursts without `1102 exceededCpu`, `upload-url` (`11 ms`), `finalize` (`18 ms`), and cold/JWKS spikes on `sign-read` (`13–20 ms`) exceed the 10 ms Free-plan CPU guideline.
  - Furthermore, Phase 4 staging benchmarks used tiny disposable payloads (`68 B` PNGs, `~5 KB` WebMs) and small sample sizes (`n=1` for `upload-url`/`finalize`, `n=5` for `sign-read`).
  - **Required Pre-Beta Verification & Hardening Steps:**
    1. Run a larger-sample (`n >= 30` cold + warm requests per endpoint) staging benchmark using **representative asset sizes** (2–8 MB JPEG/WebP images and 5–20 MB MP4/WebM direct videos) alongside concurrent `upload-url`, `finalize`, and 10/20/30-asset `sign-read` traffic.
    2. Reduce Worker CPU overhead in `finalize` and `upload-url` before considering paid plans (e.g., fold `getUserStorageUsage` into `p2_finalize_asset_upload`, minimize JSON serialization/cloning and PostgREST round-trips, and verify warm JWKS cache hit rate).
    3. Keep Cloudflare Workers Free during pre-beta; only activate Cloudflare Workers Paid (`$5/month`) with explicit owner approval if hardened `finalize`/`upload-url`/`sign-read` still triggers `exceededCpu` under representative beta load.
  - **Usage Accounting Note:** Application-level test counters in `public.platform_controls` (`r2_class_a_ops_month`, `r2_class_b_ops_month`) were reset to `0` after staging cleanup, while **actual Cloudflare R2 provider consumption** during Phase 4 staging (`80` Class A ops, `1,225` Class B ops, `18,189 B` peak disposable uploads — `0.008%` / `0.012%` of Free Tier monthly allowances) remains permanently recorded in Cloudflare's provider billing/analytics dashboard and must always be tracked independently from app-level counters.

---

## 6. Supabase Auth Leaked Password Protection *(Paid-Plan Limitation — Do Not Upgrade)*

- **Current Status:** Supabase Security Advisor flags **Leaked Password Protection Disabled** (`HaveIBeenPwned` check).
- **Plan Constraint:** Supabase restricts Leaked Password Protection to paid plans (**Pro and above**). Under PortForYow's Zero-Budget MVP policy (`$0/month`), **do NOT upgrade the Supabase subscription** solely for this toggle.
- **MVP Compensating Controls:**
  - Prioritize **Google OAuth** as the primary beta authentication path.
  - Enforce server-side invite-only beta admission (`public.beta_invites`) and strict RLS isolation on all user records.
  - Re-evaluate enabling Leaked Password Protection only if/when PortForYow hits a Phase 7 trigger for Supabase Pro.

---

## 7. Portfolio `asset_references` Automatic Sync *(Completed & Verified Live in Phase 3/4)*

- **Current Status:** `p3_save_portfolio_with_assets` atomically validates asset ownership and synchronizes `public.asset_references` on every save, and `isAtomicSaveRpcEnabled()` automatically activates whenever `VITE_ENABLE_R2_ASSETS=true`. Verified live in Phase 4 staging (`409 ASSET_IN_USE` blocked deletion of referenced PNGs in both the Asset Library UI and Worker API).

---

## 8. Single-Supabase Production Cutover Guardrails *(Requires Explicit Owner Approval)*

- **Constraint:** Only one hosted Supabase project (`andshonhztmlimdgpmmh`) exists during pre-launch development.
- **Non-Negotiable Rules:**
  1. Never run Staging and Production Asset Engines concurrently against the same Supabase database.
  2. Keep `portforyow-app-staging` `FLAG_R2_UPLOADS = "false"` and `public.platform_controls.enable_r2_uploads = false` when idle.
  3. Before any future production cutover:
     - Verify `portforyow` production bucket (`R2_KEY_PREFIX = "portforyow-assets/"`) has private visibility, restrictive production-origin CORS, and separate production-scoped Worker secrets.
     - Verify production `wrangler deploy` only after Phase 6 cutover approval, fresh verified database backup, and full regression suite pass.
