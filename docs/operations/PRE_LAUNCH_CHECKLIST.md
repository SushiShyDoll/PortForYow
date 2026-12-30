# PortForYow — Pre-Launch Operational & Security Checklist

**Status:** Active Tracking Document (Phase 2 Closure Baseline — `feat/component-customization`)
**Constraint:** Zero-Budget MVP (`$0/month` recurring infrastructure spend) with single hosted Supabase Free project (`andshonhztmlimdgpmmh`) and private Cloudflare R2 storage.

This checklist records every remaining operational, security, and verification task that MUST be completed before opening a controlled 20-user private beta or cutting over production hosting to Cloudflare Workers.

---

## 1. Full Database Restoration Drill *(Pending)*

- **Current Status:** Logical custom-format backup (`backups/portforyow-20261230-231211.dump`, `130,733 B`, verified via `pg_restore --list` and SHA-256 checksum) was created before applying Phase 1 & Phase 2 migrations. A full end-to-end restore into a disposable PostgreSQL 17 instance has **not yet been executed**.
- **Required Steps:**
  1. Provision an isolated local PostgreSQL 17 instance (local PG 17 service or `supabase start` via Docker Desktop — never touch live `andshonhztmlimdgpmmh`).
  2. Restore the latest `.dump` archive via `pg_restore --clean --if-exists --no-owner --no-privileges`.
  3. Verify table counts (`auth.users`, `public.portfolios`, `public.assets`, `public.platform_controls`), RLS policies, `SECURITY DEFINER` RPC grants, and migration versions in `supabase_migrations.schema_migrations`.
  4. Record restore duration (RTO), any role/extension warnings, and sign off in `docs/operations/DATABASE_BACKUPS.md`.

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

## 5. Worker Per-Request CPU Optimization Before Beta *(Recommended Before 20-User Beta)*

- **Current Status:** Post-`CryptoKey`-cache live staging benchmarks (`24` captured requests, `outcome: "ok"` on `24/24`, zero `exceededCpu` errors) measured:
  - `POST /api/v1/assets/upload-url`: `4–19 ms` (median `11 ms`)
  - `POST /api/v1/assets/:id/finalize` (`200 OK`): `10–25 ms` (median `18.5 ms`)
  - `GET /api/v1/assets/:id/url`: `4–13 ms` (median `9 ms`)
  - `POST /api/v1/assets/sign-read`: `11–19 ms` (median `13 ms`)
- **Finding:** Although Cloudflare Workers Free allowed burst execution up to `25 ms` without terminating requests during low-volume testing, `finalize` and `sign-read` sit above the nominal `10 ms` Free-tier CPU limit (and the `7 ms` safety headroom target in `COST_ANALYSIS.md`).
- **Required Steps Before Opening Beta:**
  1. Cache the UTC-day-scoped SigV4 derived signing `CryptoKey` (`kSigning`) in `worker/storage/sigv4.ts` (reducing 5 `importKey` + 5 `sign` calls per presigned URL to 1 `sign` call).
  2. Consolidate sequential PostgREST RPC round-trips in `AssetService.finalizeUpload` (combining finalize + R2 operation counters into a single RPC where practical).
  3. Re-benchmark via `wrangler tail --env staging --format json`. If `finalize` still exceeds `10 ms` under beta concurrency, track the trigger-driven `$5/month` Cloudflare Workers Paid upgrade gate (explicit owner approval required).

---

## 6. Supabase Auth Security Advisor Remediation *(Pending — Owner Dashboard Toggle)*

- **Current Status:** Supabase Security Advisor flagged **Leaked Password Protection Disabled** (Auth configuration setting, not controllable via SQL migrations).
- **Required Steps:**
  1. In **Supabase Dashboard → Authentication → Providers / Attack Protection**, enable **Leaked Password Protection** (`HaveIBeenPwned` check) if available on the active Supabase Free tier, or verify its plan eligibility and document status.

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
