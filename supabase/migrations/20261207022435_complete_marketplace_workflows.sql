-- Additive extension of the existing canonical Supabase tables. Existing records stay in place.
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS slug text;
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS slug text;
ALTER TABLE public.retailer_profiles ADD COLUMN IF NOT EXISTS slug text;
ALTER TABLE public.service_provider_profiles ADD COLUMN IF NOT EXISTS slug text;

CREATE OR REPLACE FUNCTION public.needora_assign_catalog_slug() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE label text;
BEGIN
  IF NEW.slug IS NULL OR NEW.slug='' THEN
    label:=left(trim(both '-' from regexp_replace(lower(to_jsonb(NEW)->>TG_ARGV[0]),'[^a-z0-9]+','-','g')),80);
    NEW.slug:=coalesce(nullif(label,''),TG_ARGV[1])||'-'||replace(NEW.id::text,'-','');
  END IF;
  IF NEW.slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' THEN RAISE EXCEPTION 'Invalid listing slug.'; END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.needora_assign_catalog_slug() FROM PUBLIC,anon,authenticated;

CREATE TRIGGER needora_product_slug BEFORE INSERT OR UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.needora_assign_catalog_slug('product_name','product');
CREATE TRIGGER needora_service_slug BEFORE INSERT OR UPDATE ON public.services FOR EACH ROW EXECUTE FUNCTION public.needora_assign_catalog_slug('service_name','service');
CREATE TRIGGER needora_retailer_slug BEFORE INSERT OR UPDATE ON public.retailer_profiles FOR EACH ROW EXECUTE FUNCTION public.needora_assign_catalog_slug('business_name','shop');
CREATE TRIGGER needora_provider_slug BEFORE INSERT OR UPDATE ON public.service_provider_profiles FOR EACH ROW EXECUTE FUNCTION public.needora_assign_catalog_slug('provider_name','provider');
UPDATE public.products SET slug=slug WHERE slug IS NULL;
UPDATE public.services SET slug=slug WHERE slug IS NULL;
UPDATE public.retailer_profiles SET slug=slug WHERE slug IS NULL;
UPDATE public.service_provider_profiles SET slug=slug WHERE slug IS NULL;
ALTER TABLE public.products ALTER COLUMN slug SET NOT NULL;
ALTER TABLE public.services ALTER COLUMN slug SET NOT NULL;
ALTER TABLE public.retailer_profiles ALTER COLUMN slug SET NOT NULL;
ALTER TABLE public.service_provider_profiles ALTER COLUMN slug SET NOT NULL;
CREATE UNIQUE INDEX products_slug_unique ON public.products(slug);
CREATE UNIQUE INDEX services_slug_unique ON public.services(slug);
CREATE UNIQUE INDEX retailer_profiles_slug_unique ON public.retailer_profiles(slug);
CREATE UNIQUE INDEX service_provider_profiles_slug_unique ON public.service_provider_profiles(slug);

ALTER TABLE public.services ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT '';
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS image_paths text[] NOT NULL DEFAULT '{}';
ALTER TABLE public.service_provider_profiles ADD COLUMN IF NOT EXISTS kyc_document_path text;
ALTER TABLE public.service_provider_profiles ADD COLUMN IF NOT EXISTS review_notes text;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS city text;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS location_label text;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS latitude double precision;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS longitude double precision;
-- A manually entered address does not require permission to read device coordinates.
ALTER TABLE public.customer_addresses ALTER COLUMN latitude DROP NOT NULL;
ALTER TABLE public.customer_addresses ALTER COLUMN longitude DROP NOT NULL;
ALTER TABLE public.customer_addresses ALTER COLUMN coordinates DROP NOT NULL;
ALTER TABLE public.service_appointments ALTER COLUMN service_latitude DROP NOT NULL;
ALTER TABLE public.service_appointments ALTER COLUMN service_longitude DROP NOT NULL;
ALTER TABLE public.service_appointments ALTER COLUMN service_location DROP NOT NULL;
ALTER TABLE public.service_appointments ADD COLUMN IF NOT EXISTS updated_by uuid REFERENCES public.customers(id) ON DELETE SET NULL;
ALTER TABLE public.service_appointments ADD COLUMN IF NOT EXISTS change_note text;
ALTER TABLE public.appointment_status_logs ADD COLUMN IF NOT EXISTS actor_id uuid REFERENCES public.customers(id) ON DELETE SET NULL;
ALTER TABLE public.appointment_status_logs ADD COLUMN IF NOT EXISTS event_type text NOT NULL DEFAULT 'status';
ALTER TABLE public.appointment_status_logs ADD COLUMN IF NOT EXISTS metadata jsonb NOT NULL DEFAULT '{}';

CREATE TABLE public.provider_availability (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL REFERENCES public.service_provider_profiles(id) ON DELETE CASCADE,
  appointment_date date NOT NULL,
  time_slot text NOT NULL,
  is_available boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(provider_id,appointment_date,time_slot)
);
ALTER TABLE public.provider_availability ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.provider_availability FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON TABLE public.provider_availability TO service_role;
-- Fails safely instead of deleting or changing an existing conflicting booking.
CREATE UNIQUE INDEX service_appointments_active_slot_unique ON public.service_appointments(provider_id,appointment_date,time_slot)
WHERE status IN ('requested','confirmed','en_route','in_progress');

CREATE OR REPLACE FUNCTION public.needora_check_appointment_slot() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
BEGIN
  IF TG_OP='INSERT' OR NEW.appointment_date IS DISTINCT FROM OLD.appointment_date OR NEW.time_slot IS DISTINCT FROM OLD.time_slot THEN
    PERFORM id FROM public.service_provider_profiles WHERE id=NEW.provider_id AND is_active AND approval_status='active' FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'This provider is unavailable.'; END IF;
    IF EXISTS(SELECT 1 FROM public.provider_availability WHERE provider_id=NEW.provider_id AND appointment_date=NEW.appointment_date AND time_slot=NEW.time_slot AND NOT is_available) THEN
      RAISE EXCEPTION 'This arrival window is unavailable. Choose another slot.';
    END IF;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.needora_check_appointment_slot() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER needora_appointment_slot BEFORE INSERT OR UPDATE ON public.service_appointments FOR EACH ROW EXECUTE FUNCTION public.needora_check_appointment_slot();

CREATE OR REPLACE FUNCTION public.needora_log_appointment_change() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
BEGIN
  IF TG_OP='INSERT' THEN
    INSERT INTO public.appointment_status_logs(appointment_id,previous_status,new_status,actor_id,event_type,change_reason)
    VALUES(NEW.id,'created',NEW.status,coalesce(NEW.updated_by,NEW.customer_id),'created','Appointment requested');
  ELSIF NEW.status IS DISTINCT FROM OLD.status OR NEW.appointment_date IS DISTINCT FROM OLD.appointment_date OR NEW.time_slot IS DISTINCT FROM OLD.time_slot OR NEW.payment_status IS DISTINCT FROM OLD.payment_status OR NEW.final_amount_inr IS DISTINCT FROM OLD.final_amount_inr THEN
    INSERT INTO public.appointment_status_logs(appointment_id,previous_status,new_status,actor_id,event_type,change_reason,metadata)
    VALUES(NEW.id,OLD.status,NEW.status,NEW.updated_by,
      CASE WHEN NEW.status IS DISTINCT FROM OLD.status THEN 'status' WHEN NEW.appointment_date IS DISTINCT FROM OLD.appointment_date OR NEW.time_slot IS DISTINCT FROM OLD.time_slot THEN 'rescheduled' ELSE 'payment' END,
      NEW.change_note,jsonb_build_object('previousDate',OLD.appointment_date,'date',NEW.appointment_date,'previousSlot',OLD.time_slot,'slot',NEW.time_slot,'paymentStatus',NEW.payment_status,'finalAmount',NEW.final_amount_inr));
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.needora_log_appointment_change() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER needora_appointment_history AFTER INSERT OR UPDATE ON public.service_appointments FOR EACH ROW EXECUTE FUNCTION public.needora_log_appointment_change();

CREATE TABLE public.retailer_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  retailer_id uuid NOT NULL REFERENCES public.retailer_profiles(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK(rating BETWEEN 1 AND 5),
  review_text text NOT NULL DEFAULT '',
  is_approved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX retailer_reviews_purchase_unique ON public.retailer_reviews(customer_id,order_id,coalesce(product_id,'00000000-0000-0000-0000-000000000000'::uuid));
ALTER TABLE public.retailer_reviews ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.retailer_reviews FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON TABLE public.retailer_reviews TO service_role;
ALTER TABLE public.service_reviews ALTER COLUMN is_approved SET DEFAULT false;
-- Browser access remains through authorized server APIs. Remove unused table-level privileges.
REVOKE TRUNCATE,REFERENCES,TRIGGER,MAINTAIN ON ALL TABLES IN SCHEMA public FROM anon,authenticated;
DROP POLICY IF EXISTS "Authenticated users can read basic active customer profiles." ON public.customers;
NOTIFY pgrst,'reload schema';
