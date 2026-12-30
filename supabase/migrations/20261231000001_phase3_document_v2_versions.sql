-- PortForYow — Phase 3 Migration: Document Versioning, Optimistic Revisions,
-- Bounded Portfolio Versions & Atomic Save + Asset Reference Synchronization
--
-- STATUS: DRAFTED FOR LOCAL VERIFICATION ONLY — DO NOT APPLY TO LIVE SUPABASE
--         WITHOUT A FRESH POST-PHASE-2 VERIFIED BACKUP AND EXPLICIT OWNER APPROVAL.
--
-- Depends on:
--   - 20261223130819_create_portfolios_table.sql
--   - 20261230151632_phase1_security_hygiene.sql
--   - 20261230151943_phase2_asset_engine.sql
--
-- Design & Zero-Budget Free-Tier Safeguards:
--   1. Backward-compatible defaults (`schema_version = 1`, `doc_revision = 1`) —
--      existing V1 portfolios remain completely untouched and readable.
--   2. `public.portfolio_versions` is ONLY written for explicit manual checkpoints,
--      pre-migration backups, pre-publish freezes, or restore backups — NEVER on autosave.
--      Bounded retention automatically enforces:
--      - Max 10 unpinned versions per portfolio (auto-prunes oldest unpinned)
--      - Max 5 pinned versions per portfolio (rejects overflow with PINNED_LIMIT_REACHED)
--      - Max 2 MiB serialized snapshot size (prevents legacy Base64 payloads from bloating Supabase Free's 500 MB DB).
--   3. `public.p3_save_portfolio_with_assets` atomically enforces:
--      - Portfolio ownership (`user_id = v_actor_id`)
--      - Optimistic concurrency (`doc_revision = p_expected_revision`)
--      - Referenced asset ownership (`user` owned by actor or verified `platform` asset)
--      - Draft `public.asset_references` reconciliation in a single transaction.
--      NOTE: Once `p3_save_portfolio_with_assets` is verified live across all Studio save paths,
--            a follow-up hardening migration will restrict direct `authenticated` UPDATE on
--            `public.portfolios.data` so direct REST PATCH calls cannot bypass atomic asset sync.
--
-- Rollback Strategy (safe only before production version rows exist):
--   DROP FUNCTION IF EXISTS public.p3_create_portfolio_version(uuid, uuid, text, text, boolean, integer, integer);
--   DROP FUNCTION IF EXISTS public.p3_save_portfolio_with_assets(uuid, uuid, integer, integer, text, text, text, text, text, text, text, text, text, integer, jsonb, jsonb);
--   DROP TABLE IF EXISTS public.portfolio_versions;
--   ALTER TABLE public.portfolios DROP COLUMN IF EXISTS doc_revision;
--   ALTER TABLE public.portfolios DROP COLUMN IF EXISTS schema_version;

-- ============================================================================
-- 1. Backward-Compatible Schema Version & Optimistic Revision Columns
-- ============================================================================
ALTER TABLE public.portfolios
  ADD COLUMN IF NOT EXISTS schema_version integer NOT NULL DEFAULT 1
    CONSTRAINT portfolios_schema_version_check CHECK (schema_version >= 1);

ALTER TABLE public.portfolios
  ADD COLUMN IF NOT EXISTS doc_revision integer NOT NULL DEFAULT 1
    CONSTRAINT portfolios_doc_revision_check CHECK (doc_revision >= 1);

-- ============================================================================
-- 2. Bounded Portfolio Version Checkpoints (Manual / Pre-Migration / Pre-Publish)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.portfolio_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  portfolio_id uuid NOT NULL REFERENCES public.portfolios(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  version_number integer NOT NULL CHECK (version_number >= 1),
  schema_version integer NOT NULL DEFAULT 1 CHECK (schema_version >= 1),
  doc_revision integer NOT NULL DEFAULT 1 CHECK (doc_revision >= 1),
  reason text NOT NULL DEFAULT 'manual'
    CHECK (reason IN ('manual', 'pre_migration', 'pre_publish', 'restore_backup')),
  label text NOT NULL DEFAULT ''
    CHECK (char_length(label) <= 120),
  pinned boolean NOT NULL DEFAULT false,
  snapshot jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (portfolio_id, version_number)
);

CREATE INDEX IF NOT EXISTS portfolio_versions_portfolio_created_idx
  ON public.portfolio_versions (portfolio_id, created_at DESC);

CREATE INDEX IF NOT EXISTS portfolio_versions_user_id_idx
  ON public.portfolio_versions (user_id);

ALTER TABLE public.portfolio_versions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view versions of own portfolios" ON public.portfolio_versions;
CREATE POLICY "Users can view versions of own portfolios"
  ON public.portfolio_versions
  FOR SELECT
  TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1
      FROM public.portfolios p
      WHERE p.id = portfolio_id
        AND p.user_id = (SELECT auth.uid())
    )
  );
-- Writes strictly mediated by `public.p3_create_portfolio_version` to guarantee bounded retention.

-- ============================================================================
-- 3. Atomic Portfolio Save + Ownership Check + Optimistic Revision + Asset Ref Sync
-- ============================================================================
CREATE OR REPLACE FUNCTION public.p3_save_portfolio_with_assets(
  p_portfolio_id uuid,
  p_user_id uuid,
  p_expected_revision integer,
  p_schema_version integer,
  p_name text,
  p_handle text,
  p_description text,
  p_template_id text,
  p_mode text,
  p_status text,
  p_theme_bg text,
  p_theme_accent text,
  p_theme_text text,
  p_section_count integer,
  p_data jsonb,
  p_asset_refs jsonb DEFAULT '[]'::jsonb
)
RETURNS TABLE (
  ok boolean,
  error_code text,
  new_revision integer,
  current_revision integer,
  updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_actor_id uuid;
  v_row public.portfolios%ROWTYPE;
  v_ref jsonb;
  v_asset_id uuid;
  v_node_id text;
  v_field_path text;
  v_invalid_asset_count integer := 0;
  v_new_rev integer;
  v_updated_at timestamptz;
BEGIN
  -- Enforce caller identity: authenticated JWT calls MUST match auth.uid(); service_role uses p_user_id
  IF auth.uid() IS NOT NULL THEN
    v_actor_id := auth.uid();
    IF p_user_id IS NOT NULL AND p_user_id <> v_actor_id THEN
      RETURN QUERY SELECT false, 'FORBIDDEN_USER_MISMATCH', NULL::integer, NULL::integer, NULL::timestamptz;
      RETURN;
    END IF;
  ELSE
    v_actor_id := p_user_id;
  END IF;

  IF v_actor_id IS NULL THEN
    RETURN QUERY SELECT false, 'UNAUTHORIZED', NULL::integer, NULL::integer, NULL::timestamptz;
    RETURN;
  END IF;

  -- Lock target portfolio row and validate ownership
  SELECT * INTO v_row
  FROM public.portfolios
  WHERE id = p_portfolio_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 'PORTFOLIO_NOT_FOUND', NULL::integer, NULL::integer, NULL::timestamptz;
    RETURN;
  END IF;

  IF v_row.user_id <> v_actor_id THEN
    RETURN QUERY SELECT false, 'FORBIDDEN', NULL::integer, NULL::integer, NULL::timestamptz;
    RETURN;
  END IF;

  -- Optimistic concurrency check
  IF p_expected_revision IS NOT NULL AND v_row.doc_revision <> p_expected_revision THEN
    RETURN QUERY SELECT false, 'REVISION_CONFLICT', NULL::integer, v_row.doc_revision, v_row.updated_at;
    RETURN;
  END IF;

  -- Validate p_asset_refs payload & verify ownership/platform scope of every referenced asset
  IF p_asset_refs IS NOT NULL AND jsonb_typeof(p_asset_refs) <> 'array' THEN
    RETURN QUERY SELECT false, 'INVALID_ASSET_REFS', NULL::integer, v_row.doc_revision, v_row.updated_at;
    RETURN;
  END IF;

  IF p_asset_refs IS NOT NULL AND jsonb_array_length(p_asset_refs) > 0 THEN
    WITH requested_ids AS (
      SELECT DISTINCT (elem->>'assetId')::uuid AS asset_id
      FROM jsonb_array_elements(p_asset_refs) AS elem
      WHERE (elem->>'assetId') IS NOT NULL
    )
    SELECT count(*) INTO v_invalid_asset_count
    FROM requested_ids r
    LEFT JOIN public.assets a ON a.id = r.asset_id
    WHERE a.id IS NULL
       OR a.upload_status <> 'verified'
       OR NOT (
         (a.scope = 'user' AND a.owner_id = v_actor_id)
         OR a.scope = 'platform'
       );

    IF v_invalid_asset_count > 0 THEN
      RETURN QUERY SELECT false, 'UNAUTHORIZED_ASSET_REF', NULL::integer, v_row.doc_revision, v_row.updated_at;
      RETURN;
    END IF;
  END IF;

  v_new_rev := v_row.doc_revision + 1;

  UPDATE public.portfolios
  SET
    name = COALESCE(NULLIF(btrim(p_name), ''), name),
    handle = COALESCE(NULLIF(btrim(p_handle), ''), handle),
    description = COALESCE(p_description, description),
    template_id = p_template_id,
    mode = COALESCE(NULLIF(btrim(p_mode), ''), mode),
    status = COALESCE(NULLIF(btrim(p_status), ''), status),
    theme_bg = COALESCE(NULLIF(btrim(p_theme_bg), ''), theme_bg),
    theme_accent = COALESCE(NULLIF(btrim(p_theme_accent), ''), theme_accent),
    theme_text = COALESCE(NULLIF(btrim(p_theme_text), ''), theme_text),
    section_count = GREATEST(0, COALESCE(p_section_count, section_count)),
    schema_version = GREATEST(1, COALESCE(p_schema_version, schema_version)),
    doc_revision = v_new_rev,
    data = COALESCE(p_data, data)
  WHERE id = p_portfolio_id
  RETURNING portfolios.updated_at INTO v_updated_at;

  -- Atomically synchronize draft asset references inside the same transaction
  DELETE FROM public.asset_references
  WHERE portfolio_id = p_portfolio_id
    AND ref_source = 'draft';

  IF p_asset_refs IS NOT NULL AND jsonb_array_length(p_asset_refs) > 0 THEN
    FOR v_ref IN SELECT * FROM jsonb_array_elements(p_asset_refs)
    LOOP
      v_asset_id := (v_ref->>'assetId')::uuid;
      v_node_id := COALESCE(NULLIF(v_ref->>'nodeId', ''), 'root');
      v_field_path := COALESCE(NULLIF(v_ref->>'fieldPath', ''), 'props');

      INSERT INTO public.asset_references (
        asset_id, portfolio_id, ref_source, source_record_id, node_id, field_path
      ) VALUES (
        v_asset_id, p_portfolio_id, 'draft', NULL, v_node_id, v_field_path
      )
      ON CONFLICT (asset_id, portfolio_id, ref_source, node_id, field_path) DO NOTHING;
    END LOOP;
  END IF;

  RETURN QUERY SELECT true, NULL::text, v_new_rev, v_new_rev, v_updated_at;
END;
$$;

-- ============================================================================
-- 4. Bounded Portfolio Version Checkpoint RPC (Max 10 Unpinned + Max 5 Pinned + 2 MiB Cap)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.p3_create_portfolio_version(
  p_portfolio_id uuid,
  p_user_id uuid,
  p_reason text DEFAULT 'manual',
  p_label text DEFAULT '',
  p_pinned boolean DEFAULT false,
  p_max_unpinned integer DEFAULT 10,
  p_max_pinned integer DEFAULT 5
)
RETURNS TABLE (
  ok boolean,
  error_code text,
  version_id uuid,
  version_number integer,
  pruned_count integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_actor_id uuid;
  v_row public.portfolios%ROWTYPE;
  v_next_ver integer;
  v_ver_id uuid;
  v_cap integer := GREATEST(1, LEAST(COALESCE(p_max_unpinned, 10), 25));
  v_pinned_cap integer := GREATEST(1, LEAST(COALESCE(p_max_pinned, 5), 10));
  v_pinned_count integer := 0;
  v_snapshot_bytes integer := 0;
  v_pruned integer := 0;
BEGIN
  IF auth.uid() IS NOT NULL THEN
    v_actor_id := auth.uid();
    IF p_user_id IS NOT NULL AND p_user_id <> v_actor_id THEN
      RETURN QUERY SELECT false, 'FORBIDDEN_USER_MISMATCH', NULL::uuid, NULL::integer, 0;
      RETURN;
    END IF;
  ELSE
    v_actor_id := p_user_id;
  END IF;

  IF v_actor_id IS NULL THEN
    RETURN QUERY SELECT false, 'UNAUTHORIZED', NULL::uuid, NULL::integer, 0;
    RETURN;
  END IF;

  IF p_reason NOT IN ('manual', 'pre_migration', 'pre_publish', 'restore_backup') THEN
    RETURN QUERY SELECT false, 'INVALID_REASON', NULL::uuid, NULL::integer, 0;
    RETURN;
  END IF;

  SELECT * INTO v_row
  FROM public.portfolios
  WHERE id = p_portfolio_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 'PORTFOLIO_NOT_FOUND', NULL::uuid, NULL::integer, 0;
    RETURN;
  END IF;

  IF v_row.user_id <> v_actor_id THEN
    RETURN QUERY SELECT false, 'FORBIDDEN', NULL::uuid, NULL::integer, 0;
    RETURN;
  END IF;

  -- Guard Supabase Free 500 MB DB against oversized legacy Base64 snapshots (2 MiB max per version)
  v_snapshot_bytes := octet_length(v_row.data::text);
  IF v_snapshot_bytes > 2097152 THEN
    RETURN QUERY SELECT false, 'SNAPSHOT_TOO_LARGE', NULL::uuid, NULL::integer, 0;
    RETURN;
  END IF;

  -- Enforce bounded pinned version cap per portfolio
  IF COALESCE(p_pinned, false) THEN
    SELECT count(*) INTO v_pinned_count
    FROM public.portfolio_versions pv
    WHERE pv.portfolio_id = p_portfolio_id
      AND pv.pinned = true;

    IF v_pinned_count >= v_pinned_cap THEN
      RETURN QUERY SELECT false, 'PINNED_LIMIT_REACHED', NULL::uuid, NULL::integer, 0;
      RETURN;
    END IF;
  END IF;

  SELECT COALESCE(MAX(pv.version_number), 0) + 1 INTO v_next_ver
  FROM public.portfolio_versions pv
  WHERE pv.portfolio_id = p_portfolio_id;

  INSERT INTO public.portfolio_versions (
    portfolio_id, user_id, version_number, schema_version, doc_revision,
    reason, label, pinned, snapshot
  ) VALUES (
    p_portfolio_id,
    v_actor_id,
    v_next_ver,
    v_row.schema_version,
    v_row.doc_revision,
    p_reason,
    left(COALESCE(p_label, ''), 120),
    COALESCE(p_pinned, false),
    v_row.data
  )
  RETURNING id INTO v_ver_id;

  -- Copy current draft asset references to this immutable version checkpoint
  INSERT INTO public.asset_references (
    asset_id, portfolio_id, ref_source, source_record_id, node_id, field_path
  )
  SELECT
    ar.asset_id, ar.portfolio_id, 'version', v_ver_id, ar.node_id, ar.field_path
  FROM public.asset_references ar
  WHERE ar.portfolio_id = p_portfolio_id
    AND ar.ref_source = 'draft'
  ON CONFLICT (asset_id, portfolio_id, ref_source, node_id, field_path) DO NOTHING;

  -- Enforce bounded retention: prune oldest unpinned checkpoints beyond v_cap (Supabase Free budget)
  WITH overflow AS (
    SELECT id
    FROM public.portfolio_versions
    WHERE portfolio_id = p_portfolio_id
      AND pinned = false
    ORDER BY version_number DESC
    OFFSET v_cap
  ),
  del_refs AS (
    DELETE FROM public.asset_references
    WHERE portfolio_id = p_portfolio_id
      AND ref_source = 'version'
      AND source_record_id IN (SELECT id FROM overflow)
  ),
  del_vers AS (
    DELETE FROM public.portfolio_versions
    WHERE id IN (SELECT id FROM overflow)
    RETURNING id
  )
  SELECT count(*) INTO v_pruned FROM del_vers;

  RETURN QUERY SELECT true, NULL::text, v_ver_id, v_next_ver, v_pruned;
END;
$$;

-- ============================================================================
-- 5. Least-Privilege Function Grants
-- ============================================================================
REVOKE ALL ON FUNCTION public.p3_save_portfolio_with_assets(uuid, uuid, integer, integer, text, text, text, text, text, text, text, text, text, integer, jsonb, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.p3_save_portfolio_with_assets(uuid, uuid, integer, integer, text, text, text, text, text, text, text, text, text, integer, jsonb, jsonb) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.p3_create_portfolio_version(uuid, uuid, text, text, boolean, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.p3_create_portfolio_version(uuid, uuid, text, text, boolean, integer, integer) TO authenticated, service_role;
