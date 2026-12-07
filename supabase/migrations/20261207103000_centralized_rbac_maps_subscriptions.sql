-- ============================================================================
-- NEEDORA UNIFIED RBAC, GOOGLE MAPS & RAZORPAY SUBSCRIPTIONS MIGRATION
-- Additive & idempotent against canonical live Supabase PostgreSQL schema
-- ============================================================================

-- 1. Location & Customer Identity Extensions
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS mobile_verified boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS suspension_reason text NULL;

ALTER TABLE public.retailer_profiles
  ADD COLUMN IF NOT EXISTS locality text NULL,
  ADD COLUMN IF NOT EXISTS country text NOT NULL DEFAULT 'India';

ALTER TABLE public.service_provider_profiles
  ADD COLUMN IF NOT EXISTS locality text NULL,
  ADD COLUMN IF NOT EXISTS country text NOT NULL DEFAULT 'India';

ALTER TABLE public.customer_addresses
  ADD COLUMN IF NOT EXISTS accuracy_meters double precision NULL,
  ADD COLUMN IF NOT EXISTS country text NOT NULL DEFAULT 'India';

-- 2. Centralized Multi-Role Table (public.user_roles)
CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  mobile_number varchar(30) NULL,
  role varchar(40) NOT NULL
    CHECK (role IN ('customer', 'retailer_partner', 'service_provider', 'admin', 'super_admin')),
  status varchar(20) NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'pending', 'suspended', 'rejected')),
  assigned_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  notes text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

CREATE INDEX IF NOT EXISTS idx_user_roles_user_status ON public.user_roles (user_id, status);
CREATE INDEX IF NOT EXISTS idx_user_roles_role_status ON public.user_roles (role, status);

CREATE OR REPLACE FUNCTION public.has_role(target_user_id uuid, target_role text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = target_user_id
      AND ur.role = target_role
      AND ur.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = (SELECT auth.uid())
      AND ur.role = 'super_admin'
      AND ur.status = 'active'
  ) OR EXISTS (
    SELECT 1 FROM public.admin_users au
    WHERE au.user_id = (SELECT auth.uid())
      AND au.role_key = 'super_admin'
      AND au.is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_active_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users au
    WHERE au.user_id = (SELECT auth.uid()) AND au.is_active = true
  ) OR EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = (SELECT auth.uid())
      AND ur.role IN ('admin', 'super_admin')
      AND ur.status = 'active'
  );
$$;

-- Auto-provision customer profile + default 'customer' role on auth.users signup
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  resolved_mobile varchar(30);
  resolved_name varchar(100);
BEGIN
  resolved_mobile := NULLIF(trim(NEW.phone), '');
  resolved_name := LEFT(
    COALESCE(
      NULLIF(trim(NEW.raw_user_meta_data->>'full_name'), ''),
      NULLIF(trim(NEW.raw_user_meta_data->>'name'), ''),
      NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), ''),
      'Needora Customer'
    ),
    100
  );

  INSERT INTO public.customers (
    id, mobile_number, email, full_name, mobile_verified, is_profile_completed, is_active, is_deleted
  )
  VALUES (
    NEW.id,
    resolved_mobile,
    NEW.email,
    resolved_name,
    (resolved_mobile IS NOT NULL),
    (resolved_name <> '' AND resolved_name <> 'Needora Customer'),
    true,
    false
  )
  ON CONFLICT (id) DO UPDATE SET
    email = COALESCE(EXCLUDED.email, public.customers.email),
    mobile_number = COALESCE(public.customers.mobile_number, EXCLUDED.mobile_number),
    mobile_verified = CASE WHEN resolved_mobile IS NOT NULL THEN true ELSE public.customers.mobile_verified END;

  INSERT INTO public.user_roles (user_id, mobile_number, role, status, notes)
  VALUES (NEW.id, resolved_mobile, 'customer', 'active', 'Auto-assigned customer role on signup')
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- Privilege-escalation prevention on public.user_roles
CREATE OR REPLACE FUNCTION public.prevent_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF current_user IN ('postgres', 'supabase_admin', 'service_role')
     OR current_setting('role', true) = 'service_role'
     OR pg_trigger_depth() > 1 THEN
    RETURN NEW;
  END IF;

  IF NEW.role IN ('admin', 'super_admin') AND NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'Forbidden: Only Super Admin may assign or modify administrator roles.';
  END IF;

  IF NOT public.is_active_admin() THEN
    IF TG_OP = 'UPDATE' THEN
      RAISE EXCEPTION 'Forbidden: Cannot self-modify role status.';
    END IF;
    IF NEW.user_id IS DISTINCT FROM (SELECT auth.uid()) THEN
      RAISE EXCEPTION 'Forbidden: Cannot assign roles to other users.';
    END IF;
    IF NEW.role IN ('retailer_partner', 'service_provider') THEN
      NEW.status := 'pending';
    ELSIF NEW.role = 'customer' THEN
      NEW.status := 'active';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_role_escalation ON public.user_roles;
CREATE TRIGGER trg_prevent_role_escalation
  BEFORE INSERT OR UPDATE ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_role_escalation();

-- Sync merchant approval/suspension into public.user_roles
CREATE OR REPLACE FUNCTION public.sync_retailer_role_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE mapped_status varchar(20);
BEGIN
  mapped_status := CASE
    WHEN NEW.is_active = false THEN 'suspended'
    WHEN NEW.kyc_status = 'approved' THEN 'active'
    WHEN NEW.kyc_status = 'rejected' THEN 'rejected'
    ELSE 'pending'
  END;

  INSERT INTO public.user_roles (user_id, role, status, notes)
  VALUES (NEW.customer_id, 'retailer_partner', mapped_status, 'Synced from retailer_profiles')
  ON CONFLICT (user_id, role) DO UPDATE SET status = EXCLUDED.status, updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_retailer_role ON public.retailer_profiles;
CREATE TRIGGER trg_sync_retailer_role
  AFTER INSERT OR UPDATE OF kyc_status, is_active ON public.retailer_profiles
  FOR EACH ROW EXECUTE FUNCTION public.sync_retailer_role_status();

CREATE OR REPLACE FUNCTION public.sync_provider_role_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE mapped_status varchar(20);
BEGIN
  mapped_status := CASE
    WHEN NEW.is_active = false OR NEW.approval_status = 'suspended' THEN 'suspended'
    WHEN NEW.approval_status = 'active' THEN 'active'
    ELSE 'pending'
  END;

  INSERT INTO public.user_roles (user_id, role, status, notes)
  VALUES (NEW.customer_id, 'service_provider', mapped_status, 'Synced from service_provider_profiles')
  ON CONFLICT (user_id, role) DO UPDATE SET status = EXCLUDED.status, updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_provider_role ON public.service_provider_profiles;
CREATE TRIGGER trg_sync_provider_role
  AFTER INSERT OR UPDATE OF approval_status, is_active ON public.service_provider_profiles
  FOR EACH ROW EXECUTE FUNCTION public.sync_provider_role_status();

-- Backfill existing records into user_roles
INSERT INTO public.user_roles (user_id, mobile_number, role, status, notes)
SELECT
  c.id,
  c.mobile_number,
  'customer',
  CASE WHEN c.is_active AND NOT c.is_deleted THEN 'active' ELSE 'suspended' END,
  'Backfilled customer role'
FROM public.customers c
ON CONFLICT (user_id, role) DO NOTHING;

INSERT INTO public.user_roles (user_id, role, status, notes)
SELECT
  rp.customer_id,
  'retailer_partner',
  CASE
    WHEN rp.is_active = false THEN 'suspended'
    WHEN rp.kyc_status = 'approved' THEN 'active'
    WHEN rp.kyc_status = 'rejected' THEN 'rejected'
    ELSE 'pending'
  END,
  'Backfilled retailer role'
FROM public.retailer_profiles rp
ON CONFLICT (user_id, role) DO UPDATE SET status = EXCLUDED.status;

INSERT INTO public.user_roles (user_id, role, status, notes)
SELECT
  sp.customer_id,
  'service_provider',
  CASE
    WHEN sp.is_active = false OR sp.approval_status = 'suspended' THEN 'suspended'
    WHEN sp.approval_status = 'active' THEN 'active'
    ELSE 'pending'
  END,
  'Backfilled service provider role'
FROM public.service_provider_profiles sp
ON CONFLICT (user_id, role) DO UPDATE SET status = EXCLUDED.status;

INSERT INTO public.user_roles (user_id, role, status, notes)
SELECT
  au.user_id,
  CASE WHEN au.role_key = 'super_admin' THEN 'super_admin' ELSE 'admin' END,
  CASE WHEN au.is_active THEN 'active' ELSE 'suspended' END,
  'Backfilled admin role'
FROM public.admin_users au
ON CONFLICT (user_id, role) DO UPDATE SET status = EXCLUDED.status;

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own roles" ON public.user_roles;
CREATE POLICY "Users read own roles"
  ON public.user_roles FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id OR public.is_active_admin());

DROP POLICY IF EXISTS "Super admins manage all roles" ON public.user_roles;
CREATE POLICY "Super admins manage all roles"
  ON public.user_roles FOR ALL TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- 3. PostGIS Nearby Search Across Verified Retailers & Service Providers
CREATE OR REPLACE FUNCTION public.search_nearby_needora_merchants(
  p_lat double precision,
  p_lng double precision,
  p_radius_km double precision DEFAULT 15,
  p_kind text DEFAULT 'all',
  p_category text DEFAULT NULL,
  p_limit integer DEFAULT 40
)
RETURNS TABLE (
  id uuid,
  slug text,
  merchant_kind text,
  name text,
  category text,
  address text,
  locality text,
  city text,
  latitude double precision,
  longitude double precision,
  verified boolean,
  is_online boolean,
  operating_radius_km integer,
  distance_km double precision
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  WITH origin AS (
    SELECT ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography AS pt
  ),
  combined AS (
    SELECT
      rp.id,
      rp.slug,
      'retailer'::text AS merchant_kind,
      rp.business_name::text AS name,
      rp.primary_category::text AS category,
      rp.address_line::text AS address,
      COALESCE(rp.locality, rp.city)::text AS locality,
      rp.city::text AS city,
      rp.latitude,
      rp.longitude,
      (rp.kyc_status = 'approved') AS verified,
      true AS is_online,
      NULL::integer AS operating_radius_km,
      ROUND((ST_Distance(rp.location, o.pt) / 1000.0)::numeric, 2)::double precision AS distance_km
    FROM public.retailer_profiles rp, origin o
    WHERE rp.is_active = true
      AND rp.kyc_status = 'approved'
      AND (p_kind IN ('all', 'retailer'))
      AND (p_category IS NULL OR p_category = '' OR p_category = 'All' OR rp.primary_category ILIKE '%' || p_category || '%')
      AND ST_DWithin(rp.location, o.pt, p_radius_km * 1000.0)

    UNION ALL

    SELECT
      sp.id,
      sp.slug,
      'service_provider'::text AS merchant_kind,
      sp.provider_name::text AS name,
      sp.primary_category::text AS category,
      sp.workshop_address::text AS address,
      COALESCE(sp.locality, sp.city)::text AS locality,
      sp.city::text AS city,
      sp.latitude,
      sp.longitude,
      (sp.approval_status = 'active') AS verified,
      sp.is_online,
      sp.operating_radius_km,
      ROUND((ST_Distance(sp.workshop_location, o.pt) / 1000.0)::numeric, 2)::double precision AS distance_km
    FROM public.service_provider_profiles sp, origin o
    WHERE sp.is_active = true
      AND sp.approval_status = 'active'
      AND (p_kind IN ('all', 'service_provider', 'provider'))
      AND (p_category IS NULL OR p_category = '' OR p_category = 'All' OR sp.primary_category ILIKE '%' || p_category || '%')
      AND ST_DWithin(sp.workshop_location, o.pt, LEAST(p_radius_km, GREATEST(sp.operating_radius_km, 5)) * 1000.0)
  )
  SELECT * FROM combined
  ORDER BY distance_km ASC
  LIMIT p_limit;
$$;

-- 4. Razorpay Subscriptions Support for Both Retailers & Service Providers
ALTER TABLE public.subscription_plans
  ADD COLUMN IF NOT EXISTS razorpay_plan_id text NULL,
  ADD COLUMN IF NOT EXISTS merchant_role text NOT NULL DEFAULT 'retailer';

ALTER TABLE public.subscriptions
  ALTER COLUMN retailer_id DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS provider_id uuid NULL REFERENCES public.service_provider_profiles(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS customer_id uuid NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS merchant_role text NOT NULL DEFAULT 'retailer',
  ADD COLUMN IF NOT EXISTS razorpay_plan_id text NULL,
  ADD COLUMN IF NOT EXISTS short_url text NULL,
  ADD COLUMN IF NOT EXISTS cancelled_at timestamptz NULL,
  ADD COLUMN IF NOT EXISTS ended_at timestamptz NULL;

ALTER TABLE public.subscriptions DROP CONSTRAINT IF EXISTS subscriptions_status_check;
ALTER TABLE public.subscriptions
  ADD CONSTRAINT subscriptions_status_check
  CHECK (status IN ('created', 'authenticated', 'active', 'pending', 'halted', 'paused', 'cancelled', 'completed', 'expired', 'past_due'));

CREATE INDEX IF NOT EXISTS idx_subscriptions_provider ON public.subscriptions (provider_id, status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_customer ON public.subscriptions (customer_id, merchant_role);
CREATE INDEX IF NOT EXISTS idx_subscriptions_rzp_id ON public.subscriptions (razorpay_subscription_id);
