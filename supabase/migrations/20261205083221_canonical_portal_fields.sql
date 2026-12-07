ALTER TABLE public.retailer_profiles
  ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS contact_phone varchar(30),
  ADD COLUMN IF NOT EXISTS logo_url text,
  ADD COLUMN IF NOT EXISTS cover_image_url text;

ALTER TABLE public.service_provider_profiles
  ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS contact_phone varchar(30),
  ADD COLUMN IF NOT EXISTS profile_image_url text,
  ADD COLUMN IF NOT EXISTS working_hours text,
  ADD COLUMN IF NOT EXISTS service_localities text[] NOT NULL DEFAULT '{}';

-- NULL means quantity tracking has not been enabled for an existing product.
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS stock_qty integer CHECK (stock_qty >= 0);

-- Both partner types publish through the existing reel moderation pipeline.
ALTER TABLE public.product_reels
  ALTER COLUMN retailer_id DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS provider_id uuid REFERENCES public.service_provider_profiles(id) ON DELETE CASCADE;
ALTER TABLE public.product_reels ADD CONSTRAINT product_reels_one_owner
  CHECK (num_nonnulls(retailer_id, provider_id) = 1);
CREATE INDEX IF NOT EXISTS product_reels_provider_id_idx ON public.product_reels(provider_id);

-- The server role is trusted only after the API has authorized the user.
-- Direct authenticated requests continue to require an active admin identity.
CREATE OR REPLACE FUNCTION public.prevent_merchant_self_approval()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND current_user NOT IN ('postgres', 'service_role')
     AND NOT public.is_active_admin() THEN
    IF TG_TABLE_NAME = 'retailer_profiles' AND NEW.kyc_status IS DISTINCT FROM OLD.kyc_status THEN
      RAISE EXCEPTION 'Only an active Administrator may modify kyc_status.' USING ERRCODE = '42501';
    END IF;
    IF TG_TABLE_NAME = 'service_provider_profiles' AND NEW.approval_status IS DISTINCT FROM OLD.approval_status THEN
      RAISE EXCEPTION 'Only an active Administrator may modify approval_status.' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
