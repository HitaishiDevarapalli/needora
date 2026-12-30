-- One account can own several businesses. A shop and a service with the same business_id are one business.
ALTER TABLE public.retailer_profiles ADD COLUMN IF NOT EXISTS business_id uuid;
ALTER TABLE public.service_provider_profiles ADD COLUMN IF NOT EXISTS business_id uuid;

-- Everyone keeps what they have: an account's shop and service stay together.
UPDATE public.retailer_profiles SET business_id = gen_random_uuid() WHERE business_id IS NULL;
UPDATE public.service_provider_profiles s
   SET business_id = coalesce((SELECT r.business_id FROM public.retailer_profiles r WHERE r.customer_id = s.customer_id LIMIT 1), gen_random_uuid())
 WHERE s.business_id IS NULL;

ALTER TABLE public.retailer_profiles ALTER COLUMN business_id SET DEFAULT gen_random_uuid(), ALTER COLUMN business_id SET NOT NULL;
ALTER TABLE public.service_provider_profiles ALTER COLUMN business_id SET DEFAULT gen_random_uuid(), ALTER COLUMN business_id SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS retailer_profiles_business_key ON public.retailer_profiles (business_id);
CREATE UNIQUE INDEX IF NOT EXISTS service_provider_profiles_business_key ON public.service_provider_profiles (business_id);

-- The old limit of one shop and one service per account. The server still refuses an email that belongs to someone else's business.
ALTER TABLE public.retailer_profiles DROP CONSTRAINT IF EXISTS retailer_profiles_customer_id_key, DROP CONSTRAINT IF EXISTS retailer_profiles_contact_email_key;
ALTER TABLE public.service_provider_profiles DROP CONSTRAINT IF EXISTS service_provider_profiles_customer_id_key, DROP CONSTRAINT IF EXISTS service_provider_profiles_contact_email_key;
CREATE INDEX IF NOT EXISTS retailer_profiles_owner_idx ON public.retailer_profiles (customer_id);
CREATE INDEX IF NOT EXISTS service_provider_profiles_owner_idx ON public.service_provider_profiles (customer_id);

-- Only Needora's server adds businesses. Without this a signed-in person could add one that is already approved.
REVOKE INSERT ON public.retailer_profiles, public.service_provider_profiles FROM anon, authenticated;

-- A second business that is still being checked must not close the first one, so the role follows the best of them.
CREATE OR REPLACE FUNCTION public.sync_retailer_role_status() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE mapped_status varchar(20);
BEGIN
  SELECT CASE
    WHEN bool_or(is_active AND kyc_status = 'approved') THEN 'active'
    WHEN bool_or(is_active AND kyc_status NOT IN ('approved', 'rejected')) THEN 'pending'
    WHEN bool_or(is_active AND kyc_status = 'rejected') THEN 'rejected'
    ELSE 'suspended'
  END INTO mapped_status FROM public.retailer_profiles WHERE customer_id = NEW.customer_id;
  INSERT INTO public.user_roles (user_id, role, status, notes)
  VALUES (NEW.customer_id, 'retailer_partner', mapped_status, 'Synced from retailer_profiles')
  ON CONFLICT (user_id, role) DO UPDATE SET status = EXCLUDED.status, updated_at = now();
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.sync_provider_role_status() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE mapped_status varchar(20);
BEGIN
  SELECT CASE
    WHEN bool_or(is_active AND approval_status = 'active') THEN 'active'
    WHEN bool_or(is_active AND approval_status NOT IN ('active', 'suspended')) THEN 'pending'
    ELSE 'suspended'
  END INTO mapped_status FROM public.service_provider_profiles WHERE customer_id = NEW.customer_id;
  INSERT INTO public.user_roles (user_id, role, status, notes)
  VALUES (NEW.customer_id, 'service_provider', mapped_status, 'Synced from service_provider_profiles')
  ON CONFLICT (user_id, role) DO UPDATE SET status = EXCLUDED.status, updated_at = now();
  RETURN NEW;
END $$;

NOTIFY pgrst, 'reload schema';
