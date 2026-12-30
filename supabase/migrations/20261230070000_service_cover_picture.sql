-- A service page can have its own cover picture, like a shop page.
ALTER TABLE public.service_provider_profiles ADD COLUMN IF NOT EXISTS cover_image_url text;
NOTIFY pgrst, 'reload schema';
