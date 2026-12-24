-- Needora Overhaul: Schema Fixes, Search Performance Indexes & Trigger Deduplication
-- Safe & idempotent additive migration

-- 1. Enable trigram extension for natural-language & partial substring search
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 2. Add retailer_profiles.website_url if missing
ALTER TABLE IF EXISTS public.retailer_profiles
  ADD COLUMN IF NOT EXISTS website_url text;

-- 3. Fix customer_searches: store human-readable search_city separately from PostGIS search_location
ALTER TABLE IF EXISTS public.customer_searches
  ADD COLUMN IF NOT EXISTS search_city text;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'customer_searches'
      AND column_name = 'search_location'
      AND is_nullable = 'NO'
  ) THEN
    ALTER TABLE public.customer_searches
      ALTER COLUMN search_location DROP NOT NULL;
  END IF;
END $$;

-- 4. Allow approved service providers to manage their own uploaded reels cleanly in product_reels
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'product_reels'
      AND column_name = 'provider_id'
  ) THEN
    DROP POLICY IF EXISTS "Providers can manage their own 9:16 video reels." ON public.product_reels;
    CREATE POLICY "Providers can manage their own 9:16 video reels."
      ON public.product_reels FOR ALL TO authenticated
      USING (
        provider_id IN (SELECT id FROM public.service_provider_profiles WHERE customer_id = (SELECT auth.uid()))
        OR public.is_active_admin()
      )
      WITH CHECK (
        provider_id IN (SELECT id FROM public.service_provider_profiles WHERE customer_id = (SELECT auth.uid()))
        OR public.is_active_admin()
      );
  END IF;
END $$;

-- 5. Deduplicate appointment_status_logs insertion between notify_appointment_status_change() and needora_log_appointment_change()
CREATE OR REPLACE FUNCTION public.notify_appointment_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_provider_owner uuid;
BEGIN
  IF TG_OP = 'INSERT' THEN
    SELECT customer_id INTO v_provider_owner
    FROM public.service_provider_profiles
    WHERE id = NEW.provider_id;

    IF v_provider_owner IS NOT NULL THEN
      INSERT INTO public.notifications (user_id, title, message, action_url)
      VALUES (
        v_provider_owner,
        'New Service Appointment Request',
        format('A customer booked a service slot on %s at %s.', NEW.appointment_date, NEW.time_slot),
        '/service-partner'
      );
    END IF;
  ELSIF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.notifications (user_id, title, message, action_url)
    VALUES (
      NEW.customer_id,
      format('Service Appointment: %s', UPPER(REPLACE(NEW.status, '_', ' '))),
      format('Your booking status moved from %s to %s.', OLD.status, NEW.status),
      '/appointments'
    );
  END IF;
  RETURN NEW;
END;
$$;

-- 6. Search, discovery, analytics & relational performance indexes
CREATE INDEX IF NOT EXISTS idx_retailer_profiles_city_kyc
  ON public.retailer_profiles (city, kyc_status, is_active);

CREATE INDEX IF NOT EXISTS idx_retailer_profiles_business_trgm
  ON public.retailer_profiles USING GIN (business_name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_service_provider_city_approval
  ON public.service_provider_profiles (city, approval_status, is_active);

CREATE INDEX IF NOT EXISTS idx_service_provider_name_trgm
  ON public.service_provider_profiles USING GIN (provider_name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_products_retailer_mod_avail
  ON public.products (retailer_id, moderation_status, is_available);

CREATE INDEX IF NOT EXISTS idx_products_name_trgm
  ON public.products USING GIN (product_name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_services_provider_active
  ON public.services (provider_id, is_active, moderation_status);

CREATE INDEX IF NOT EXISTS idx_customer_searches_customer_created
  ON public.customer_searches (customer_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_customer_searches_city
  ON public.customer_searches (search_city, search_mode);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
  ON public.notifications (user_id, is_read, created_at DESC);

NOTIFY pgrst, 'reload schema';
