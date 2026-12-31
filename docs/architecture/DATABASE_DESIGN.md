# PortForYow — Database Design & Supabase Schema V2.0

**Status:** Phase 1 & Phase 2 SQL migrations prepared in Git (`supabase/migrations/`) — pending explicit owner approval before applying to live Supabase.
**Live Shared Development Supabase Project Audited (Read-Only):** `andshonhztmlimdgpmmh` (`PortForYow`, Region `ap-south-1`, PostgreSQL `17.12`). Because only one hosted Supabase Free project is used during pre-launch development, it is treated as a shared development database preserving existing `auth.users` (`1` row) and `public.portfolios` (`1` row), and only one hosted Asset Engine (`portforyow-app-staging`) may write asset metadata at a time.

---

## 1. Audited Current Database State (Verified 2026-12-27)

Live read-only inspection of `public` schema, `pg_policies`, `pg_indexes`, `pg_trigger`, `list_migrations`, and Supabase Advisors confirmed:

- **Existing Tables (1)**: Only `public.portfolios` (`0` rows currently).
- **Columns on `public.portfolios`**:
  `id` (`uuid` PK, `gen_random_uuid()`), `user_id` (`uuid` FK → `auth.users(id)`), `name` (`text`, `1..120`), `handle` (`text`, `<=64`, default `'my-portfolio'`), `description` (`text`, `<=500`), `template_id` (`text`, nullable), `mode` (`text`, default `'blank'`), `status` (`text`, `CHECK (status IN ('draft','published'))`), `theme_bg`, `theme_accent`, `theme_text`, `section_count` (`int4 >= 0`), `data` (`jsonb`, default `'{}'`), `created_at`, `updated_at`.
- **Indexes**: `portfolios_pkey (id)` and `portfolios_user_id_updated_at_idx (user_id, updated_at DESC)`.
- **Trigger**: `trg_portfolios_updated_at` (`BEFORE UPDATE` → `set_portfolios_updated_at()`).
- **RLS Policies (`rls_enabled = true`)**: 4 permissive `authenticated` policies (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) using initPlan-wrapped `(SELECT auth.uid()) = user_id`.
- **Migrations**: 1 remote migration (`20261223130819_create_portfolios_table`). **Not tracked in Git** (`supabase/migrations/` does not exist in repo).
- **Edge Functions**: `0` deployed.
- **Live Security Advisor Warnings (`0028` / `0029`)**:
  - `public.rls_auto_enable()` (`SECURITY DEFINER`) is executable by `anon` and `authenticated` via `/rest/v1/rpc/rls_auto_enable`. Must revoke `EXECUTE` from `public`, `anon`, and `authenticated`.
- **Current Structural Gaps**:
  - No `UNIQUE` constraint on `portfolios.handle` (conflicts when multiple users publish).
  - No `schema_version` or optimistic concurrency `doc_revision` column.
  - No `profiles`, `portfolio_versions`, `assets`, `asset_references`, `published_snapshots`, `publish_targets`, `templates`, `ai_usage_logs`, `storage_usage`, or `audit_logs` tables.

---

## 2. Target Entity-Relationship Diagram

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "1:1"
    AUTH_USERS ||--o{ PORTFOLIOS : "owns"
    AUTH_USERS ||--o{ ASSETS : "owns"
    AUTH_USERS ||--|| USER_STORAGE_USAGE : "1:1"
    AUTH_USERS ||--o{ AI_USAGE_LOGS : "generates"
    AUTH_USERS ||--o{ OAUTH_CONNECTIONS : "authorizes"
    AUTH_USERS ||--o{ TEMPLATES : "creates (future)"
    AUTH_USERS ||--o{ AUDIT_LOGS : "triggers"

    PORTFOLIOS ||--o{ PORTFOLIO_VERSIONS : "snapshots"
    PORTFOLIOS ||--o{ ASSET_REFERENCES : "references"
    PORTFOLIOS ||--o{ PUBLISHED_SNAPSHOTS : "publishes"
    PORTFOLIOS ||--o{ PUBLISH_DEPLOYMENTS : "deploys"
    PORTFOLIOS }o--o| PUBLISHED_SNAPSHOTS : "active_published_snapshot_id"

    ASSETS ||--o{ ASSET_REFERENCES : "tracked_by"
    TEMPLATES ||--o{ PORTFOLIOS : "seeded_from"

    PROFILES {
        uuid id PK "FK auth.users.id"
        text display_name
        text avatar_asset_id
        text plan_tier "free|pro|team"
        jsonb preferences
        timestamptz created_at
        timestamptz updated_at
    }

    PORTFOLIOS {
        uuid id PK
        uuid user_id FK
        text name
        text handle UK "unique slug"
        text description
        text template_id
        text mode
        text status "draft|published|archived"
        smallint schema_version "default 2"
        integer doc_revision "optimistic lock"
        uuid active_published_snapshot_id FK
        jsonb data "draft document JSONB"
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
    }

    PORTFOLIO_VERSIONS {
        uuid id PK
        uuid portfolio_id FK
        uuid user_id FK
        integer version_number
        text label
        text trigger_source "manual|autosave|pre_ai|pre_publish|restore"
        smallint schema_version
        jsonb data
        timestamptz created_at
    }

    ASSETS {
        uuid id PK
        uuid owner_id FK "NULL for platform assets"
        text scope "platform|user"
        text category "image|icon|background|motion|video|thumbnail"
        text storage_provider "cloudflare_r2"
        text object_key UK
        text original_filename
        text mime_type
        bigint size_bytes
        integer width
        integer height
        numeric duration_sec
        text visibility "private|public_platform|published"
        text upload_status "pending|uploaded|verified|failed|deleting|deleted"
        text sha256_hash
        jsonb license_meta
        timestamptz expires_at
        timestamptz created_at
        timestamptz updated_at
    }

    ASSET_REFERENCES {
        uuid id PK
        uuid asset_id FK
        uuid portfolio_id FK
        text node_id
        text field_path
        timestamptz created_at
    }

    USER_STORAGE_USAGE {
        uuid user_id PK "FK auth.users.id"
        bigint used_bytes
        bigint reserved_bytes
        bigint quota_bytes "default 52428800 (50MB)"
        integer asset_count
        timestamptz updated_at
    }

    PUBLISHED_SNAPSHOTS {
        uuid id PK
        uuid portfolio_id FK
        uuid user_id FK
        text slug UK "live public slug"
        integer snapshot_version
        smallint schema_version
        jsonb document_data
        jsonb seo_meta
        text status "active|superseded|unpublished|suspended"
        timestamptz published_at
        timestamptz unpublished_at
    }

    PUBLISH_DEPLOYMENTS {
        uuid id PK
        uuid portfolio_id FK
        uuid snapshot_id FK
        uuid user_id FK
        text target_type "portforyow_managed|github_pages|vercel_byoa"
        text external_repo
        text external_deployment_id
        text live_url
        text status "queued|building|ready|failed"
        text error_message
        timestamptz created_at
    }

    TEMPLATES {
        text id PK
        uuid owner_id FK "NULL for SWI system templates"
        text name
        text category
        boolean is_system
        boolean is_public
        smallint schema_version
        jsonb metadata
        jsonb seed_document
        timestamptz created_at
    }

    AI_USAGE_LOGS {
        uuid id PK
        uuid user_id FK
        uuid portfolio_id FK
        text provider
        text model
        text action_type
        integer input_tokens
        integer output_tokens
        numeric estimated_cost_usd
        text status "succeeded|rejected|failed|rate_limited"
        timestamptz created_at
    }

    OAUTH_CONNECTIONS {
        uuid id PK
        uuid user_id FK
        text provider "github|vercel"
        text external_account_id
        text encrypted_access_token
        text scopes
        timestamptz expires_at
        timestamptz revoked_at
        timestamptz created_at
    }

    AUDIT_LOGS {
        uuid id PK
        uuid actor_id FK
        text event_type
        text resource_type
        text resource_id
        jsonb metadata
        timestamptz created_at
    }
```

---

## 3. Target Table Specifications, Constraints & Indexes

### 3.1 Evolution of `public.portfolios` (Non-Breaking `ALTER`)
Keep `public.portfolios` intact so existing queries continue working while adding:
- `schema_version smallint NOT NULL DEFAULT 1` (becomes `2` on v2 save)
- `doc_revision integer NOT NULL DEFAULT 1` (optimistic concurrency lock for multi-tab autosave)
- `active_published_snapshot_id uuid REFERENCES public.published_snapshots(id) ON DELETE SET NULL`
- `deleted_at timestamptz` (optional soft-delete recovery window before hard purge)
- **Slug Normalization**: Keep `portfolios.handle` as the user's preferred draft slug (`CHECK (handle ~ '^[a-z0-9]([a-z0-9-]{1,61}[a-z0-9])?$')`), while enforcing **global uniqueness** on `published_snapshots.slug` (`UNIQUE` partial index `WHERE status = 'active'`) so drafts never collide on `'my-portfolio'`, and reserving a live URL claims the slug atomically on publish!

### 3.2 `public.assets` & `public.asset_references`
- `assets.object_key`: `UNIQUE NOT NULL` with `CHECK` enforcing valid prefixes (`platform/...` when `scope = 'platform'` and `owner_id IS NULL`; `users/<owner_id>/...` when `scope = 'user'` and `owner_id IS NOT NULL`).
- `assets.size_bytes`: `BIGINT NOT NULL CHECK (size_bytes >= 0)`.
- `assets.upload_status`: `CHECK (upload_status IN ('pending','uploaded','verified','failed','deleting','deleted'))`.
- **Indexes**:
  - `assets_owner_status_idx (owner_id, upload_status, created_at DESC)` — user asset library queries.
  - `assets_pending_expiry_idx (expires_at) WHERE upload_status = 'pending'` — abandoned upload garbage collector.
  - `assets_platform_cat_idx (category, created_at DESC) WHERE scope = 'platform' AND upload_status = 'verified'` — fast platform library browsing.
- `asset_references`: `UNIQUE (asset_id, portfolio_id, node_id, field_path)` + `ON DELETE CASCADE` on `portfolio_id` and `ON DELETE RESTRICT` on `asset_id` (database-enforced safe deletion: an asset cannot be hard-deleted while referenced by any active portfolio or published snapshot!).
  - Index: `asset_refs_asset_id_idx (asset_id)`, `asset_refs_portfolio_id_idx (portfolio_id)`.

### 3.3 `public.user_storage_usage`, `public.platform_controls` & Zero-Cost Rate Limits
- `user_storage_usage`: Tracks `used_bytes` (verified uploads) + `reserved_bytes` (in-flight `pending` uploads) against `quota_bytes` (default `52,428,800` = 50 MB; configurable per beta cohort).
- `platform_controls` (single-row config table, server-readable + public safe-flags view): Stores zero-budget beta guardrails without paid SaaS feature-flag services:
  - `max_registered_users` (e.g. `20` → `50` → `100`), `signups_open`, `require_invite_code`
  - `global_storage_warn_bytes` (`7 GB`), `global_storage_cap_bytes` (`9 GB`)
  - Feature flags: `enable_r2_uploads`, `enable_video_uploads`, `enable_managed_publish`, `enable_meyu_llm` (`false` in MVP), `enable_byoa_publish` (`false` in MVP)
  - Emergency kill switches: `uploads_kill_switch`, `ai_kill_switch`, `publish_kill_switch`
- `beta_invites`: Optional single-use or multi-use invite codes (`code`, `max_uses`, `used_count`, `expires_at`) for controlled 20- and 50-user betas.
- `rate_limit_counters`: Lightweight Postgres sliding-window counters `(bucket_key PK, window_start, count)` enforcing upload and API rate limits at `\$0` (no Redis required).
- **Atomic Quota Reservation (SQL RPC `reserve_asset_upload`)**: Runs inside a single Postgres transaction with `SELECT ... FOR UPDATE` on `user_storage_usage` AND global aggregate check (`platform_controls` warning at 7 GB, hard stop at 9 GB) + `uploads_kill_switch` check so concurrent browser uploads cannot race past quota limits!

### 3.4 `public.published_snapshots`
- Stores **immutable frozen JSONB snapshots** completely decoupled from live drafts (`portfolios.data`).
- Editing a draft NEVER alters the live published site until the user clicks **Publish Changes**.
- Partial unique index: `CREATE UNIQUE INDEX published_snapshots_active_slug_uidx ON public.published_snapshots (slug) WHERE status = 'active';`
- Supports instant rollback by flipping `active_published_snapshot_id` and `status` in one atomic transaction.

### 3.5 `public.portfolio_versions`, `public.ai_usage_logs`, `public.oauth_connections`, `public.audit_logs`
- `portfolio_versions`: `UNIQUE (portfolio_id, version_number)`, indexed on `(portfolio_id, created_at DESC)`. Retention policy: keep last 20 autosave checkpoints + unlimited manual/pre-publish snapshots (subject to plan limits).
- `ai_usage_logs`: Indexed on `(user_id, created_at DESC)` for sliding-window rate limiting and monthly token budget checks.
- `oauth_connections`: Tokens encrypted at application layer using AES-256-GCM (server-side `OAUTH_TOKEN_ENCRYPTION_KEY`) before Postgres storage; never readable by client roles (`REVOKE ALL` from `anon`/`authenticated`).
- `audit_logs`: Append-only security & operational log (`asset.upload`, `asset.delete`, `portfolio.publish`, `oauth.connect`, `oauth.revoke`, `account.delete`).

---

## 4. Row-Level Security (RLS) Policy Matrix

Every table in `public` MUST have `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;`. All `auth.uid()` expressions MUST use `(SELECT auth.uid())` for Postgres initPlan caching.

| Table | `anon` | `authenticated` | `service_role` (Cloudflare Worker API) |
| :--- | :--- | :--- | :--- |
| `profiles` | Deny all | `SELECT`, `UPDATE` own row (`id = (SELECT auth.uid())`) | Full |
| `portfolios` | Deny all | `SELECT`, `INSERT`, `UPDATE`, `DELETE` own rows (`user_id = (SELECT auth.uid())`) | Full |
| `portfolio_versions` | Deny all | `SELECT`, `INSERT` own rows (`user_id = (SELECT auth.uid())`); no `UPDATE`/`DELETE` | Full |
| `assets` | Deny all | `SELECT` own verified rows (`owner_id = (SELECT auth.uid())`) OR platform verified rows (`scope = 'platform' AND upload_status = 'verified'`). **NO direct `INSERT`/`UPDATE`/`DELETE`** (must go through Cloudflare Worker Asset API for quota + R2 sync!) | Full |
| `asset_references` | Deny all | `SELECT` own portfolio refs; writes managed atomically by server/triggers | Full |
| `user_storage_usage` | Deny all | `SELECT` own row only (`user_id = (SELECT auth.uid())`); **read-only to client** | Full |
| `platform_controls` / `beta_invites` / `rate_limit_counters` | Deny all (read safe feature flags via API only) | Deny all direct table access | Full |
| `published_snapshots` | `SELECT` where `status = 'active'` (only via sanitized view / Edge renderer) | `SELECT` own snapshots (`user_id = (SELECT auth.uid())`); writes via Publish API | Full |
| `publish_deployments` | Deny all | `SELECT` own deployments (`user_id = (SELECT auth.uid())`) | Full |
| `templates` | `SELECT` where `is_public = true` | `SELECT` where `is_public = true OR owner_id = (SELECT auth.uid())` | Full |
| `ai_usage_logs` | Deny all | `SELECT` own logs only | Full |
| `oauth_connections` | Deny all | **Deny all** (server-side only; client queries non-secret connection status via API) | Full |
| `audit_logs` | Deny all | Deny all (or read own security events via API) | Full |

**Immediate Security Remediation (Phase 1 Migration — Pending Owner Approval)**:
- `REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;` (clears Supabase Security Advisor lints `0028` and `0029`).

---

## 5. Transaction Boundaries, Migrations, Backup & Recovery

1. **Git-Tracked Migrations**: Establish `supabase/migrations/` in Git starting with a baseline snapshot matching `20261223130819_create_portfolios_table`, followed by additive, reversible migrations per phase. Never apply ad-hoc SQL only in the dashboard.
2. **Atomic Boundaries**:
   - **Upload Reserve**: Single Postgres transaction locks `user_storage_usage`, validates user + global quota, inserts `assets (status='pending')`, increments `reserved_bytes`.
   - **Upload Finalize**: Single transaction verifies `assets.status = 'pending'`, updates `size_bytes` to actual R2 `HEAD` size, transitions `status = 'verified'`, moves `reserved_bytes → used_bytes`.
   - **Publish**: Single transaction validates slug uniqueness, marks prior active snapshot `'superseded'`, inserts new `published_snapshots (status='active')`, updates `portfolios.active_published_snapshot_id` and `status = 'published'`.
3. **Zero-Budget Backup, Auto-Pause Awareness & Recovery Protocol (Supabase Free)**:
   - Supabase Free includes **no automated backups** and **auto-pauses after 7 consecutive days of inactivity**.
   - **Manual + Free Automated Backups**: Run a documented weekly `pg_dump --format=custom` script (executable manually via CLI or via free GitHub Actions schedule with encrypted artifact / local offline copy) covering `public` schema & data.
   - **Quarterly Recovery Drill**: Test restoring the latest `pg_dump` file into a fresh local Docker/Supabase Postgres instance (`pg_restore`) and verifying row counts, RLS policies, and JSONB validity before admitting external beta users.
   - **Upgrade Trigger**: Upgrade to **Supabase Pro (`\$25/mo`)** for automated daily backups + zero auto-pause once the project crosses measurable revenue/user reliability triggers (see [SCALABILITY.md](./SCALABILITY.md) and [COST_ANALYSIS.md](./COST_ANALYSIS.md)).
   - Pair DB backups with R2 object soft-delete retention (7-day grace period before physical R2 `DeleteObject`) so accidental user/portfolio deletion is recoverable.
