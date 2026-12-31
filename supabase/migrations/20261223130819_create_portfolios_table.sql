-- PortForYow — Baseline Migration (Git-tracked match of live remote migration 20261223130819)
-- Live Project Audited (Read-Only): andshonhztmlimdgpmmh (PostgreSQL 17.12, ap-south-1)
-- NOTE: Already applied on live Supabase under version 20261223130819.
--       Safe and idempotent for fresh local or staging databases.

CREATE TABLE IF NOT EXISTS public.portfolios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT 'Untitled PortForYow'
    CONSTRAINT portfolios_name_check CHECK (char_length(btrim(name)) > 0 AND char_length(name) <= 120),
  handle text NOT NULL DEFAULT 'my-portfolio'
    CONSTRAINT portfolios_handle_check CHECK (char_length(handle) <= 64),
  description text NOT NULL DEFAULT ''
    CONSTRAINT portfolios_description_check CHECK (char_length(description) <= 500),
  template_id text,
  mode text NOT NULL DEFAULT 'blank',
  status text NOT NULL DEFAULT 'draft'
    CONSTRAINT portfolios_status_check CHECK (status = ANY (ARRAY['draft'::text, 'published'::text])),
  theme_bg text NOT NULL DEFAULT '#111111',
  theme_accent text NOT NULL DEFAULT '#4E7276',
  theme_text text NOT NULL DEFAULT '#E8E8E8',
  section_count integer NOT NULL DEFAULT 0
    CONSTRAINT portfolios_section_count_check CHECK (section_count >= 0),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS portfolios_user_id_updated_at_idx
  ON public.portfolios USING btree (user_id, updated_at DESC);

CREATE OR REPLACE FUNCTION public.set_portfolios_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  new.updated_at = now();
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS trg_portfolios_updated_at ON public.portfolios;
CREATE TRIGGER trg_portfolios_updated_at
  BEFORE UPDATE ON public.portfolios
  FOR EACH ROW
  EXECUTE FUNCTION public.set_portfolios_updated_at();

ALTER TABLE public.portfolios ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own portfolios" ON public.portfolios;
CREATE POLICY "Users can view own portfolios"
  ON public.portfolios
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can create own portfolios" ON public.portfolios;
CREATE POLICY "Users can create own portfolios"
  ON public.portfolios
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update own portfolios" ON public.portfolios;
CREATE POLICY "Users can update own portfolios"
  ON public.portfolios
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete own portfolios" ON public.portfolios;
CREATE POLICY "Users can delete own portfolios"
  ON public.portfolios
  FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);
