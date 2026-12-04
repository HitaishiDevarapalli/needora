-- ============================================================================
-- NEEDORA DATABASE AUDIT & SECURITY HARDENING MIGRATION (006)
-- Fixes missing TR columns, missing RLS policies on 005 tables,
-- privilege-escalation guards, missing FK/performance indexes,
-- and adds inventory_stock_history + service_matching_agreements.
-- Safe & non-destructive: zero table drops, preserves all existing data.
-- ============================================================================

-- 1. Add Missing Columns Referenced by TR v3.5.0 Code Specs
ALTER TABLE public.service_appointments
  ADD COLUMN IF NOT EXISTS payment_status varchar(30) NOT NULL DEFAULT 'pending_doorstep'
    CHECK (payment_status IN ('pending_doorstep', 'collected_doorstep', 'settled_online')),
  ADD COLUMN IF NOT EXISTS final_amount_inr numeric(12, 2) NULL
    CHECK (final_amount_inr IS NULL OR final_amount_inr >= 0);

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS in_stock boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS is_approved boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS specifications jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS email varchar(255) NULL;

-- 2. Missing Real-Feature Audit Tables (Verified Non-Duplicative)
CREATE TABLE IF NOT EXISTS public.inventory_stock_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  retailer_id uuid NOT NULL REFERENCES public.retailer_profiles(id) ON DELETE CASCADE,
  previous_qty integer NOT NULL DEFAULT 0,
  new_qty integer NOT NULL DEFAULT 0,
  change_reason varchar(120) NOT NULL DEFAULT 'manual_adjustment',
  changed_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.service_matching_agreements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id uuid NOT NULL REFERENCES public.service_appointments(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  provider_id uuid NOT NULL REFERENCES public.service_provider_profiles(id) ON DELETE CASCADE,
  agreed_inspection_fee_inr numeric(10, 2) NOT NULL DEFAULT 0 CHECK (agreed_inspection_fee_inr >= 0),
  estimated_total_inr numeric(12, 2) NULL CHECK (estimated_total_inr IS NULL OR estimated_total_inr >= 0),
  terms_accepted boolean NOT NULL DEFAULT true,
  agreement_status varchar(30) NOT NULL DEFAULT 'proposed'
    CHECK (agreement_status IN ('proposed', 'accepted', 'completed', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Privilege-Escalation Prevention Trigger (Merchants cannot self-approve KYC)
CREATE OR REPLACE FUNCTION public.prevent_merchant_self_approval()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NOT public.is_active_admin() THEN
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

DROP TRIGGER IF EXISTS trg_prevent_retailer_self_approval ON public.retailer_profiles;
CREATE TRIGGER trg_prevent_retailer_self_approval
  BEFORE UPDATE ON public.retailer_profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_merchant_self_approval();

DROP TRIGGER IF EXISTS trg_prevent_provider_self_approval ON public.service_provider_profiles;
CREATE TRIGGER trg_prevent_provider_self_approval
  BEFORE UPDATE ON public.service_provider_profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_merchant_self_approval();

-- 4. Enable & Enforce RLS on ALL Remaining Tables from Migration 005
-- Private auth tables: Enable RLS with zero public/client policies (Service Role access only)
ALTER TABLE public.otp_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.password_resets ENABLE ROW LEVEL SECURITY;

-- Product Variants & Coupons
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public view available product variants" ON public.product_variants;
CREATE POLICY "Public view available product variants"
  ON public.product_variants FOR SELECT TO public
  USING (is_available = true);

DROP POLICY IF EXISTS "Retailers manage own product variants" ON public.product_variants;
CREATE POLICY "Retailers manage own product variants"
  ON public.product_variants FOR ALL TO authenticated
  USING (
    product_id IN (
      SELECT p.id FROM public.products p
      JOIN public.retailer_profiles r ON p.retailer_id = r.id
      WHERE r.customer_id = (SELECT auth.uid())
    )
    OR public.is_active_admin()
  )
  WITH CHECK (
    product_id IN (
      SELECT p.id FROM public.products p
      JOIN public.retailer_profiles r ON p.retailer_id = r.id
      WHERE r.customer_id = (SELECT auth.uid())
    )
    OR public.is_active_admin()
  );

ALTER TABLE public.coupons_offers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public browse active offers" ON public.coupons_offers;
CREATE POLICY "Public browse active offers"
  ON public.coupons_offers FOR SELECT TO public
  USING (is_active = true);

DROP POLICY IF EXISTS "Retailers and admins manage coupons" ON public.coupons_offers;
CREATE POLICY "Retailers and admins manage coupons"
  ON public.coupons_offers FOR ALL TO authenticated
  USING (
    retailer_id IN (SELECT id FROM public.retailer_profiles WHERE customer_id = (SELECT auth.uid()))
    OR public.is_active_admin()
  )
  WITH CHECK (
    retailer_id IN (SELECT id FROM public.retailer_profiles WHERE customer_id = (SELECT auth.uid()))
    OR public.is_active_admin()
  );

-- Order Items & Payments
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Participants read own order items" ON public.order_items;
CREATE POLICY "Participants read own order items"
  ON public.order_items FOR SELECT TO authenticated
  USING (
    order_id IN (
      SELECT id FROM public.orders
      WHERE customer_id = (SELECT auth.uid())
         OR retailer_id IN (SELECT id FROM public.retailer_profiles WHERE customer_id = (SELECT auth.uid()))
    )
    OR public.is_active_admin()
  );

ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Order owner and admin read payments" ON public.payments;
CREATE POLICY "Order owner and admin read payments"
  ON public.payments FOR SELECT TO authenticated
  USING (
    order_id IN (SELECT id FROM public.orders WHERE customer_id = (SELECT auth.uid()))
    OR public.is_active_admin()
  );

-- Social Reels Likes / Comments / Follows / RSVPs
ALTER TABLE public.reel_likes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public view reel likes" ON public.reel_likes;
CREATE POLICY "Public view reel likes" ON public.reel_likes FOR SELECT TO public USING (true);
DROP POLICY IF EXISTS "Users manage own reel likes" ON public.reel_likes;
CREATE POLICY "Users manage own reel likes" ON public.reel_likes FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);

ALTER TABLE public.reel_comments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public view reel comments" ON public.reel_comments;
CREATE POLICY "Public view reel comments" ON public.reel_comments FOR SELECT TO public USING (true);
DROP POLICY IF EXISTS "Users manage own reel comments" ON public.reel_comments;
CREATE POLICY "Users manage own reel comments" ON public.reel_comments FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id OR public.is_active_admin())
  WITH CHECK ((SELECT auth.uid()) = user_id);

ALTER TABLE public.shop_follows ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public read shop follower counts" ON public.shop_follows;
CREATE POLICY "Public read shop follower counts" ON public.shop_follows FOR SELECT TO public USING (true);
DROP POLICY IF EXISTS "Users manage own shop follows" ON public.shop_follows;
CREATE POLICY "Users manage own shop follows" ON public.shop_follows FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = customer_id) WITH CHECK ((SELECT auth.uid()) = customer_id);

ALTER TABLE public.event_rsvps ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage own event rsvps" ON public.event_rsvps;
CREATE POLICY "Users manage own event rsvps" ON public.event_rsvps FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id OR public.is_active_admin())
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- CMS & SEO & Admin Roles
ALTER TABLE public.cms_banners ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public view active cms banners" ON public.cms_banners;
CREATE POLICY "Public view active cms banners" ON public.cms_banners FOR SELECT TO public USING (is_active = true);
DROP POLICY IF EXISTS "Admins manage cms banners" ON public.cms_banners;
CREATE POLICY "Admins manage cms banners" ON public.cms_banners FOR ALL TO authenticated
  USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());

ALTER TABLE public.seo_metadata ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public view seo metadata" ON public.seo_metadata;
CREATE POLICY "Public view seo metadata" ON public.seo_metadata FOR SELECT TO public USING (true);
DROP POLICY IF EXISTS "Admins manage seo metadata" ON public.seo_metadata;
CREATE POLICY "Admins manage seo metadata" ON public.seo_metadata FOR ALL TO authenticated
  USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());

ALTER TABLE public.admin_roles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins manage admin roles" ON public.admin_roles;
CREATE POLICY "Admins manage admin roles" ON public.admin_roles FOR ALL TO authenticated
  USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());

-- Audit Tables RLS
ALTER TABLE public.inventory_stock_history ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Retailers view own stock history" ON public.inventory_stock_history;
CREATE POLICY "Retailers view own stock history" ON public.inventory_stock_history FOR ALL TO authenticated
  USING (
    retailer_id IN (SELECT id FROM public.retailer_profiles WHERE customer_id = (SELECT auth.uid()))
    OR public.is_active_admin()
  )
  WITH CHECK (
    retailer_id IN (SELECT id FROM public.retailer_profiles WHERE customer_id = (SELECT auth.uid()))
    OR public.is_active_admin()
  );

ALTER TABLE public.service_matching_agreements ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Booking participants manage matching agreements" ON public.service_matching_agreements;
CREATE POLICY "Booking participants manage matching agreements" ON public.service_matching_agreements FOR ALL TO authenticated
  USING (
    customer_id = (SELECT auth.uid())
    OR provider_id IN (SELECT id FROM public.service_provider_profiles WHERE customer_id = (SELECT auth.uid()))
    OR public.is_active_admin()
  )
  WITH CHECK (
    customer_id = (SELECT auth.uid())
    OR provider_id IN (SELECT id FROM public.service_provider_profiles WHERE customer_id = (SELECT auth.uid()))
    OR public.is_active_admin()
  );

-- 5. Performance & Foreign-Key Indexes
CREATE INDEX IF NOT EXISTS idx_orders_customer ON public.orders (customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items (order_id);
CREATE INDEX IF NOT EXISTS idx_reel_comments_reel ON public.reel_comments (reel_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reel_likes_reel ON public.reel_likes (reel_id);
CREATE INDEX IF NOT EXISTS idx_support_tickets_customer ON public.support_tickets (customer_id, status);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON public.notifications (user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_flagged_content_action ON public.flagged_content (admin_action, item_type);
CREATE INDEX IF NOT EXISTS idx_complaints_status ON public.platform_reports_complaints (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_customer_consents_status ON public.customer_consents (status);
CREATE INDEX IF NOT EXISTS idx_service_referrals_provider ON public.service_referrals (target_provider_id, referral_status);
CREATE INDEX IF NOT EXISTS idx_products_category_active ON public.products (category, is_active, is_available);
CREATE INDEX IF NOT EXISTS idx_services_category_active ON public.services (category, is_active);
CREATE INDEX IF NOT EXISTS idx_customer_enquiries_customer ON public.customer_enquiries (customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_customer_enquiries_merchant ON public.customer_enquiries (target_merchant_id, status);
