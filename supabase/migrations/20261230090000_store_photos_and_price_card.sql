-- Photos of the place or the work, and a menu card or rate card, for shops and service partners.
ALTER TABLE public.retailer_profiles ADD COLUMN IF NOT EXISTS photo_urls text[] NOT NULL DEFAULT '{}', ADD COLUMN IF NOT EXISTS price_card jsonb;
ALTER TABLE public.service_provider_profiles ADD COLUMN IF NOT EXISTS photo_urls text[] NOT NULL DEFAULT '{}', ADD COLUMN IF NOT EXISTS price_card jsonb;
NOTIFY pgrst, 'reload schema';
