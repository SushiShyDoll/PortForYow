# PortForYow — Future Cloudflare Workers Hosting Migration Runbook

**Status:** Scaffolded & locally verified in Phase 1. **Production hosting has NOT been migrated yet** (Vercel Hobby remains active for non-commercial development until explicit owner approval).

---

## 1. Local Development & Verification

```powershell
# 1. Build the React + Vite SPA bundle into ./dist
npm run build

# 2. Run Cloudflare Worker + Static Assets locally
npx wrangler dev --port 8787 --local
```

Verify locally:
- `GET http://127.0.0.1:8787/` → `200 OK` (React SPA `index.html`)
- `GET http://127.0.0.1:8787/studio` → `200 OK` (SPA fallback)
- `GET http://127.0.0.1:8787/login` → `200 OK` (SPA fallback)
- `GET http://127.0.0.1:8787/portfolios` → `200 OK` (SPA fallback)
- `GET http://127.0.0.1:8787/api/v1/health` → `200 OK` JSON + security headers
- `GET http://127.0.0.1:8787/api/v1/config/runtime` → `200 OK` feature flags JSON

---

## 2. Pre-Migration Checklist (Requires Explicit Owner Approval)

1. **Authenticate Wrangler** (`npx wrangler login`) into the dedicated PortForYow Cloudflare account.
2. **Configure Production Secrets** (never stored in `wrangler.jsonc` or Git):
   ```powershell
   npx wrangler secret put SUPABASE_URL
   npx wrangler secret put SUPABASE_JWT_SECRET
   # Phase 2 only (when R2 is approved):
   # npx wrangler secret put R2_ACCOUNT_ID
   # npx wrangler secret put R2_BUCKET_NAME
   # npx wrangler secret put R2_ACCESS_KEY_ID
   # npx wrangler secret put R2_SECRET_ACCESS_KEY
   ```
3. **Update Supabase Auth Redirect URLs**:
   - In Supabase Dashboard → Authentication → URL Configuration:
     - Add `https://portforyow-app.<account>.workers.dev/**` (and future custom domain) to **Redirect URLs**.
     - Update **Site URL** when switching primary origin.
4. **Update Google Cloud OAuth Consent / Authorized Origins**:
   - Ensure Supabase's callback URL (`https://andshonhztmlimdgpmmh.supabase.co/auth/v1/callback`) remains authorized and add the new Worker origin to Authorized JavaScript Origins if needed.
5. **Validate Live Edge CPU Budget (10 ms Free Plan Limit)**:
   - Deploy to a staging Worker URL first (`npx wrangler deploy --env staging` or preview URL).
   - Measure actual edge CPU time via `npx wrangler tail` for `/api/v1/health`, `/api/v1/config/runtime`, and Phase 2 JWT + R2 presign endpoints.
   - Verify account-wide Worker request budget (`100,000 req/day` Free tier, where static asset requests do NOT consume Worker invocations when `run_worker_first` is scoped strictly to `["/api/*"]`).

---

## 3. Rollback Procedure

- Keep the existing Vercel Hobby deployment active (read-only fallback) during initial Cloudflare smoke testing.
- If any issue occurs on Cloudflare Workers, roll back instantly with:
  ```powershell
  npx wrangler rollback
  ```
  or repoint DNS / Supabase Site URL back to the previous deployment.
