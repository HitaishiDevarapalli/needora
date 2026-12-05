-- ============================================================================
-- NEEDORA RAZORPAY PAYMENTS, SUBSCRIPTIONS & WEBHOOKS MIGRATION (009)
-- Safe non-destructive extension of existing orders, payments, subscription_plans,
-- subscriptions, and payment_webhook_events tables.
-- ============================================================================

-- 1. Extend public.payments with Razorpay Order/Payment IDs, Customer ID, Currency & RLS
ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS customer_id uuid NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS razorpay_order_id varchar(120) NULL UNIQUE,
  ADD COLUMN IF NOT EXISTS razorpay_payment_id varchar(120) NULL UNIQUE,
  ADD COLUMN IF NOT EXISTS razorpay_signature text NULL,
  ADD COLUMN IF NOT EXISTS currency varchar(10) NOT NULL DEFAULT 'INR',
  ADD COLUMN IF NOT EXISTS payment_method varchar(40) NULL,
  ADD COLUMN IF NOT EXISTS failure_reason text NULL,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.payments DROP CONSTRAINT IF EXISTS payments_status_check;
ALTER TABLE public.payments
  ADD CONSTRAINT payments_status_check
  CHECK (status IN ('created', 'authorized', 'captured', 'paid', 'pending', 'failed', 'refunded'));

DROP TRIGGER IF EXISTS trg_set_updated_at ON public.payments;
CREATE TRIGGER trg_set_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_payments_customer ON public.payments (customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payments_order ON public.payments (order_id);
CREATE INDEX IF NOT EXISTS idx_payments_rzp_order ON public.payments (razorpay_order_id);

DROP POLICY IF EXISTS "Order owner and admin read payments" ON public.payments;
DROP POLICY IF EXISTS "Customers read own payments" ON public.payments;
CREATE POLICY "Customers read own payments"
  ON public.payments FOR SELECT TO authenticated
  USING (
    customer_id = (SELECT auth.uid())
    OR order_id IN (SELECT id FROM public.orders WHERE customer_id = (SELECT auth.uid()))
    OR public.is_active_admin()
  );

-- 2. Extend public.subscription_plans with merchant_role & configurable Razorpay Plan ID
ALTER TABLE public.subscription_plans
  ADD COLUMN IF NOT EXISTS merchant_role varchar(30) NOT NULL DEFAULT 'all'
    CHECK (merchant_role IN ('all', 'retailer', 'service_provider')),
  ADD COLUMN IF NOT EXISTS razorpay_plan_id varchar(120) NULL,
  ADD COLUMN IF NOT EXISTS currency varchar(10) NOT NULL DEFAULT 'INR';

INSERT INTO public.subscription_plans (
  plan_code, name, description, price_inr, billing_interval, max_products, max_reels, has_pos_ingestion, has_priority_listing, has_multi_branch, merchant_role
) VALUES
  ('sp_starter', 'Service Partner Free', 'Standard service listing & direct customer booking queue.', 0, 'monthly', 10, 1, false, false, false, 'service_provider'),
  ('sp_pro', 'Service Partner Pro', 'Priority dispatch radius boost, verified badge & unlimited rate card items.', 999, 'monthly', 50, 5, false, true, false, 'service_provider'),
  ('sp_featured', 'Service Partner Featured Hub', 'Top neighborhood placement, POS installer referrals & priority leads.', 2499, 'monthly', 250, 20, true, true, true, 'service_provider')
ON CONFLICT (plan_code) DO UPDATE SET
  name = EXCLUDED.name,
  price_inr = EXCLUDED.price_inr,
  merchant_role = EXCLUDED.merchant_role;

-- 3. Extend public.subscriptions for BOTH Retailers and Service Providers + Full Razorpay Lifecycle
ALTER TABLE public.subscriptions
  ALTER COLUMN retailer_id DROP NOT NULL;

ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS provider_id uuid NULL REFERENCES public.service_provider_profiles(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS customer_id uuid NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS merchant_id uuid NULL,
  ADD COLUMN IF NOT EXISTS merchant_role varchar(30) NOT NULL DEFAULT 'retailer'
    CHECK (merchant_role IN ('retailer', 'service_provider')),
  ADD COLUMN IF NOT EXISTS razorpay_plan_id varchar(120) NULL,
  ADD COLUMN IF NOT EXISTS short_url text NULL,
  ADD COLUMN IF NOT EXISTS next_billing_at timestamptz NULL,
  ADD COLUMN IF NOT EXISTS paused_at timestamptz NULL,
  ADD COLUMN IF NOT EXISTS cancelled_at timestamptz NULL,
  ADD COLUMN IF NOT EXISTS ended_at timestamptz NULL;

ALTER TABLE public.subscriptions DROP CONSTRAINT IF EXISTS subscriptions_status_check;
ALTER TABLE public.subscriptions
  ADD CONSTRAINT subscriptions_status_check
  CHECK (status IN ('created', 'authenticated', 'active', 'pending', 'halted', 'paused', 'cancelled', 'completed', 'expired', 'past_due'));

CREATE INDEX IF NOT EXISTS idx_subscriptions_provider ON public.subscriptions (provider_id, status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_customer ON public.subscriptions (customer_id, merchant_role);
CREATE INDEX IF NOT EXISTS idx_subscriptions_rzp_id ON public.subscriptions (razorpay_subscription_id);

DROP POLICY IF EXISTS "Merchants can view only their own active subscriptions." ON public.subscriptions;
DROP POLICY IF EXISTS "Merchants view own subscriptions" ON public.subscriptions;
CREATE POLICY "Merchants view own subscriptions"
  ON public.subscriptions FOR SELECT TO authenticated
  USING (
    customer_id = (SELECT auth.uid())
    OR retailer_id IN (SELECT id FROM public.retailer_profiles WHERE customer_id = (SELECT auth.uid()))
    OR provider_id IN (SELECT id FROM public.service_provider_profiles WHERE customer_id = (SELECT auth.uid()))
    OR public.is_active_admin()
  );

-- 4. Extend public.payment_webhook_events for Processing Status & Retry-Safe Audit
ALTER TABLE public.payment_webhook_events
  ADD COLUMN IF NOT EXISTS processing_status varchar(30) NOT NULL DEFAULT 'received'
    CHECK (processing_status IN ('received', 'processed', 'duplicate', 'failed')),
  ADD COLUMN IF NOT EXISTS processing_error text NULL,
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_webhook_events_type_status
  ON public.payment_webhook_events (event_type, processing_status, created_at DESC);
