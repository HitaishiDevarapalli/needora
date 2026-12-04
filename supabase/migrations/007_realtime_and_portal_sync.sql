-- ============================================================================
-- NEEDORA CENTRALIZED PORTAL SYNCHRONIZATION & REALTIME MIGRATION (007)
-- 1. Expands moderation & approval statuses for strict publishing workflows
-- 2. Enables Supabase Realtime replication across all shared operational tables
-- 3. Auto-dispatches notifications on cross-portal state transitions
-- ============================================================================

-- 1. Standardize Full Publication Lifecycle States (draft, pending, approved, published, rejected, suspended, archived)
ALTER TABLE public.products
  DROP CONSTRAINT IF EXISTS products_moderation_status_check;
ALTER TABLE public.products
  ADD CONSTRAINT products_moderation_status_check
  CHECK (moderation_status IN ('draft', 'pending', 'approved', 'published', 'rejected', 'suspended', 'flagged', 'hidden', 'archived'));

ALTER TABLE public.product_reels
  DROP CONSTRAINT IF EXISTS product_reels_moderation_status_check;
ALTER TABLE public.product_reels
  ADD CONSTRAINT product_reels_moderation_status_check
  CHECK (moderation_status IN ('draft', 'pending', 'approved', 'published', 'rejected', 'suspended', 'flagged', 'hidden', 'archived'));

ALTER TABLE public.services
  DROP CONSTRAINT IF EXISTS services_moderation_status_check;
ALTER TABLE public.services
  ADD CONSTRAINT services_moderation_status_check
  CHECK (moderation_status IN ('draft', 'pending', 'approved', 'published', 'rejected', 'suspended', 'flagged', 'hidden', 'archived'));

ALTER TABLE public.retailer_profiles
  DROP CONSTRAINT IF EXISTS retailer_profiles_kyc_status_check;
ALTER TABLE public.retailer_profiles
  ADD CONSTRAINT retailer_profiles_kyc_status_check
  CHECK (kyc_status IN ('pending', 'approved', 'rejected', 'requires_reupload', 'suspended', 'archived'));

-- Ensure public policies enforce strictly published/approved active visibility
DROP POLICY IF EXISTS "Anyone can browse active and in-stock products." ON public.products;
CREATE POLICY "Anyone can browse active and in-stock products."
  ON public.products FOR SELECT TO public
  USING (
    is_active = true
    AND moderation_status IN ('approved', 'published')
    AND retailer_id IN (
      SELECT id FROM public.retailer_profiles
      WHERE kyc_status = 'approved' AND is_active = true
    )
  );

DROP POLICY IF EXISTS "Anyone can stream published 9:16 short video reels." ON public.product_reels;
CREATE POLICY "Anyone can stream published 9:16 short video reels."
  ON public.product_reels FOR SELECT TO public
  USING (
    is_active = true
    AND moderation_status IN ('approved', 'published')
    AND retailer_id IN (
      SELECT id FROM public.retailer_profiles
      WHERE kyc_status = 'approved' AND is_active = true
    )
  );

-- 2. Enable Supabase Realtime Publication on Shared Tables
DO $$
DECLARE
  t text;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    FOREACH t IN ARRAY ARRAY[
      'categories',
      'subcategories',
      'retailer_profiles',
      'service_provider_profiles',
      'products',
      'product_reels',
      'services',
      'service_appointments',
      'provider_leads',
      'notifications',
      'flagged_content',
      'platform_reports_complaints',
      'cms_settings',
      'cms_sections',
      'cms_banners',
      'orders',
      'service_reviews',
      'provider_reviews',
      'coupons_offers',
      'shop_follows'
    ]
    LOOP
      BEGIN
        EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I;', t);
      EXCEPTION
        WHEN duplicate_object THEN NULL;
        WHEN undefined_table THEN NULL;
      END;
    END LOOP;
  END IF;
END;
$$;

-- 3. Cross-Portal Automatic Notification Trigger on Service Appointment Status Transitions
CREATE OR REPLACE FUNCTION public.notify_appointment_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_provider_user_id uuid;
BEGIN
  IF TG_OP = 'INSERT' THEN
    SELECT customer_id INTO v_provider_user_id
    FROM public.service_provider_profiles
    WHERE id = NEW.provider_id;

    IF v_provider_user_id IS NOT NULL THEN
      INSERT INTO public.notifications (user_id, title, message, action_url)
      VALUES (
        v_provider_user_id,
        'New Service Booking Request',
        format('New booking from %s on %s (%s).', NEW.customer_name, NEW.appointment_date::text, NEW.time_slot),
        '/provider/appointments'
      );
    END IF;
  ELSIF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.appointment_status_logs (appointment_id, previous_status, new_status, change_reason)
    VALUES (NEW.id, OLD.status, NEW.status, NEW.cancellation_reason);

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

DROP TRIGGER IF EXISTS trg_notify_appointment_change ON public.service_appointments;
CREATE TRIGGER trg_notify_appointment_change
  AFTER INSERT OR UPDATE ON public.service_appointments
  FOR EACH ROW EXECUTE FUNCTION public.notify_appointment_status_change();
