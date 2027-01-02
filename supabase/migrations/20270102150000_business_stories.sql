-- Stories: a photo or a short video that a business shows for 24 hours.
CREATE TABLE IF NOT EXISTS public.business_stories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  retailer_id uuid REFERENCES public.retailer_profiles(id) ON DELETE CASCADE,
  provider_id uuid REFERENCES public.service_provider_profiles(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('photo', 'video')),
  media_url text NOT NULL,
  bucket text NOT NULL,
  storage_key text NOT NULL,
  seconds numeric(5, 1) NOT NULL DEFAULT 6 CHECK (seconds BETWEEN 1 AND 60),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '24 hours',
  CHECK ((retailer_id IS NULL) <> (provider_id IS NULL))
);
CREATE INDEX IF NOT EXISTS business_stories_retailer ON public.business_stories (retailer_id, expires_at);
CREATE INDEX IF NOT EXISTS business_stories_provider ON public.business_stories (provider_id, expires_at);
-- Only the server reads and writes stories, so an expired one can't be fetched from outside.
ALTER TABLE public.business_stories ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.business_stories FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.business_stories TO service_role;
NOTIFY pgrst, 'reload schema';
