# PortForYow — Phase 2B Live Integration & Approval Plan

**Status:** Awaiting explicit project owner approval. Zero live R2 operations, zero remote Supabase migrations, and zero production/staging Worker deployments have been executed during Phase 2A.

---

## 1. Required Server-Side Secrets & Environment Variables

Configure strictly via `wrangler secret put <NAME>` (or gitignored `.dev.vars` for local testing). **Never** expose via `VITE_*` or commit to Git:

| Variable | Scope | Purpose |
|---|---|---|
| `SUPABASE_URL` | Worker secret / var | Supabase project URL (`https://andshonhztmlimdgpmmh.supabase.co`) for JWKS & PostgREST RPCs |
| `SUPABASE_SERVICE_ROLE_KEY` | Worker secret | Executes server-only `p2_*` atomic storage RPCs (`service_role`) |
| `SUPABASE_JWT_SECRET` | Worker secret *(optional)* | Needed only if Supabase issues HS256 JWTs; ES256/RS256 tokens auto-verify via JWKS |
| `R2_ACCOUNT_ID` | Worker secret | Dedicated Cloudflare account ID |
| `R2_BUCKET_NAME` | Worker secret | Prepared private R2 bucket name |
| `R2_ENDPOINT` | Worker secret | `https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com` |
| `R2_ACCESS_KEY_ID` | Worker secret | Bucket-scoped R2 S3 API access key ID |
| `R2_SECRET_ACCESS_KEY` | Worker secret | Bucket-scoped R2 S3 API secret key |

Frontend flag (public non-secret boolean, keep `false` until Phase 2B smoke tests pass):
- `VITE_ENABLE_R2_ASSETS=true`

---

## 2. Cloudflare Worker R2 Binding & Cron Configuration

In `wrangler.jsonc` (currently commented out until approval):
```jsonc
"r2_buckets": [
  {
    "binding": "PORTFOLIO_ASSETS",
    "bucket_name": "<YOUR_PRIVATE_R2_BUCKET_NAME>"
  }
],
"triggers": {
  "crons": ["0 3 * * *"]
}
```

Recommended R2 Bucket Lifecycle Rule (Cloudflare Dashboard → R2 → Bucket → Settings → Object Lifecycle Rules):
- Prefix: `users/` + subfolder `temporary/` (or prefix rule per user / general temporary cleanup handled daily by Worker cron `0 3 * * *`). Note: Cloudflare R2 lifecycle rules support prefix matching, and the Worker's daily `scheduled()` cron already sweeps expired `pending` temporary objects and 7-day soft-deleted objects atomically with Postgres quota accounting.

---

## 3. Proposed Restrictive R2 CORS Configuration

Stored in [docs/operations/R2_CORS_CONFIG.json](./R2_CORS_CONFIG.json).
Before applying to the private R2 bucket:
1. Replace `https://<YOUR_WORKER_SUBDOMAIN>.workers.dev` with your exact staging/production Workers origin.
2. Remove `http://localhost:5173` / `http://127.0.0.1:*` when hardening for production-only traffic if desired.
3. Keep the R2 bucket **100% private** (never enable Public Development URL or public access). CORS does not replace SigV4 presigned URL authorization.

---

## 4. Database Migrations Awaiting Owner Approval

Apply strictly in order AFTER taking a fresh PostgreSQL backup (`.\scripts\db-backup.ps1 -Action backup`):

1. `supabase/migrations/20261228000001_phase1_security_hygiene.sql`
   - Revokes `EXECUTE` on `public.rls_auto_enable()` from `PUBLIC`, `anon`, and `authenticated` (closes Advisors `0028`/`0029`).
2. `supabase/migrations/20261230000001_phase2_asset_engine.sql`
   - Creates `platform_controls`, `beta_invites`, `user_storage_usage`, `assets`, `asset_references`, `rate_limit_counters`, strict RLS policies, and `service_role`-only atomic `p2_*` RPCs.
   - Leaves `platform_controls.enable_r2_uploads = false` and `require_beta_admission = false` by default until explicitly toggled.

---

## 5. Backup & Rollback Procedures

### Pre-Flight Backup
```powershell
$env:SUPABASE_DB_URL = "postgresql://postgres:<PASSWORD>@<HOST>:5432/postgres?sslmode=require"
.\scripts\db-backup.ps1 -Action backup
.\scripts\db-backup.ps1 -Action verify -DumpFile .\backups\portforyow-<TIMESTAMP>.dump
Remove-Item Env:SUPABASE_DB_URL
```

### Instant Emergency Rollback (Zero Data Loss)
1. **Immediate Upload Halt (0 redeploy)**: Set `uploads_kill_switch = true` in `public.platform_controls` OR set `UPLOADS_KILL_SWITCH=true` on the Worker.
2. **Frontend Fallback**: Keep `VITE_ENABLE_R2_ASSETS=false` so Studio immediately falls back to existing local upload behavior without breaking legacy Base64 or external URLs.
3. **Worker Rollback**: `npx wrangler rollback`.
4. **Database Rollback**: Embedded reversible `DROP FUNCTION` / `DROP TABLE` block at the top of `20261230000001_phase2_asset_engine.sql` (safe before production assets exist) or restore from pre-migration `pg_dump`.

---

## 6. Phase 2B Live Staging Integration Test Plan (After Approval)

1. Deploy staging Worker with secrets + `PORTFOLIO_ASSETS` R2 binding + `FLAG_R2_UPLOADS=true`.
2. Measure real edge CPU time via `npx wrangler tail` across:
   - `GET /api/v1/health`
   - `POST /api/v1/assets/upload-url` (JWT verify + Postgres RPC + SigV4 PUT sign)
   - `POST /api/v1/assets/:id/finalize` (R2 `head` + 1 KB `get` range + binary header validation + R2 `copy` + `delete` + Postgres finalize + SigV4 GET sign)
   - `GET /api/v1/assets/:id/url`
   - Confirm all invocations stay safely under Cloudflare Workers Free's **10 ms CPU** cap.
3. Verify live end-to-end with two real test accounts (User A & User B):
   - Authorized upload of real PNG/WebP from browser → verify object lands ONLY in `users/{userA}/images/{assetId}.{ext}` and `temporary/` is cleaned.
   - Verify direct unauthenticated GET on R2 URL returns `403`.
   - Verify User B requesting User A's `assetId` returns `403 FORBIDDEN`.
   - Verify spoofed `.svg` renamed `.png` is rejected with `400` and temp object deleted.
   - Verify soft-delete + reference protection (`409 ASSET_IN_USE`) + `retained_deleted_bytes` reconciliation.
   - Verify Studio save + reload resolves `pf-asset://<uuid>` seamlessly while keeping `portfolios.data` free of expiring URLs.
   - Verify Google OAuth login & existing Supabase portfolio saving on staging origin.
