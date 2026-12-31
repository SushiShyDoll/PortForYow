-- PortForYow — Phase 3 Fix Migration: Qualify pv.version_number in p3_create_portfolio_version
-- Applied to hosted Supabase as version 20261230193419.
-- Fixes PostgreSQL 42702 ambiguous column reference against RETURNS TABLE output parameter `version_number`.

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

  v_snapshot_bytes := octet_length(v_row.data::text);
  IF v_snapshot_bytes > 2097152 THEN
    RETURN QUERY SELECT false, 'SNAPSHOT_TOO_LARGE', NULL::uuid, NULL::integer, 0;
    RETURN;
  END IF;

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

  INSERT INTO public.asset_references (
    asset_id, portfolio_id, ref_source, source_record_id, node_id, field_path
  )
  SELECT
    ar.asset_id, ar.portfolio_id, 'version', v_ver_id, ar.node_id, ar.field_path
  FROM public.asset_references ar
  WHERE ar.portfolio_id = p_portfolio_id
    AND ar.ref_source = 'draft'
  ON CONFLICT (asset_id, portfolio_id, ref_source, source_record_id, node_id, field_path) DO NOTHING;

  WITH overflow AS (
    SELECT pv.id
    FROM public.portfolio_versions pv
    WHERE pv.portfolio_id = p_portfolio_id
      AND pv.pinned = false
    ORDER BY pv.version_number DESC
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

REVOKE ALL ON FUNCTION public.p3_create_portfolio_version(uuid, uuid, text, text, boolean, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.p3_create_portfolio_version(uuid, uuid, text, text, boolean, integer, integer) TO authenticated, service_role;
