-- ============================================================================
-- NEEDORA CENTRALIZED RBAC & SECURITY AUDIT MIGRATION (010)
-- Unified authentication & role-based access control across all 4 portals
-- Reuses existing public.customers, public.retailer_profiles,
-- public.service_provider_profiles, public.admin_users & user_mfa_credentials
-- ============================================================================

-- 1. Extend existing identity tables (idempotent)
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS email varchar(255) NULL,
  ADD COLUMN IF NOT EXISTS mobile_verified boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS suspension_reason text NULL;

CREATE INDEX IF NOT EXISTS idx_customers_email ON public.customers (email);
CREATE INDEX IF NOT EXISTS idx_customers_active ON public.customers (is_active, is_deleted);

ALTER TABLE public.admin_users
  ADD COLUMN IF NOT EXISTS role_key varchar(30) NOT NULL DEFAULT 'admin'
    CHECK (role_key IN ('admin', 'super_admin'));

-- 2. Create centralized public.user_roles table
-- One user (same user_id + mobile_number) can hold multiple roles safely.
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
CREATE INDEX IF NOT EXISTS idx_user_roles_mobile ON public.user_roles (mobile_number);

DROP TRIGGER IF EXISTS trg_user_roles_updated_at ON public.user_roles;
CREATE TRIGGER trg_user_roles_updated_at
  BEFORE UPDATE ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. Security Definer Role Helpers (recursion-safe)
CREATE OR REPLACE FUNCTION public.has_role(target_user_id uuid, target_role text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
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
SET search_path = public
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
SET search_path = public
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

-- 4. Auto-create customer profile & default 'customer' role on auth.users signup
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  resolved_mobile varchar(30);
  resolved_name varchar(100);
BEGIN
  resolved_mobile := COALESCE(
    NULLIF(trim(NEW.phone), ''),
    'pending-' || substr(NEW.id::text, 1, 12)
  );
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
    id,
    mobile_number,
    email,
    full_name,
    mobile_verified,
    is_active,
    is_deleted
  )
  VALUES (
    NEW.id,
    resolved_mobile,
    NEW.email,
    resolved_name,
    (NEW.phone IS NOT NULL AND NEW.phone <> ''),
    true,
    false
  )
  ON CONFLICT (id) DO UPDATE SET
    email = COALESCE(EXCLUDED.email, public.customers.email),
    mobile_number = CASE
      WHEN public.customers.mobile_number LIKE 'pending-%' AND NEW.phone IS NOT NULL AND NEW.phone <> ''
        THEN NEW.phone
      ELSE public.customers.mobile_number
    END,
    mobile_verified = CASE
      WHEN NEW.phone IS NOT NULL AND NEW.phone <> '' THEN true
      ELSE public.customers.mobile_verified
    END;

  INSERT INTO public.user_roles (user_id, mobile_number, role, status, notes)
  VALUES (
    NEW.id,
    NULLIF(trim(NEW.phone), ''),
    'customer',
    'active',
    'Auto-provisioned customer role on registration'
  )
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- 5. Strict Privilege Escalation Prevention on public.user_roles
CREATE OR REPLACE FUNCTION public.prevent_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Trusted backend/service-role or internal triggers can manage roles
  IF current_setting('role', true) = 'service_role' OR pg_trigger_depth() > 1 THEN
    RETURN NEW;
  END IF;

  -- Only verified super_admin may grant/modify admin or super_admin roles
  IF NEW.role IN ('admin', 'super_admin') AND NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'Forbidden: Only a Super Admin may assign or modify admin privileges.';
  END IF;

  -- Non-admins cannot self-approve merchant roles or mutate existing role status
  IF NOT public.is_active_admin() THEN
    IF TG_OP = 'UPDATE' THEN
      RAISE EXCEPTION 'Forbidden: You cannot modify existing role status.';
    END IF;
    IF NEW.user_id IS DISTINCT FROM (SELECT auth.uid()) THEN
      RAISE EXCEPTION 'Forbidden: Cannot assign roles for another user.';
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

-- 6. Auto-sync merchant application approval into public.user_roles
CREATE OR REPLACE FUNCTION public.sync_retailer_role_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  mapped_status varchar(20);
  cust_mobile varchar(30);
BEGIN
  mapped_status := CASE
    WHEN NEW.is_active = false THEN 'suspended'
    WHEN NEW.kyc_status = 'approved' THEN 'active'
    WHEN NEW.kyc_status = 'rejected' THEN 'rejected'
    ELSE 'pending'
  END;

  SELECT mobile_number INTO cust_mobile FROM public.customers WHERE id = NEW.customer_id;

  INSERT INTO public.user_roles (user_id, mobile_number, role, status, notes)
  VALUES (NEW.customer_id, cust_mobile, 'retailer_partner', mapped_status, 'Synced from retailer_profiles')
  ON CONFLICT (user_id, role) DO UPDATE
    SET status = EXCLUDED.status,
        mobile_number = COALESCE(EXCLUDED.mobile_number, public.user_roles.mobile_number),
        updated_at = now();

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
SET search_path = public
AS $$
DECLARE
  mapped_status varchar(20);
  cust_mobile varchar(30);
BEGIN
  mapped_status := CASE
    WHEN NEW.is_active = false OR NEW.approval_status = 'suspended' THEN 'suspended'
    WHEN NEW.approval_status = 'active' THEN 'active'
    ELSE 'pending'
  END;

  SELECT mobile_number INTO cust_mobile FROM public.customers WHERE id = NEW.customer_id;

  INSERT INTO public.user_roles (user_id, mobile_number, role, status, notes)
  VALUES (NEW.customer_id, cust_mobile, 'service_provider', mapped_status, 'Synced from service_provider_profiles')
  ON CONFLICT (user_id, role) DO UPDATE
    SET status = EXCLUDED.status,
        mobile_number = COALESCE(EXCLUDED.mobile_number, public.user_roles.mobile_number),
        updated_at = now();

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_provider_role ON public.service_provider_profiles;
CREATE TRIGGER trg_sync_provider_role
  AFTER INSERT OR UPDATE OF approval_status, is_active ON public.service_provider_profiles
  FOR EACH ROW EXECUTE FUNCTION public.sync_provider_role_status();

-- Prevent customers from re-activating themselves or modifying privileged account flags directly
CREATE OR REPLACE FUNCTION public.protect_customer_account_flags()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF current_setting('role', true) = 'service_role' OR public.is_active_admin() THEN
    RETURN NEW;
  END IF;
  IF NEW.is_active IS DISTINCT FROM OLD.is_active
     OR NEW.suspension_reason IS DISTINCT FROM OLD.suspension_reason
     OR NEW.mobile_verified IS DISTINCT FROM OLD.mobile_verified THEN
    RAISE EXCEPTION 'Forbidden: Account status and verification flags can only be updated server-side.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_customer_flags ON public.customers;
CREATE TRIGGER trg_protect_customer_flags
  BEFORE UPDATE ON public.customers
  FOR EACH ROW EXECUTE FUNCTION public.protect_customer_account_flags();

-- 7. Backfill existing records cleanly into public.user_roles (idempotent)
INSERT INTO public.user_roles (user_id, mobile_number, role, status, notes)
SELECT
  c.id,
  CASE WHEN c.mobile_number LIKE 'pending-%' THEN NULL ELSE c.mobile_number END,
  'customer',
  CASE WHEN c.is_active = true AND c.is_deleted = false THEN 'active' ELSE 'suspended' END,
  'Backfilled customer role'
FROM public.customers c
ON CONFLICT (user_id, role) DO NOTHING;

INSERT INTO public.user_roles (user_id, mobile_number, role, status, notes)
SELECT
  rp.customer_id,
  c.mobile_number,
  'retailer_partner',
  CASE
    WHEN rp.is_active = false THEN 'suspended'
    WHEN rp.kyc_status = 'approved' THEN 'active'
    WHEN rp.kyc_status = 'rejected' THEN 'rejected'
    ELSE 'pending'
  END,
  'Backfilled retailer_partner role'
FROM public.retailer_profiles rp
LEFT JOIN public.customers c ON c.id = rp.customer_id
ON CONFLICT (user_id, role) DO UPDATE
  SET status = EXCLUDED.status;

INSERT INTO public.user_roles (user_id, mobile_number, role, status, notes)
SELECT
  sp.customer_id,
  c.mobile_number,
  'service_provider',
  CASE
    WHEN sp.is_active = false OR sp.approval_status = 'suspended' THEN 'suspended'
    WHEN sp.approval_status = 'active' THEN 'active'
    ELSE 'pending'
  END,
  'Backfilled service_provider role'
FROM public.service_provider_profiles sp
LEFT JOIN public.customers c ON c.id = sp.customer_id
ON CONFLICT (user_id, role) DO UPDATE
  SET status = EXCLUDED.status;

INSERT INTO public.user_roles (user_id, role, status, notes)
SELECT
  au.user_id,
  COALESCE(au.role_key, 'admin'),
  CASE WHEN au.is_active = true THEN 'active' ELSE 'suspended' END,
  'Backfilled admin role'
FROM public.admin_users au
ON CONFLICT (user_id, role) DO UPDATE
  SET status = EXCLUDED.status;

-- 8. Tightened Row-Level Security (RLS) Audit Fixes
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own roles" ON public.user_roles;
CREATE POLICY "Users read own roles"
  ON public.user_roles FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id OR public.is_active_admin());

DROP POLICY IF EXISTS "Users can apply for pending merchant role" ON public.user_roles;
CREATE POLICY "Users can apply for pending merchant role"
  ON public.user_roles FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND role IN ('customer', 'retailer_partner', 'service_provider')
    AND status IN ('pending', 'active')
  );

DROP POLICY IF EXISTS "Super admins manage all roles" ON public.user_roles;
CREATE POLICY "Super admins manage all roles"
  ON public.user_roles FOR ALL TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- Fix overly broad customer read policy flagged in security audit
DROP POLICY IF EXISTS "Authenticated users can read basic active customer profiles." ON public.customers;
CREATE POLICY "Admins and self can read customer profiles."
  ON public.customers FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = id OR public.is_active_admin());

-- Harden user_mfa_credentials so users cannot tamper with MFA state directly
ALTER TABLE public.user_mfa_credentials ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage own MFA credentials" ON public.user_mfa_credentials;
DROP POLICY IF EXISTS "Users can view own MFA status" ON public.user_mfa_credentials;
CREATE POLICY "Users can view own MFA status"
  ON public.user_mfa_credentials FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id OR public.is_super_admin());
CREATE POLICY "Admins only audit MFA credentials"
  ON public.user_mfa_credentials FOR UPDATE TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- Harden admin_users RLS so non-admins cannot enumerate corporate admin emails
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins view admin_users" ON public.admin_users;
CREATE POLICY "Admins view admin_users"
  ON public.admin_users FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id OR public.is_active_admin());
DROP POLICY IF EXISTS "Super admins manage admin_users" ON public.admin_users;
CREATE POLICY "Super admins manage admin_users"
  ON public.admin_users FOR ALL TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());
