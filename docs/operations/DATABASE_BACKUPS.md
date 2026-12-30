# PortForYow — Manual Database Backup & Recovery Runbook (Zero-Budget MVP)

**Owner:** SWI / PortForYow Solo Developer
**Database:** Supabase PostgreSQL 17.12 (`andshonhztmlimdgpmmh`, `ap-south-1`, Free Tier)
**Policy:** Supabase Free does not provide automated Point-in-Time Recovery (PITR) or downloadable daily automated backups. Until revenue justifies Supabase Pro (`\$25/mo`), this manual backup runbook is mandatory.

---

## 1. Prerequisites

1. Install PostgreSQL 17 client tools (`pg_dump` and `pg_restore`), matching Supabase PostgreSQL 17.x:
   ```powershell
   winget install PostgreSQL.PostgreSQL.17
   ```
2. Obtain the **Direct Connection** URI from Supabase Dashboard → Project Settings → Database (requires IPv6 or Supabase Session Pooler URI on IPv4-only networks).
3. **Never** commit `SUPABASE_DB_URL`, `.dump` files, or `.sql` exports to Git. `backups/` is gitignored.

---

## 2. Backup Cadence

- **Weekly** during active development and private beta (every Sunday).
- **Immediately before** applying any schema migration or bulk data update.
- **Retention**: Keep the last 4 weekly dumps in an encrypted private local folder or encrypted cloud drive (e.g., 7-Zip AES-256 archive or BitLocker/Vault volume).

---

## 3. Running a Backup

```powershell
# Set connection string in the current shell session only
$env:SUPABASE_DB_URL = "postgresql://postgres:<DB_PASSWORD>@<HOST>:5432/postgres?sslmode=require"

# 1. Create custom-format dump of the public schema
.\scripts\db-backup.ps1 -Action backup

# 2. Verify archive integrity immediately (TOC check)
.\scripts\db-backup.ps1 -Action verify -DumpFile .\backups\portforyow-YYYYMMDD-HHMMSS.dump

# 3. Clear the credential from the shell session
Remove-Item Env:SUPABASE_DB_URL
```

---

## 4. Quarterly Recovery Drill (Isolated Local Postgres)

A backup that has never been restored is unverified. Once per quarter (and before opening the 20-user private beta):

1. Start an isolated local Postgres 17 instance (via `supabase start` or Docker `postgres:17`).
2. Run:
   ```powershell
   $env:RESTORE_TARGET_DB_URL = "postgresql://postgres:postgres@127.0.0.1:54322/postgres"
   .\scripts\db-backup.ps1 -Action restore -DumpFile .\backups\portforyow-YYYYMMDD-HHMMSS.dump
   ```
3. Verify row counts, indexes, triggers, and RLS policies:
   ```sql
   SELECT count(*) FROM public.portfolios;
   SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public';
   SELECT policyname, cmd FROM pg_policies WHERE schemaname = 'public';
   ```

---

## 5. Git-Tracked Migrations

All schema changes live in `supabase/migrations/`:

| Migration File | Status | Description |
|---|---|---|
| `20261223130819_create_portfolios_table.sql` | Applied live (matched to remote) | Baseline `public.portfolios` table, constraints, index, `updated_at` trigger, and 4 RLS policies. |
| `20261228000001_phase1_security_hygiene.sql` | **Prepared — awaiting owner approval** | Revokes `EXECUTE` on `public.rls_auto_enable()` from `PUBLIC`, `anon`, and `authenticated` (closes Advisor lints `0028`/`0029`). |

### Applying an Approved Migration
1. Take a fresh backup (`.\scripts\db-backup.ps1 -Action backup`).
2. Review the SQL file and its rollback SQL comments.
3. Apply via Supabase CLI (`supabase db push`) or Supabase MCP `apply_migration` after explicit project owner approval.
4. Run the verification query documented in the migration header and re-run Supabase Security Advisors.
