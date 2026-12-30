-- A gold badge the admin gives to chosen businesses.
ALTER TABLE public.retailer_profiles ADD COLUMN IF NOT EXISTS is_gold boolean NOT NULL DEFAULT false;
ALTER TABLE public.service_provider_profiles ADD COLUMN IF NOT EXISTS is_gold boolean NOT NULL DEFAULT false;

-- Partners may edit their own profile, but not give themselves the badge.
CREATE OR REPLACE FUNCTION public.needora_guard_gold_badge() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
BEGIN
  IF current_user IN ('anon','authenticated') AND NEW.is_gold IS DISTINCT FROM (CASE WHEN TG_OP='UPDATE' THEN OLD.is_gold ELSE false END) THEN
    RAISE EXCEPTION 'Only Needora can give the gold badge.' USING ERRCODE='42501';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS needora_retailer_gold ON public.retailer_profiles;
CREATE TRIGGER needora_retailer_gold BEFORE INSERT OR UPDATE ON public.retailer_profiles FOR EACH ROW EXECUTE FUNCTION public.needora_guard_gold_badge();
DROP TRIGGER IF EXISTS needora_provider_gold ON public.service_provider_profiles;
CREATE TRIGGER needora_provider_gold BEFORE INSERT OR UPDATE ON public.service_provider_profiles FOR EACH ROW EXECUTE FUNCTION public.needora_guard_gold_badge();
-- The subcategory a service partner chose for a service. Products already have this column.
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS sub_category varchar(100);

NOTIFY pgrst, 'reload schema';
