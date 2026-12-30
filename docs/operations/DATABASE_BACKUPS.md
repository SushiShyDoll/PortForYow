# PortForYow — Logical Database Backup & Recovery Runbook (Windows + Single Hosted Supabase)

**Owner:** SWI / PortForYow Solo Developer
**Database:** Hosted Supabase PostgreSQL 17.12 (`andshonhztmlimdgpmmh`, `ap-south-1`, Free Tier)
**Policy:** Because PortForYow uses a single hosted Supabase Free project (no automated PITR or daily downloads), a verified logical backup stored in gitignored `backups/` is **mandatory** before applying any schema migration.

---

## 1. Install Lightweight Free PostgreSQL 17 CLI Tools on Windows

Matches Supabase's exact PostgreSQL `17.12` engine without installing a background database server or Docker:

```powershell
winget install --source winget --accept-source-agreements --accept-package-agreements --id PostgreSQL.PostgreSQL.17 --override "--enable-components commandlinetools --disable-components server,pgAdmin,stackbuilder --mode unattended"
```

`scripts/db-backup.ps1` automatically detects `pg_dump.exe` and `pg_restore.exe` in `C:\Program Files\PostgreSQL\17\bin\` even before restarting your terminal.

---

## 2. Why Use the IPv4 Session Pooler Host (Port 5432)

- Direct host `db.andshonhztmlimdgpmmh.supabase.co` resolves to IPv6 (`AAAA`) only and fails on IPv4-only Windows networks.
- Supabase's **Session Pooler** (port `5432`, username `postgres.andshonhztmlimdgpmmh`, `sslmode=require`) is IPv4-reachable and supports `pg_dump` cleanly.
- Copy the exact Session Pooler host (`aws-0-ap-south-1.pooler.supabase.com` or `aws-1-ap-south-1.pooler.supabase.com`) from **Supabase Dashboard → Connect → Session pooler**.

---

## 3. Run a Verified Logical Backup (Masked Password Entry — Zero Exposure)

Run in your own PowerShell terminal inside the repository root. The password prompt is masked (`Read-Host -AsSecureString`), never printed, never saved in command history, and cleared immediately after `pg_dump`:

```powershell
.\scripts\db-backup.ps1 -Action backup -PoolerHost <YOUR_SESSION_POOLER_HOST> -ProjectRef andshonhztmlimdgpmmh
```

What this backs up into gitignored `backups/portforyow-<TIMESTAMP>.dump` (+ `.sha256`):
1. `public` schema, tables, constraints, indexes, triggers, functions, RLS policies, grants/permissions, and existing portfolio data (`public.portfolios`).
2. `auth` schema and authentication records (`auth.users`, `auth.identities`, etc.).
3. `supabase_migrations` schema and applied migration history (`supabase_migrations.schema_migrations`).

And immediately verifies:
- `pg_restore --list` TOC confirms `TABLE public portfolios`, `TABLE DATA public portfolios`, `POLICY public portfolios`, `TABLE DATA auth users`, and `TABLE DATA supabase_migrations schema_migrations`.
- Full custom-archive stream decompression via `pg_restore --file=<temp>` confirms zero binary corruption.
- SHA-256 digest saved to `backups/portforyow-<TIMESTAMP>.dump.sha256`.

---

## 4. Re-Verifying an Existing Backup Anytime

```powershell
.\scripts\db-backup.ps1 -Action verify
```

---

## 5. Recovery Procedure & Verified vs. Unverified Steps

### Verified Without a Local Postgres Server
- Archive TOC inspection (`pg_restore --list`) confirming schema, portfolio data, auth data, RLS policies, ACLs, and migration history.
- Complete archive decompression into valid SQL (`pg_restore --file=<temp>`).
- SHA-256 checksum verification (`Get-FileHash`).

### Full Live Restore Test (Requires Local Supabase Stack or Postgres 17 with Managed Roles)
- Restoring `auth` schema, `SECURITY DEFINER` ownership, and `GRANT`/`REVOKE` privileges requires Supabase's managed roles (`supabase_auth_admin`, `authenticated`, `anon`, `service_role`), which exist in a Supabase local stack (`supabase start` via Docker) or hosted Supabase project.
- **Full-Fidelity Restore (Preserves Ownership, Privileges & RLS — Required for Pre-Launch Drill):**
  ```powershell
  pg_restore --host=127.0.0.1 --port=54322 --username=postgres --dbname=postgres --clean --if-exists .\backups\portforyow-<TIMESTAMP>.dump
  ```
  After restore, verify object owners (`pg_tables.tableowner`, `pg_proc.proowner`), active RLS (`relrowsecurity = true`), and function `EXECUTE` grants (`REVOKE EXECUTE` on `rls_auto_enable()` and `p2_*` RPCs for `anon`/`authenticated`).
- **Data-Only Inspection Fallback (Vanilla Local Postgres 17 Without Supabase Roles):**
  ```powershell
  pg_restore --host=127.0.0.1 --port=5432 --username=postgres --dbname=postgres --schema=public --no-owner --no-privileges .\backups\portforyow-<TIMESTAMP>.dump
  ```
  *(Note: `--no-owner --no-privileges` strips ownership and ACLs — never use it as a substitute for full security/privilege restore verification.)*
- **Emergency Rollback for Phase 1 & Phase 2 Additive Migrations**:
  - Neither `20261230151632_phase1_security_hygiene.sql` nor `20261230151943_phase2_asset_engine.sql` modifies `public.portfolios` or `auth.users`.
  - Both files include reversible rollback SQL in their header comments to restore the exact pre-migration database state cleanly without needing a destructive database reset.
