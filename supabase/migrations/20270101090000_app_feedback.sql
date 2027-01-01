-- Answers from the separate feedback site. Anyone can send one; only the Needora team can read them.
CREATE TABLE IF NOT EXISTS public.app_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  product text NOT NULL CHECK (product IN ('customer', 'business', 'admin', 'website')),
  contact text CHECK (char_length(contact) <= 160),
  answers jsonb NOT NULL CHECK (jsonb_typeof(answers) = 'object' AND pg_column_size(answers) <= 16000),
  has_problem boolean NOT NULL DEFAULT false,
  photos text[] NOT NULL DEFAULT '{}' CHECK (cardinality(photos) <= 3 AND array_to_string(photos, ',', '?') ~ '^([0-9a-f-]{36}\.jpg(,|$))*$'),
  device text CHECK (char_length(device) <= 400),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'fixing', 'fixed')),
  team_note text CHECK (char_length(team_note) <= 1000)
);
CREATE INDEX IF NOT EXISTS app_feedback_newest ON public.app_feedback (created_at DESC);
ALTER TABLE public.app_feedback ENABLE ROW LEVEL SECURITY;

-- An admin who uses an authenticator app must have entered its code as well.
CREATE OR REPLACE FUNCTION public.can_read_feedback() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT public.is_active_admin() AND (
    (SELECT auth.jwt() ->> 'aal') = 'aal2'
    OR NOT EXISTS (SELECT 1 FROM auth.mfa_factors f WHERE f.user_id = (SELECT auth.uid()) AND f.status = 'verified'));
$$;

-- The form is open to everyone, so a flood of answers or pictures has to stop somewhere.
CREATE OR REPLACE FUNCTION public.limit_feedback() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF (SELECT count(*) FROM public.app_feedback WHERE created_at > now() - interval '1 hour') >= 150 THEN
    RAISE EXCEPTION 'FEEDBACK_BUSY';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS limit_feedback ON public.app_feedback;
CREATE TRIGGER limit_feedback BEFORE INSERT ON public.app_feedback FOR EACH ROW EXECUTE FUNCTION public.limit_feedback();

CREATE OR REPLACE FUNCTION public.feedback_photo_room() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT count(*) FILTER (WHERE created_at > now() - interval '1 hour') < 200
    AND coalesce(sum((metadata ->> 'size')::bigint), 0) < 300000000
  FROM storage.objects WHERE bucket_id = 'feedback-photos';
$$;

REVOKE ALL ON FUNCTION public.can_read_feedback(), public.limit_feedback(), public.feedback_photo_room() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.can_read_feedback() TO authenticated;
GRANT EXECUTE ON FUNCTION public.feedback_photo_room() TO anon;

REVOKE ALL ON public.app_feedback FROM anon, authenticated;
GRANT INSERT (id, product, contact, answers, has_problem, photos, device) ON public.app_feedback TO anon;
GRANT SELECT, DELETE, UPDATE (status, team_note) ON public.app_feedback TO authenticated;
GRANT ALL ON public.app_feedback TO service_role;

DROP POLICY IF EXISTS "Anyone can send feedback" ON public.app_feedback;
CREATE POLICY "Anyone can send feedback" ON public.app_feedback FOR INSERT TO anon WITH CHECK (true);
DROP POLICY IF EXISTS "Team reads feedback" ON public.app_feedback;
CREATE POLICY "Team reads feedback" ON public.app_feedback FOR SELECT TO authenticated USING ((SELECT public.can_read_feedback()));
DROP POLICY IF EXISTS "Team marks feedback" ON public.app_feedback;
CREATE POLICY "Team marks feedback" ON public.app_feedback FOR UPDATE TO authenticated USING ((SELECT public.can_read_feedback())) WITH CHECK ((SELECT public.can_read_feedback()));
DROP POLICY IF EXISTS "Team deletes feedback" ON public.app_feedback;
CREATE POLICY "Team deletes feedback" ON public.app_feedback FOR DELETE TO authenticated USING ((SELECT public.can_read_feedback()));

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('feedback-photos', 'feedback-photos', false, 2000000, ARRAY['image/jpeg'])
ON CONFLICT (id) DO UPDATE SET public = false, file_size_limit = 2000000, allowed_mime_types = ARRAY['image/jpeg'];

DROP POLICY IF EXISTS "Anyone can send a feedback picture" ON storage.objects;
CREATE POLICY "Anyone can send a feedback picture" ON storage.objects FOR INSERT TO anon
  WITH CHECK (bucket_id = 'feedback-photos' AND name ~ '^[0-9a-f-]{36}\.jpg$' AND (SELECT public.feedback_photo_room()));
DROP POLICY IF EXISTS "Team sees feedback pictures" ON storage.objects;
CREATE POLICY "Team sees feedback pictures" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'feedback-photos' AND (SELECT public.can_read_feedback()));
DROP POLICY IF EXISTS "Team deletes feedback pictures" ON storage.objects;
CREATE POLICY "Team deletes feedback pictures" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'feedback-photos' AND (SELECT public.can_read_feedback()));
NOTIFY pgrst, 'reload schema';
