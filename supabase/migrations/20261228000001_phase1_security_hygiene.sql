-- PortForYow — Phase 1 Security Hygiene Migration (PREPARED ONLY — NOT YET APPLIED LIVE)
-- Target Advisory Findings: Supabase Security Advisor Lints 0028 & 0029
--   `public.rls_auto_enable()` is a SECURITY DEFINER event trigger function currently
--   executable by PUBLIC / anon / authenticated via PostgREST RPC (/rest/v1/rpc/rls_auto_enable).
--
-- Effect:
--   Revokes direct EXECUTE permission from PUBLIC, anon, and authenticated roles while
--   preserving postgres / event trigger execution on DDL events.
--
-- Approval Boundary:
--   DO NOT apply to live Supabase project `andshonhztmlimdgpmmh` without explicit owner approval.
--
-- Verification Query (after approval & apply):
--   SELECT has_function_privilege('anon', 'public.rls_auto_enable()', 'EXECUTE') AS anon_can_exec,
--          has_function_privilege('authenticated', 'public.rls_auto_enable()', 'EXECUTE') AS auth_can_exec;
--   -- Expected: false, false
--
-- Rollback SQL (if ever needed):
--   GRANT EXECUTE ON FUNCTION public.rls_auto_enable() TO anon, authenticated;

DO $$
BEGIN
  IF to_regprocedure('public.rls_auto_enable()') IS NOT NULL THEN
    REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
      REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM anon;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
      REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM authenticated;
    END IF;
  END IF;
END;
$$;
