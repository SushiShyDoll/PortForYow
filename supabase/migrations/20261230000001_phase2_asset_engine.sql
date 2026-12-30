-- PortForYow — Phase 2 Migration: Cloudflare R2 Asset Engine, Quotas, Beta Controls & Rate Limits
-- STATUS: PREPARED ONLY — DO NOT APPLY TO LIVE SUPABASE WITHOUT EXPLICIT OWNER APPROVAL.
-- Depends on:
--   - 20261223130819_create_portfolios_table.sql
--   - 20261228000001_phase1_security_hygiene.sql
--
-- Security & Concurrency Design:
--   1. All tables enable Row-Level Security (RLS) with initPlan-cached `(SELECT auth.uid())`.
--   2. Clients (`anon`, `authenticated`) have ZERO direct INSERT/UPDATE/DELETE rights on
--      `assets`, `user_storage_usage`, `platform_controls`, `beta_invites`, or `rate_limit_counters`.
--      All privileged mutations run exclusively via `service_role` through Cloudflare Worker APIs.
--   3. Every atomic storage RPC acquires row locks in strict deterministic order:
--      `platform_controls (id=1)` -> `user_storage_usage (user_id)` -> `assets (id)`
--      preventing deadlocks under concurrent uploads and background cleanup.
--   4. Every byte in R2 is accounted for until confirmed physical deletion:
--      `used_bytes` + `reserved_bytes` + `retained_deleted_bytes` + `global_platform_bytes`.
--
-- Rollback Strategy (safe only before production asset data exists):
--   DROP FUNCTION IF EXISTS public.p2_complete_asset_purge(uuid);
--   DROP FUNCTION IF EXISTS public.p2_soft_delete_asset(uuid, uuid, boolean);
--   DROP FUNCTION IF EXISTS public.p2_fail_asset_upload(uuid, uuid);
--   DROP FUNCTION IF EXISTS public.p2_finalize_asset_upload(uuid, uuid, text, bigint, text, integer, integer, numeric, text);
--   DROP FUNCTION IF EXISTS public.p2_reserve_asset_upload(uuid, uuid, text, text, text, text, bigint, integer, text);
--   DROP FUNCTION IF EXISTS public.p2_record_r2_ops(bigint, bigint);
--   DROP FUNCTION IF EXISTS public.p2_check_and_increment_rate_limit(text, integer, integer);
--   DROP TABLE IF EXISTS public.rate_limit_counters;
--   DROP TABLE IF EXISTS public.asset_references;
--   DROP TABLE IF EXISTS public.assets;
--   DROP TABLE IF EXISTS public.user_storage_usage;
--   DROP TABLE IF EXISTS public.beta_invites;
--   DROP TABLE IF EXISTS public.platform_controls;

-- ============================================================================
-- 1. Platform Controls & Global Storage / Operation Ledger (Singleton Row)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.platform_controls (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  max_registered_users integer NOT NULL DEFAULT 20 CHECK (max_registered_users > 0),
  require_beta_admission boolean NOT NULL DEFAULT false,
  default_user_quota_bytes bigint NOT NULL DEFAULT 52428800 CHECK (default_user_quota_bytes > 0),       -- 50 MiB
  max_image_upload_bytes bigint NOT NULL DEFAULT 10485760 CHECK (max_image_upload_bytes > 0),           -- 10 MiB
  max_video_upload_bytes bigint NOT NULL DEFAULT 20971520 CHECK (max_video_upload_bytes > 0),           -- 20 MiB
  global_storage_warn_bytes bigint NOT NULL DEFAULT 7516192768 CHECK (global_storage_warn_bytes > 0),   -- 7 GiB
  global_storage_cap_bytes bigint NOT NULL DEFAULT 9663676416 CHECK (global_storage_cap_bytes > 0),     -- 9 GiB
  upload_rate_limit_per_hour integer NOT NULL DEFAULT 10 CHECK (upload_rate_limit_per_hour > 0),
  upload_rate_limit_per_day integer NOT NULL DEFAULT 30 CHECK (upload_rate_limit_per_day > 0),
  enable_r2_uploads boolean NOT NULL DEFAULT false,
  uploads_kill_switch boolean NOT NULL DEFAULT false,
  global_used_bytes bigint NOT NULL DEFAULT 0 CHECK (global_used_bytes >= 0),
  global_reserved_bytes bigint NOT NULL DEFAULT 0 CHECK (global_reserved_bytes >= 0),
  global_retained_deleted_bytes bigint NOT NULL DEFAULT 0 CHECK (global_retained_deleted_bytes >= 0),
  global_platform_bytes bigint NOT NULL DEFAULT 0 CHECK (global_platform_bytes >= 0),
  r2_class_a_ops_month bigint NOT NULL DEFAULT 0 CHECK (r2_class_a_ops_month >= 0),
  r2_class_b_ops_month bigint NOT NULL DEFAULT 0 CHECK (r2_class_b_ops_month >= 0),
  r2_ops_period text NOT NULL DEFAULT to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM'),
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.platform_controls (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.platform_controls ENABLE ROW LEVEL SECURITY;
-- Strictly server-only (`service_role` bypasses RLS). No `anon` or `authenticated` policies.

-- ============================================================================
-- 2. Beta Invites & Approved User Allowlist
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.beta_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE,
  approved_email text,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  max_uses integer NOT NULL DEFAULT 1 CHECK (max_uses > 0),
  used_count integer NOT NULL DEFAULT 0 CHECK (used_count >= 0 AND used_count <= max_uses),
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'redeemed', 'revoked', 'expired')),
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  redeemed_at timestamptz,
  CONSTRAINT beta_invites_code_or_email_check CHECK (code IS NOT NULL OR approved_email IS NOT NULL)
);

CREATE UNIQUE INDEX IF NOT EXISTS beta_invites_approved_email_lower_uidx
  ON public.beta_invites (lower(approved_email))
  WHERE approved_email IS NOT NULL;

CREATE INDEX IF NOT EXISTS beta_invites_user_id_idx
  ON public.beta_invites (user_id)
  WHERE user_id IS NOT NULL;

ALTER TABLE public.beta_invites ENABLE ROW LEVEL SECURITY;
-- Strictly server-only (`service_role` only). Prevents client-side allowlist enumeration or tampering.

-- ============================================================================
-- 3. Per-User Storage Accounting
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_storage_usage (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  used_bytes bigint NOT NULL DEFAULT 0 CHECK (used_bytes >= 0),
  reserved_bytes bigint NOT NULL DEFAULT 0 CHECK (reserved_bytes >= 0),
  retained_deleted_bytes bigint NOT NULL DEFAULT 0 CHECK (retained_deleted_bytes >= 0),
  quota_bytes bigint NOT NULL DEFAULT 52428800 CHECK (quota_bytes > 0),
  asset_count integer NOT NULL DEFAULT 0 CHECK (asset_count >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.user_storage_usage ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own storage usage" ON public.user_storage_usage;
CREATE POLICY "Users can view own storage usage"
  ON public.user_storage_usage
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);
-- No INSERT/UPDATE/DELETE policies for `authenticated` — strictly managed by Worker RPCs.

-- ============================================================================
-- 4. Canonical Asset Registry
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  scope text NOT NULL CHECK (scope IN ('platform', 'user')),
  category text NOT NULL CHECK (category IN ('image', 'icon', 'background', 'motion', 'video', 'generated', 'thumbnail')),
  storage_provider text NOT NULL DEFAULT 'cloudflare_r2',
  object_key text NOT NULL UNIQUE,
  temp_object_key text UNIQUE,
  original_filename text NOT NULL CHECK (char_length(btrim(original_filename)) > 0 AND char_length(original_filename) <= 255),
  mime_type text NOT NULL CHECK (char_length(mime_type) <= 128),
  size_bytes bigint NOT NULL CHECK (size_bytes >= 0),
  reserved_bytes bigint NOT NULL DEFAULT 0 CHECK (reserved_bytes >= 0),
  width integer CHECK (width IS NULL OR width > 0),
  height integer CHECK (height IS NULL OR height > 0),
  duration_sec numeric(10,3) CHECK (duration_sec IS NULL OR duration_sec >= 0),
  visibility text NOT NULL DEFAULT 'private' CHECK (visibility IN ('private', 'public_platform', 'published')),
  upload_status text NOT NULL DEFAULT 'pending'
    CHECK (upload_status IN ('pending', 'verified', 'failed', 'deleting', 'deleted')),
  sha256_hash text,
  license_meta jsonb NOT NULL DEFAULT '{}'::jsonb,
  expires_at timestamptz,
  purge_after timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT assets_scope_owner_key_check CHECK (
    (scope = 'platform' AND owner_id IS NULL AND object_key LIKE 'platform/%')
    OR
    (scope = 'user' AND owner_id IS NOT NULL AND object_key LIKE ('users/' || owner_id::text || '/%'))
  )
);

CREATE INDEX IF NOT EXISTS assets_owner_status_created_idx
  ON public.assets (owner_id, upload_status, created_at DESC)
  WHERE scope = 'user';

CREATE INDEX IF NOT EXISTS assets_pending_expires_idx
  ON public.assets (expires_at)
  WHERE upload_status = 'pending';

CREATE INDEX IF NOT EXISTS assets_deleting_purge_idx
  ON public.assets (purge_after)
  WHERE upload_status = 'deleting';

CREATE INDEX IF NOT EXISTS assets_platform_cat_idx
  ON public.assets (category, created_at DESC)
  WHERE scope = 'platform' AND upload_status = 'verified';

ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own or verified platform assets" ON public.assets;
CREATE POLICY "Users can view own or verified platform assets"
  ON public.assets
  FOR SELECT
  TO authenticated
  USING (
    (scope = 'user' AND owner_id = (SELECT auth.uid()) AND upload_status IN ('pending', 'verified'))
    OR
    (scope = 'platform' AND upload_status = 'verified')
  );
-- No INSERT/UPDATE/DELETE policies for `authenticated` — strictly managed by Worker RPCs.

-- ============================================================================
-- 5. Asset Reference Tracking (Drafts, Future Versions & Future Published Snapshots)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.asset_references (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id uuid NOT NULL REFERENCES public.assets(id) ON DELETE RESTRICT,
  portfolio_id uuid NOT NULL REFERENCES public.portfolios(id) ON DELETE CASCADE,
  ref_source text NOT NULL DEFAULT 'draft'
    CHECK (ref_source IN ('draft', 'version', 'published_snapshot')),
  source_record_id uuid,
  node_id text NOT NULL,
  field_path text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (asset_id, portfolio_id, ref_source, node_id, field_path)
);

CREATE INDEX IF NOT EXISTS asset_refs_asset_id_idx ON public.asset_references (asset_id);
CREATE INDEX IF NOT EXISTS asset_refs_portfolio_id_idx ON public.asset_references (portfolio_id);

ALTER TABLE public.asset_references ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view references for own portfolios" ON public.asset_references;
CREATE POLICY "Users can view references for own portfolios"
  ON public.asset_references
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.portfolios p
      WHERE p.id = portfolio_id
        AND p.user_id = (SELECT auth.uid())
    )
  );
-- Writes managed by server-side asset reconciliation (`service_role`).

-- ============================================================================
-- 6. Zero-Cost Postgres Sliding-Window Rate Limit Counters
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.rate_limit_counters (
  bucket_key text NOT NULL,
  window_start timestamptz NOT NULL,
  window_seconds integer NOT NULL CHECK (window_seconds > 0),
  hit_count integer NOT NULL DEFAULT 1 CHECK (hit_count >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (bucket_key, window_start)
);

CREATE INDEX IF NOT EXISTS rate_limit_counters_updated_idx
  ON public.rate_limit_counters (updated_at);

ALTER TABLE public.rate_limit_counters ENABLE ROW LEVEL SECURITY;
-- Strictly server-only (`service_role`).

-- ============================================================================
-- 7. Atomic Storage & Rate-Limit RPC Functions (service_role ONLY)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.p2_check_and_increment_rate_limit(
  p_bucket_key text,
  p_window_seconds integer,
  p_limit integer
)
RETURNS TABLE(allowed boolean, current_count integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_window_start timestamptz;
  v_count integer;
BEGIN
  v_window_start := to_timestamp(
    floor(extract(epoch FROM now()) / p_window_seconds) * p_window_seconds
  );

  INSERT INTO public.rate_limit_counters (bucket_key, window_start, window_seconds, hit_count, updated_at)
  VALUES (p_bucket_key, v_window_start, p_window_seconds, 1, now())
  ON CONFLICT (bucket_key, window_start)
  DO UPDATE SET
    hit_count = public.rate_limit_counters.hit_count + 1,
    updated_at = now()
  RETURNING hit_count INTO v_count;

  RETURN QUERY SELECT (v_count <= p_limit), v_count;
END;
$$;

CREATE OR REPLACE FUNCTION public.p2_record_r2_ops(
  p_class_a_delta bigint DEFAULT 0,
  p_class_b_delta bigint DEFAULT 0
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_period text := to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM');
BEGIN
  UPDATE public.platform_controls
  SET
    r2_class_a_ops_month = CASE
      WHEN r2_ops_period = v_period THEN r2_class_a_ops_month + GREATEST(p_class_a_delta, 0)
      ELSE GREATEST(p_class_a_delta, 0)
    END,
    r2_class_b_ops_month = CASE
      WHEN r2_ops_period = v_period THEN r2_class_b_ops_month + GREATEST(p_class_b_delta, 0)
      ELSE GREATEST(p_class_b_delta, 0)
    END,
    r2_ops_period = v_period,
    updated_at = now()
  WHERE id = 1;
END;
$$;

CREATE OR REPLACE FUNCTION public.p2_reserve_asset_upload(
  p_asset_id uuid,
  p_user_id uuid,
  p_user_email text,
  p_category text,
  p_temp_key text,
  p_original_filename text,
  p_mime_type text,
  p_size_bytes bigint,
  p_ttl_seconds integer DEFAULT 120
)
RETURNS TABLE(
  ok boolean,
  error_code text,
  global_warning boolean,
  expires_at timestamptz,
  user_used_bytes bigint,
  user_reserved_bytes bigint,
  user_quota_bytes bigint
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_ctrl public.platform_controls%ROWTYPE;
  v_usage public.user_storage_usage%ROWTYPE;
  v_admitted boolean := true;
  v_hour_ok boolean;
  v_day_ok boolean;
  v_expires timestamptz := now() + make_interval(secs => GREATEST(p_ttl_seconds, 30));
  v_projected_global bigint;
  v_projected_user bigint;
BEGIN
  -- Lock order 1: platform_controls singleton
  SELECT * INTO v_ctrl
  FROM public.platform_controls
  WHERE id = 1
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 'PLATFORM_CONTROLS_MISSING', false, NULL::timestamptz, 0::bigint, 0::bigint, 0::bigint;
    RETURN;
  END IF;

  IF v_ctrl.uploads_kill_switch OR NOT v_ctrl.enable_r2_uploads THEN
    RETURN QUERY SELECT false, 'UPLOADS_SUSPENDED', false, NULL::timestamptz, 0::bigint, 0::bigint, 0::bigint;
    RETURN;
  END IF;

  -- Verify beta admission when enforced
  IF v_ctrl.require_beta_admission THEN
    SELECT EXISTS (
      SELECT 1
      FROM public.beta_invites bi
      WHERE bi.status IN ('active', 'redeemed')
        AND (bi.expires_at IS NULL OR bi.expires_at > now())
        AND (
          bi.user_id = p_user_id
          OR (p_user_email IS NOT NULL AND lower(bi.approved_email) = lower(p_user_email))
        )
    ) INTO v_admitted;

    IF NOT v_admitted THEN
      RETURN QUERY SELECT false, 'BETA_ADMISSION_REQUIRED', false, NULL::timestamptz, 0::bigint, 0::bigint, 0::bigint;
      RETURN;
    END IF;
  END IF;

  -- Enforce per-category single-file size limits
  IF p_category = 'video' AND p_size_bytes > v_ctrl.max_video_upload_bytes THEN
    RETURN QUERY SELECT false, 'FILE_TOO_LARGE', false, NULL::timestamptz, 0::bigint, 0::bigint, 0::bigint;
    RETURN;
  ELSIF p_category <> 'video' AND p_size_bytes > v_ctrl.max_image_upload_bytes THEN
    RETURN QUERY SELECT false, 'FILE_TOO_LARGE', false, NULL::timestamptz, 0::bigint, 0::bigint, 0::bigint;
    RETURN;
  END IF;

  -- Enforce sliding-window hourly and daily upload rate limits
  SELECT rl.allowed INTO v_hour_ok
  FROM public.p2_check_and_increment_rate_limit('upload:hour:' || p_user_id::text, 3600, v_ctrl.upload_rate_limit_per_hour) rl;
  IF NOT v_hour_ok THEN
    RETURN QUERY SELECT false, 'RATE_LIMIT_HOURLY', false, NULL::timestamptz, 0::bigint, 0::bigint, 0::bigint;
    RETURN;
  END IF;

  SELECT rl.allowed INTO v_day_ok
  FROM public.p2_check_and_increment_rate_limit('upload:day:' || p_user_id::text, 86400, v_ctrl.upload_rate_limit_per_day) rl;
  IF NOT v_day_ok THEN
    RETURN QUERY SELECT false, 'RATE_LIMIT_DAILY', false, NULL::timestamptz, 0::bigint, 0::bigint, 0::bigint;
    RETURN;
  END IF;

  -- Lock order 2: user_storage_usage row
  INSERT INTO public.user_storage_usage (user_id, quota_bytes)
  VALUES (p_user_id, v_ctrl.default_user_quota_bytes)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT * INTO v_usage
  FROM public.user_storage_usage
  WHERE user_id = p_user_id
  FOR UPDATE;

  -- Account for used + reserved + retained_deleted + transient finalization copy headroom (1x pending)
  v_projected_user := v_usage.used_bytes + v_usage.reserved_bytes + v_usage.retained_deleted_bytes + p_size_bytes;
  IF v_projected_user > v_usage.quota_bytes THEN
    RETURN QUERY SELECT false, 'USER_QUOTA_EXCEEDED', false, NULL::timestamptz, v_usage.used_bytes, v_usage.reserved_bytes, v_usage.quota_bytes;
    RETURN;
  END IF;

  -- Account for transient 2x peak occupancy while tempKey and finalKey coexist during promotion
  v_projected_global :=
    v_ctrl.global_used_bytes
    + (v_ctrl.global_reserved_bytes * 2)
    + v_ctrl.global_retained_deleted_bytes
    + v_ctrl.global_platform_bytes
    + (p_size_bytes * 2);

  IF v_projected_global > v_ctrl.global_storage_cap_bytes THEN
    RETURN QUERY SELECT false, 'GLOBAL_STORAGE_CAP_REACHED', true, NULL::timestamptz, v_usage.used_bytes, v_usage.reserved_bytes, v_usage.quota_bytes;
    RETURN;
  END IF;

  -- Steady-state warning threshold check
  v_projected_global :=
    v_ctrl.global_used_bytes
    + v_ctrl.global_reserved_bytes
    + v_ctrl.global_retained_deleted_bytes
    + v_ctrl.global_platform_bytes
    + p_size_bytes;

  INSERT INTO public.assets (
    id, owner_id, scope, category, storage_provider,
    object_key, temp_object_key, original_filename, mime_type,
    size_bytes, reserved_bytes, visibility, upload_status, expires_at
  )
  VALUES (
    p_asset_id, p_user_id, 'user', p_category, 'cloudflare_r2',
    p_temp_key, p_temp_key, p_original_filename, p_mime_type,
    p_size_bytes, p_size_bytes, 'private', 'pending', v_expires
  );

  UPDATE public.user_storage_usage
  SET reserved_bytes = reserved_bytes + p_size_bytes, updated_at = now()
  WHERE user_id = p_user_id;

  UPDATE public.platform_controls
  SET
    global_reserved_bytes = global_reserved_bytes + p_size_bytes,
    r2_class_a_ops_month = r2_class_a_ops_month + 1,
    updated_at = now()
  WHERE id = 1;

  RETURN QUERY SELECT
    true,
    NULL::text,
    (v_projected_global >= v_ctrl.global_storage_warn_bytes),
    v_expires,
    v_usage.used_bytes,
    v_usage.reserved_bytes + p_size_bytes,
    v_usage.quota_bytes;
END;
$$;

CREATE OR REPLACE FUNCTION public.p2_finalize_asset_upload(
  p_asset_id uuid,
  p_user_id uuid,
  p_final_key text,
  p_actual_size_bytes bigint,
  p_verified_mime text,
  p_width integer DEFAULT NULL,
  p_height integer DEFAULT NULL,
  p_duration_sec numeric DEFAULT NULL,
  p_sha256_hash text DEFAULT NULL
)
RETURNS TABLE(ok boolean, error_code text, already_verified boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_ctrl public.platform_controls%ROWTYPE;
  v_usage public.user_storage_usage%ROWTYPE;
  v_asset public.assets%ROWTYPE;
BEGIN
  -- Strict lock order: platform_controls -> user_storage_usage -> assets
  SELECT * INTO v_ctrl FROM public.platform_controls WHERE id = 1 FOR UPDATE;
  SELECT * INTO v_usage FROM public.user_storage_usage WHERE user_id = p_user_id FOR UPDATE;
  SELECT * INTO v_asset FROM public.assets WHERE id = p_asset_id AND owner_id = p_user_id FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 'ASSET_NOT_FOUND', false;
    RETURN;
  END IF;

  -- Idempotent finalization: if already verified, return success without double-counting quota
  IF v_asset.upload_status = 'verified' THEN
    RETURN QUERY SELECT true, NULL::text, true;
    RETURN;
  END IF;

  IF v_asset.upload_status <> 'pending' THEN
    RETURN QUERY SELECT false, 'INVALID_UPLOAD_STATE', false;
    RETURN;
  END IF;

  IF p_actual_size_bytes <= 0 OR p_actual_size_bytes > v_asset.reserved_bytes THEN
    RETURN QUERY SELECT false, 'SIZE_MISMATCH', false;
    RETURN;
  END IF;

  UPDATE public.assets
  SET
    object_key = p_final_key,
    mime_type = p_verified_mime,
    size_bytes = p_actual_size_bytes,
    reserved_bytes = 0,
    width = COALESCE(p_width, width),
    height = COALESCE(p_height, height),
    duration_sec = COALESCE(p_duration_sec, duration_sec),
    sha256_hash = COALESCE(p_sha256_hash, sha256_hash),
    upload_status = 'verified',
    expires_at = NULL,
    updated_at = now()
  WHERE id = p_asset_id;

  UPDATE public.user_storage_usage
  SET
    reserved_bytes = GREATEST(reserved_bytes - v_asset.reserved_bytes, 0),
    used_bytes = used_bytes + p_actual_size_bytes,
    asset_count = asset_count + 1,
    updated_at = now()
  WHERE user_id = p_user_id;

  UPDATE public.platform_controls
  SET
    global_reserved_bytes = GREATEST(global_reserved_bytes - v_asset.reserved_bytes, 0),
    global_used_bytes = global_used_bytes + p_actual_size_bytes,
    r2_class_a_ops_month = r2_class_a_ops_month + 2, -- copy temp->final + delete temp
    updated_at = now()
  WHERE id = 1;

  RETURN QUERY SELECT true, NULL::text, false;
END;
$$;

CREATE OR REPLACE FUNCTION public.p2_fail_asset_upload(
  p_asset_id uuid,
  p_user_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_asset public.assets%ROWTYPE;
BEGIN
  PERFORM 1 FROM public.platform_controls WHERE id = 1 FOR UPDATE;
  PERFORM 1 FROM public.user_storage_usage WHERE user_id = p_user_id FOR UPDATE;
  SELECT * INTO v_asset FROM public.assets WHERE id = p_asset_id AND owner_id = p_user_id FOR UPDATE;

  IF NOT FOUND OR v_asset.upload_status <> 'pending' THEN
    RETURN false;
  END IF;

  UPDATE public.assets
  SET upload_status = 'failed', reserved_bytes = 0, updated_at = now()
  WHERE id = p_asset_id;

  UPDATE public.user_storage_usage
  SET reserved_bytes = GREATEST(reserved_bytes - v_asset.reserved_bytes, 0), updated_at = now()
  WHERE user_id = p_user_id;

  UPDATE public.platform_controls
  SET global_reserved_bytes = GREATEST(global_reserved_bytes - v_asset.reserved_bytes, 0), updated_at = now()
  WHERE id = 1;

  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.p2_soft_delete_asset(
  p_asset_id uuid,
  p_user_id uuid,
  p_force_detach boolean DEFAULT false
)
RETURNS TABLE(ok boolean, error_code text, ref_count integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_asset public.assets%ROWTYPE;
  v_refs integer;
BEGIN
  PERFORM 1 FROM public.platform_controls WHERE id = 1 FOR UPDATE;
  PERFORM 1 FROM public.user_storage_usage WHERE user_id = p_user_id FOR UPDATE;
  SELECT * INTO v_asset FROM public.assets WHERE id = p_asset_id AND owner_id = p_user_id FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 'ASSET_NOT_FOUND', 0;
    RETURN;
  END IF;

  IF v_asset.upload_status <> 'verified' THEN
    RETURN QUERY SELECT false, 'INVALID_DELETE_STATE', 0;
    RETURN;
  END IF;

  SELECT count(*)::integer INTO v_refs
  FROM public.asset_references
  WHERE asset_id = p_asset_id;

  IF v_refs > 0 AND NOT p_force_detach THEN
    RETURN QUERY SELECT false, 'ASSET_IN_USE', v_refs;
    RETURN;
  END IF;

  IF v_refs > 0 AND p_force_detach THEN
    DELETE FROM public.asset_references WHERE asset_id = p_asset_id AND ref_source = 'draft';
    -- Never force-delete assets locked by immutable published snapshots
    SELECT count(*)::integer INTO v_refs
    FROM public.asset_references
    WHERE asset_id = p_asset_id AND ref_source IN ('published_snapshot', 'version');
    IF v_refs > 0 THEN
      RETURN QUERY SELECT false, 'ASSET_LOCKED_BY_SNAPSHOT', v_refs;
      RETURN;
    END IF;
  END IF;

  -- Transition used -> retained_deleted_bytes until physical R2 deletion confirms removal!
  UPDATE public.assets
  SET upload_status = 'deleting', purge_after = now() + interval '7 days', updated_at = now()
  WHERE id = p_asset_id;

  UPDATE public.user_storage_usage
  SET
    used_bytes = GREATEST(used_bytes - v_asset.size_bytes, 0),
    retained_deleted_bytes = retained_deleted_bytes + v_asset.size_bytes,
    asset_count = GREATEST(asset_count - 1, 0),
    updated_at = now()
  WHERE user_id = p_user_id;

  UPDATE public.platform_controls
  SET
    global_used_bytes = GREATEST(global_used_bytes - v_asset.size_bytes, 0),
    global_retained_deleted_bytes = global_retained_deleted_bytes + v_asset.size_bytes,
    updated_at = now()
  WHERE id = 1;

  RETURN QUERY SELECT true, NULL::text, 0;
END;
$$;

CREATE OR REPLACE FUNCTION public.p2_complete_asset_purge(
  p_asset_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_asset public.assets%ROWTYPE;
BEGIN
  PERFORM 1 FROM public.platform_controls WHERE id = 1 FOR UPDATE;
  SELECT * INTO v_asset FROM public.assets WHERE id = p_asset_id FOR UPDATE;
  IF NOT FOUND OR v_asset.upload_status <> 'deleting' THEN
    RETURN false;
  END IF;

  IF v_asset.owner_id IS NOT NULL THEN
    PERFORM 1 FROM public.user_storage_usage WHERE user_id = v_asset.owner_id FOR UPDATE;
    UPDATE public.user_storage_usage
    SET retained_deleted_bytes = GREATEST(retained_deleted_bytes - v_asset.size_bytes, 0), updated_at = now()
    WHERE user_id = v_asset.owner_id;
  END IF;

  UPDATE public.assets
  SET upload_status = 'deleted', updated_at = now()
  WHERE id = p_asset_id;

  UPDATE public.platform_controls
  SET
    global_retained_deleted_bytes = GREATEST(global_retained_deleted_bytes - v_asset.size_bytes, 0),
    r2_class_a_ops_month = r2_class_a_ops_month + 1,
    updated_at = now()
  WHERE id = 1;

  RETURN true;
END;
$$;

-- Restrict ALL Phase 2 RPCs strictly to `service_role` (zero anon/authenticated PostgREST RPC access)
REVOKE ALL ON FUNCTION public.p2_check_and_increment_rate_limit(text, integer, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.p2_record_r2_ops(bigint, bigint) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.p2_reserve_asset_upload(uuid, uuid, text, text, text, text, text, bigint, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.p2_finalize_asset_upload(uuid, uuid, text, bigint, text, integer, integer, numeric, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.p2_fail_asset_upload(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.p2_soft_delete_asset(uuid, uuid, boolean) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.p2_complete_asset_purge(uuid) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.p2_check_and_increment_rate_limit(text, integer, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.p2_record_r2_ops(bigint, bigint) TO service_role;
GRANT EXECUTE ON FUNCTION public.p2_reserve_asset_upload(uuid, uuid, text, text, text, text, text, bigint, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.p2_finalize_asset_upload(uuid, uuid, text, bigint, text, integer, integer, numeric, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.p2_fail_asset_upload(uuid, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.p2_soft_delete_asset(uuid, uuid, boolean) TO service_role;
GRANT EXECUTE ON FUNCTION public.p2_complete_asset_purge(uuid) TO service_role;
