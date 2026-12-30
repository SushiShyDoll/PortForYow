# PortForYow — Pre-Launch Operational & Security Checklist

**Status:** Active Tracking Document (Phase 2 Closure Baseline — `feat/component-customization`)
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

## 5. Worker Per-Request CPU Optimization & Remaining Tail-Jitter Risk *(Optimized — Monitor During Beta)*

- **Completed Pre-Phase 3 Optimization (`portforyow-app-staging` version `3fd23a30`):**
  - Added UTC-day-scoped SigV4 `kSigning` `CryptoKey` cache in `worker/storage/sigV4.ts` (SHA-256 credential isolation, strict UTC midnight expiration, bounded to 8 entries).
  - Coalesced per-request R2 operation metrics in `worker/index.ts` (eliminated 4 redundant HTTPS TLS round-trips per `finalize`).
  - Eliminated redundant post-finalize `getAssetById` fetch, batched `sign-read` into 1 PostgREST `id=in.(...)` query, and replaced Worker `zod` validators with strict zero-dependency guards (Worker bundle shrunk **11.5x**: `833.30 KiB` → **`72.69 KiB`** / `17.30 KiB` gzip).
- **Measured Live Staging Telemetry (20 requests: 1 cold + 4 warm cycles, `outcome: "ok"` on `20/20`, `0` `exceededCpu`):**
  - `POST /api/v1/assets/upload-url`: Cold **`4 ms`**, Warm **`1–2 ms`** (median **`2 ms`**, down from `11 ms`) — **meets `7 ms` headroom target**.
  - `GET /api/v1/assets/:id/url`: Cold **`5 ms`**, Warm **`2–5 ms`** (median **`2 ms`**, down from `9 ms`) — **meets `7 ms` headroom target**.
  - `POST /api/v1/assets/sign-read` (1–5 assets batched): Cold **`6 ms`**, Warm **`2–13 ms`** (median **`6 ms`**, 5-asset batch **`5 ms`**, down from `13 ms` for 1 asset) — **median meets `7 ms` target**.
  - `POST /api/v1/assets/:id/finalize` (`200 OK`): Cold **`8 ms`**, Warm **`4–12 ms`** (median **`8 ms`**, warm best **`4 ms`**, down from `18.5 ms`).
- **Remaining Performance Risk (Documented — Do Not Delay Phase 3):**
  - Multi-hop `finalize` (`head` + `getRange` + binary validation + `copy` + `delete` + PostgREST RPC + usage read + SigV4 sign) and occasional TLS/GC jitter on `sign-read` can still spike to `9–13 ms` on ~10–20% of invocations.
  - **Pre-Beta Realistic Load Verification Required:** Before opening the 20-user beta, benchmark realistic `POST /api/v1/assets/sign-read` batch sizes (**10, 20, and 30 assets** representing a full image-rich portfolio reload) alongside concurrent `finalize` requests under `wrangler tail --env staging --format json`. While Cloudflare Workers Free tolerated short `9–13 ms` bursts (`outcome: "ok"` on 20/20 requests), monitor for `exceededCpu` under realistic batch sizes. If tail spikes trigger `exceededCpu`, combine `finalize` + `getUserStorageUsage` into the single `p2_finalize_asset_upload` SQL RPC or activate the trigger-driven `$5/month` Cloudflare Workers Paid tier (requires explicit owner approval).

---

## 6. Supabase Auth Leaked Password Protection *(Paid-Plan Limitation — Do Not Upgrade)*

- **Current Status:** Supabase Security Advisor flags **Leaked Password Protection Disabled** (`HaveIBeenPwned` check).
- **Plan Constraint:** Supabase restricts Leaked Password Protection to paid plans (**Pro and above**). Under PortForYow's Zero-Budget MVP policy (`$0/month`), **do NOT upgrade the Supabase subscription** solely for this toggle.
- **MVP Compensating Controls:**
  - Prioritize **Google OAuth** as the primary beta authentication path.
  - Enforce server-side invite-only beta admission (`public.beta_invites`) and strict RLS isolation on all user records.
  - Re-evaluate enabling Leaked Password Protection only if/when PortForYow hits a Phase 7 trigger for Supabase Pro.

---

## 7. Portfolio `asset_references` Automatic Sync *(Scheduled for Phase 3/4 Persistence)*

- **Current Status:** `public.portfolios.data` stores only durable `pf-asset://<uuid>` references (verified live — zero expiring SigV4 URLs, zero Base64 blobs). The `public.asset_references` table and `409 ASSET_IN_USE` deletion guard are deployed and verified live, but Studio `saveToCloud()` does not yet automatically upsert/prune `public.asset_references` rows on every portfolio save.
- **Required Steps:**
  1. Wire `syncPortfolioAssetReferences(portfolioId, assetIds)` into the Phase 3/4 save pipeline (server-verified RPC or Worker save endpoint) so `409 ASSET_IN_USE` automatically protects every asset referenced by saved drafts, version snapshots, and published snapshots.

---

## 8. Single-Supabase Production Cutover Guardrails *(Requires Explicit Owner Approval)*

- **Constraint:** Only one hosted Supabase project (`andshonhztmlimdgpmmh`) exists during pre-launch development.
- **Non-Negotiable Rules:**
  1. Never run Staging and Production Asset Engines concurrently against the same Supabase database.
  2. Keep `portforyow-app-staging` `FLAG_R2_UPLOADS = "false"` and `public.platform_controls.enable_r2_uploads = false` when idle.
  3. Before any future production cutover:
     - Verify `portforyow` production bucket (`R2_KEY_PREFIX = "portforyow-assets/"`) has private visibility, restrictive production-origin CORS, and separate production-scoped Worker secrets.
     - Verify production `wrangler deploy` only after Phase 6 cutover approval, fresh verified database backup, and full regression suite pass.
