-- ============================================================================
-- NEEDORA WEBSITE PLATFORM — Technical Requirements Specification (TR) v3.5.0
-- Exact PostgreSQL + PostGIS Schema, Constraints, Functions, RLS Policies & Storage
-- Region Enforcement: Telangana & Andhra Pradesh ONLY
-- Revenue & Settlement Boundary: Zero Consumer Commission / Zero Payment Gateway
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS postgis;

-- Utility: Auto-update updated_at column in UTC
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- Helper: Strict Telangana & Andhra Pradesh geographic bounding box check
CREATE OR REPLACE FUNCTION public.is_within_ts_ap_bounds(lat double precision, lng double precision)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT lat BETWEEN 12.6 AND 19.95
     AND lng BETWEEN 76.7 AND 84.85;
$$;

-- ============================================================================
-- 1. AUTHENTICATION, IDENTITY & ROLE PROFILES
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.customers (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  mobile_number varchar(30) NOT NULL UNIQUE,
  full_name varchar(100) NOT NULL,
  avatar_url text NULL,
  state varchar(50) NOT NULL DEFAULT 'Andhra Pradesh'
    CHECK (state IN ('Telangana', 'Andhra Pradesh')),
  preferred_language varchar(10) NOT NULL DEFAULT 'en'
    CHECK (preferred_language IN ('en', 'te', 'hi')),
  is_profile_completed boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  is_deleted boolean NOT NULL DEFAULT false,
  deleted_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  corporate_email varchar(255) NOT NULL UNIQUE,
  full_name varchar(100) NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.retailer_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL UNIQUE REFERENCES public.customers(id) ON DELETE CASCADE,
  business_name varchar(150) NOT NULL,
  legal_name varchar(150) NULL,
  contact_email varchar(255) NOT NULL UNIQUE,
  primary_category varchar(100) NOT NULL,
  address_line text NOT NULL,
  city varchar(100) NOT NULL,
  state varchar(50) NOT NULL DEFAULT 'Andhra Pradesh'
    CHECK (state IN ('Telangana', 'Andhra Pradesh')),
  pincode varchar(10) NOT NULL CHECK (pincode ~ '^[1-9][0-9]{5}$'),
  latitude double precision NOT NULL CHECK (latitude BETWEEN 12.6 AND 19.95),
  longitude double precision NOT NULL CHECK (longitude BETWEEN 76.7 AND 84.85),
  location geography(Point, 4326) NOT NULL,
  gstin varchar(20) NULL CHECK (gstin IS NULL OR gstin = '' OR gstin ~ '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$'),
  trade_license_number varchar(100) NOT NULL,
  kyc_document_path text NULL,
  kyc_status varchar(20) NOT NULL DEFAULT 'pending'
    CHECK (kyc_status IN ('pending', 'approved', 'rejected', 'requires_reupload')),
  kyc_rejection_reason text NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.service_provider_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL UNIQUE REFERENCES public.customers(id) ON DELETE CASCADE,
  provider_name varchar(150) NOT NULL,
  contact_email varchar(255) NOT NULL UNIQUE,
  primary_category varchar(100) NOT NULL,
  skills text[] NOT NULL DEFAULT '{}',
  workshop_address text NOT NULL,
  city varchar(100) NOT NULL,
  state varchar(50) NOT NULL DEFAULT 'Telangana'
    CHECK (state IN ('Telangana', 'Andhra Pradesh')),
  pincode varchar(10) NOT NULL CHECK (pincode ~ '^[1-9][0-9]{5}$'),
  latitude double precision NOT NULL CHECK (latitude BETWEEN 12.6 AND 19.95),
  longitude double precision NOT NULL CHECK (longitude BETWEEN 76.7 AND 84.85),
  workshop_location geography(Point, 4326) NOT NULL,
  operating_radius_km integer NOT NULL DEFAULT 10 CHECK (operating_radius_km BETWEEN 1 AND 50),
  is_online boolean NOT NULL DEFAULT false,
  approval_status varchar(20) NOT NULL DEFAULT 'pending'
    CHECK (approval_status IN ('pending', 'active', 'suspended', 'under_review')),
  duplicate_suspect boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.user_mfa_credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  totp_secret_encrypted text NOT NULL,
  is_mfa_enabled boolean NOT NULL DEFAULT false,
  backup_codes_hash text[] NOT NULL DEFAULT '{}',
  last_verified_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- 2. CATEGORIES & CUSTOMER PROFILE MODULE
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug varchar(100) NOT NULL UNIQUE,
  name varchar(120) NOT NULL,
  category_type varchar(30) NOT NULL DEFAULT 'shop'
    CHECK (category_type IN ('shop', 'product', 'service')),
  icon_name varchar(80) NOT NULL DEFAULT 'Store',
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.saved_list (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  entity_type varchar(30) NOT NULL
    CHECK (entity_type IN ('product', 'service', 'retailer', 'provider', 'reel')),
  entity_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (customer_id, entity_type, entity_id)
);

CREATE TABLE IF NOT EXISTS public.customer_favourites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  merchant_type varchar(30) NOT NULL
    CHECK (merchant_type IN ('retailer', 'service_provider')),
  merchant_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (customer_id, merchant_type, merchant_id)
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title varchar(150) NOT NULL,
  message text NOT NULL,
  action_url text NULL,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  feedback_type varchar(30) NOT NULL
    CHECK (feedback_type IN ('general', 'bug_report', 'merchant_review', 'feature_request')),
  feedback_text text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  subject varchar(200) NOT NULL,
  description text NOT NULL,
  status varchar(20) NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'in_review', 'resolved', 'closed')),
  admin_resolution_notes text NULL,
  resolved_by_admin_id uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  resolved_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.customer_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  transaction_type varchar(40) NOT NULL
    CHECK (transaction_type IN ('product_enquiry', 'service_booking', 'offline_pos_receipt')),
  reference_id uuid NULL,
  merchant_name varchar(150) NOT NULL,
  summary_title varchar(200) NOT NULL,
  amount_inr numeric(12, 2) NOT NULL DEFAULT 0 CHECK (amount_inr >= 0),
  settlement_mode varchar(50) NOT NULL DEFAULT 'Direct at Store / Doorstep (₹0 Platform Fee)',
  status varchar(30) NOT NULL DEFAULT 'recorded',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- 3. CUSTOMER DISCOVERY & ADDRESSES
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.customer_addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  label varchar(50) NOT NULL DEFAULT 'Home' CHECK (label IN ('Home', 'Work', 'Other')),
  address_line text NOT NULL,
  locality varchar(100) NOT NULL,
  city varchar(100) NOT NULL,
  state varchar(50) NOT NULL DEFAULT 'Telangana'
    CHECK (state IN ('Telangana', 'Andhra Pradesh')),
  pincode varchar(10) NOT NULL CHECK (pincode ~ '^[1-9][0-9]{5}$'),
  latitude double precision NOT NULL CHECK (latitude BETWEEN 12.6 AND 19.95),
  longitude double precision NOT NULL CHECK (longitude BETWEEN 76.7 AND 84.85),
  coordinates geography(Point, 4326) NOT NULL,
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.customer_searches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NULL REFERENCES public.customers(id) ON DELETE SET NULL,
  search_query text NOT NULL,
  search_mode varchar(20) NOT NULL CHECK (search_mode IN ('products', 'services')),
  search_location geography(Point, 4326) NOT NULL,
  result_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.customer_enquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  target_merchant_id uuid NOT NULL,
  enquiry_type varchar(30) NOT NULL
    CHECK (enquiry_type IN ('product_quote', 'service_request', 'general_info')),
  enquiry_message text NOT NULL,
  audio_attachment_path text NULL,
  status varchar(20) NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'quoted', 'accepted', 'declined', 'closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- 4. DORA AI ASSISTANT
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  title varchar(150) NOT NULL DEFAULT 'New Conversation',
  is_deleted boolean NOT NULL DEFAULT false,
  deleted_at timestamptz NULL DEFAULT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_type varchar(20) NOT NULL CHECK (sender_type IN ('customer', 'dora_ai')),
  reply_to_id uuid NULL REFERENCES public.messages(id) ON DELETE SET NULL,
  message_text text NOT NULL,
  media_storage_path text NULL,
  detected_language varchar(10) NOT NULL DEFAULT 'en'
    CHECK (detected_language IN ('en', 'te', 'hi')),
  intent_payload jsonb NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.dora_ai_wrapper_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NULL REFERENCES public.customers(id) ON DELETE SET NULL,
  query_type varchar(20) NOT NULL CHECK (query_type IN ('text', 'voice')),
  whisper_latency_ms integer NULL,
  groq_latency_ms integer NULL,
  wrapper_status varchar(20) NOT NULL CHECK (wrapper_status IN ('success', 'fallback', 'failed')),
  error_message text NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- 5. PRODUCTS, 9:16 REELS & ZERO-COMMISSION ENQUIRY CART
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  retailer_id uuid NOT NULL REFERENCES public.retailer_profiles(id) ON DELETE CASCADE,
  product_name varchar(200) NOT NULL,
  brand varchar(100) NOT NULL,
  category varchar(100) NOT NULL,
  sub_category varchar(100) NULL,
  description text NOT NULL,
  base_price numeric(12, 2) NOT NULL CHECK (base_price >= 0),
  mrp numeric(12, 2) NULL CHECK (mrp IS NULL OR mrp >= base_price),
  image_paths text[] NOT NULL DEFAULT '{}',
  is_available boolean NOT NULL DEFAULT true,
  is_active boolean NOT NULL DEFAULT true,
  moderation_status varchar(20) NOT NULL DEFAULT 'approved'
    CHECK (moderation_status IN ('approved', 'flagged', 'hidden')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.product_reels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  retailer_id uuid NOT NULL REFERENCES public.retailer_profiles(id) ON DELETE CASCADE,
  product_id uuid NULL REFERENCES public.products(id) ON DELETE SET NULL,
  caption varchar(300) NOT NULL,
  video_storage_path text NOT NULL,
  thumbnail_storage_path text NOT NULL,
  video_duration_seconds integer NOT NULL DEFAULT 10
    CHECK (video_duration_seconds BETWEEN 3 AND 30),
  likes_count integer NOT NULL DEFAULT 0,
  shares_count integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  moderation_status varchar(20) NOT NULL DEFAULT 'approved'
    CHECK (moderation_status IN ('approved', 'flagged', 'hidden')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.product_cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity BETWEEN 1 AND 10),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (customer_id, product_id)
);

CREATE TABLE IF NOT EXISTS public.product_enquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  retailer_id uuid NOT NULL REFERENCES public.retailer_profiles(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  enquiry_notes text NULL,
  status varchar(20) NOT NULL DEFAULT 'submitted'
    CHECK (status IN ('submitted', 'contacted', 'fulfilled', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- 6. SERVICES, APPOINTMENTS & REVIEWS (₹0 BOOKING FEE)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL REFERENCES public.service_provider_profiles(id) ON DELETE CASCADE,
  service_name varchar(150) NOT NULL,
  category varchar(100) NOT NULL,
  price_inr numeric(10, 2) NOT NULL DEFAULT 0 CHECK (price_inr >= 0),
  additional_charges_note text NOT NULL DEFAULT 'Additional service charges will include parts, consumables, and extra labour determined post-inspection at doorstep.',
  is_active boolean NOT NULL DEFAULT true,
  moderation_status varchar(20) NOT NULL DEFAULT 'approved'
    CHECK (moderation_status IN ('approved', 'flagged', 'hidden')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.service_appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  provider_id uuid NOT NULL REFERENCES public.service_provider_profiles(id) ON DELETE CASCADE,
  service_id uuid NOT NULL REFERENCES public.services(id) ON DELETE CASCADE,
  booking_for varchar(20) NOT NULL DEFAULT 'myself' CHECK (booking_for IN ('myself', 'someone_else')),
  appointment_date date NOT NULL,
  time_slot varchar(50) NOT NULL,
  customer_name varchar(100) NOT NULL,
  customer_phone varchar(15) NOT NULL,
  service_address text NOT NULL,
  service_latitude double precision NOT NULL CHECK (service_latitude BETWEEN 12.6 AND 19.95),
  service_longitude double precision NOT NULL CHECK (service_longitude BETWEEN 76.7 AND 84.85),
  service_location geography(Point, 4326) NOT NULL,
  customer_notes text NULL,
  status varchar(20) NOT NULL DEFAULT 'requested'
    CHECK (status IN ('requested', 'confirmed', 'en_route', 'in_progress', 'completed', 'cancelled')),
  cancellation_reason text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.appointment_status_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id uuid NOT NULL REFERENCES public.service_appointments(id) ON DELETE CASCADE,
  previous_status varchar(20) NOT NULL,
  new_status varchar(20) NOT NULL,
  change_reason text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.service_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id uuid NOT NULL UNIQUE REFERENCES public.service_appointments(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  provider_id uuid NOT NULL REFERENCES public.service_provider_profiles(id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review_text text NULL,
  is_approved boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- 7. RETAILER BRANCHES, OFFLINE POS REFERRAL ENGINE & B2B RAZORPAY PLANS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.retailer_branches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  retailer_id uuid NOT NULL REFERENCES public.retailer_profiles(id) ON DELETE CASCADE,
  branch_name varchar(150) NOT NULL,
  address_line text NOT NULL,
  locality varchar(100) NOT NULL,
  city varchar(100) NOT NULL,
  state varchar(50) NOT NULL DEFAULT 'Andhra Pradesh'
    CHECK (state IN ('Telangana', 'Andhra Pradesh')),
  pincode varchar(10) NOT NULL CHECK (pincode ~ '^[1-9][0-9]{5}$'),
  latitude double precision NOT NULL CHECK (latitude BETWEEN 12.6 AND 19.95),
  longitude double precision NOT NULL CHECK (longitude BETWEEN 76.7 AND 84.85),
  location geography(Point, 4326) NOT NULL,
  contact_phone varchar(15) NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pos_sales_imports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  retailer_id uuid NOT NULL REFERENCES public.retailer_profiles(id) ON DELETE CASCADE,
  customer_mobile_hash text NOT NULL,
  customer_name varchar(100) NOT NULL,
  product_category varchar(100) NOT NULL,
  brand_model varchar(150) NOT NULL,
  invoice_number varchar(100) NOT NULL,
  purchase_date date NOT NULL,
  warranty_months integer NOT NULL DEFAULT 12 CHECK (warranty_months >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (retailer_id, invoice_number)
);

CREATE TABLE IF NOT EXISTS public.customer_consents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pos_sale_id uuid NOT NULL UNIQUE REFERENCES public.pos_sales_imports(id) ON DELETE CASCADE,
  customer_mobile varchar(15) NOT NULL,
  status varchar(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'granted', 'rejected', 'expired')),
  consent_source varchar(50) NOT NULL DEFAULT 'whatsapp_interactive_button',
  decided_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.service_referrals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  retailer_id uuid NOT NULL REFERENCES public.retailer_profiles(id) ON DELETE CASCADE,
  consent_id uuid NOT NULL REFERENCES public.customer_consents(id) ON DELETE CASCADE,
  product_name varchar(255) NOT NULL,
  target_provider_id uuid NOT NULL REFERENCES public.service_provider_profiles(id) ON DELETE CASCADE,
  referral_status varchar(20) NOT NULL DEFAULT 'dispatched'
    CHECK (referral_status IN ('dispatched', 'accepted', 'declined', 'completed')),
  referral_notes text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.subscription_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_code varchar(50) NOT NULL UNIQUE,
  name varchar(100) NOT NULL,
  description text NULL,
  price_inr numeric(10, 2) NOT NULL CHECK (price_inr >= 0),
  billing_interval varchar(20) NOT NULL DEFAULT 'monthly'
    CHECK (billing_interval IN ('monthly', 'quarterly', 'annual')),
  max_products integer NOT NULL DEFAULT 50,
  max_reels integer NOT NULL DEFAULT 5,
  has_pos_ingestion boolean NOT NULL DEFAULT false,
  has_priority_listing boolean NOT NULL DEFAULT false,
  has_multi_branch boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  retailer_id uuid NOT NULL REFERENCES public.retailer_profiles(id) ON DELETE CASCADE,
  plan_id uuid NOT NULL REFERENCES public.subscription_plans(id) ON DELETE RESTRICT,
  razorpay_subscription_id varchar(100) NULL UNIQUE,
  status varchar(20) NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'past_due', 'cancelled', 'expired')),
  current_period_start timestamptz NOT NULL,
  current_period_end timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.payment_webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  razorpay_event_id varchar(120) NOT NULL UNIQUE,
  event_type varchar(80) NOT NULL,
  payload jsonb NOT NULL,
  signature_verified boolean NOT NULL DEFAULT true,
  processed_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- 8. SERVICE PROVIDER LEADS (180s COUNTDOWN) & REVIEWS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.provider_leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL REFERENCES public.service_provider_profiles(id) ON DELETE CASCADE,
  appointment_id uuid NOT NULL REFERENCES public.service_appointments(id) ON DELETE CASCADE,
  status varchar(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'declined', 'expired')),
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.provider_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL REFERENCES public.service_provider_profiles(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review_text text NULL,
  is_approved boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- 9. SINGLE-TIER ADMIN CONSOLE TABLES
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.platform_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_name varchar(100) NOT NULL UNIQUE,
  setting_value jsonb NOT NULL,
  section_name varchar(50) NOT NULL DEFAULT 'all'
    CHECK (section_name IN ('all', 'search', 'videos', 'shop_rules', 'safety')),
  change_reason text NULL,
  status varchar(20) NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'pending', 'completed', 'old')),
  updated_by uuid NULL REFERENCES public.admin_users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_kyc_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  retailer_id uuid NOT NULL REFERENCES public.retailer_profiles(id) ON DELETE CASCADE,
  admin_id uuid NOT NULL REFERENCES public.admin_users(id) ON DELETE RESTRICT,
  decision varchar(20) NOT NULL
    CHECK (decision IN ('approved', 'rejected', 'reupload_needed')),
  rejection_note text NULL,
  checked_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.flagged_content (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_type varchar(40) NOT NULL
    CHECK (item_type IN ('product', 'service', 'video_reel', 'review', 'shop', 'technician')),
  item_id uuid NOT NULL,
  item_name varchar(255) NOT NULL,
  reported_by uuid NULL REFERENCES public.customers(id) ON DELETE SET NULL,
  report_reason text NOT NULL,
  admin_id uuid NULL REFERENCES public.admin_users(id) ON DELETE SET NULL,
  admin_action varchar(30) NOT NULL DEFAULT 'pending'
    CHECK (admin_action IN ('pending', 'approved_keep', 'hidden', 'deleted')),
  admin_note text NULL,
  checked_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.platform_reports_complaints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  complained_by uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  item_type varchar(40) NOT NULL
    CHECK (item_type IN ('shop', 'technician', 'customer', 'product', 'service')),
  item_id uuid NOT NULL,
  item_name varchar(255) NOT NULL,
  issue_type varchar(50) NOT NULL
    CHECK (issue_type IN ('fraud', 'poor_service', 'fake_listing', 'extra_charge', 'bad_behavior')),
  complaint_details text NOT NULL,
  status varchar(20) NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'checking', 'solved', 'closed')),
  admin_id uuid NULL REFERENCES public.admin_users(id) ON DELETE SET NULL,
  solution_note text NULL,
  solved_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL REFERENCES public.admin_users(id) ON DELETE RESTRICT,
  action_done varchar(100) NOT NULL,
  item_type varchar(50) NOT NULL
    CHECK (item_type IN ('customer', 'shop', 'technician', 'product', 'service', 'video_reel', 'review', 'setting', 'banner', 'complaint', 'report', 'admin')),
  item_id uuid NULL,
  item_name varchar(255) NULL,
  change_details jsonb NULL DEFAULT '{}'::jsonb,
  ip_address inet NULL,
  user_agent text NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cms_content_blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  block_name varchar(100) NOT NULL UNIQUE,
  title varchar(255) NOT NULL,
  content_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_live boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- 10. IMMUTABILITY & UPDATED_AT TRIGGERS
-- ============================================================================

CREATE OR REPLACE FUNCTION public.protect_admin_audit_logs()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'admin_audit_logs is append-only and immutable (updates and deletes are prohibited)';
END;
$$;

DROP TRIGGER IF EXISTS trg_immutable_admin_audit_logs ON public.admin_audit_logs;
CREATE TRIGGER trg_immutable_admin_audit_logs
  BEFORE UPDATE OR DELETE ON public.admin_audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.protect_admin_audit_logs();

REVOKE UPDATE, DELETE ON public.admin_audit_logs FROM anon, authenticated;

DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'customers', 'admin_users', 'retailer_profiles', 'service_provider_profiles',
    'user_mfa_credentials', 'categories', 'saved_list', 'customer_favourites',
    'notifications', 'feedback', 'support_tickets', 'customer_transactions',
    'customer_addresses', 'customer_searches', 'customer_enquiries',
    'conversations', 'messages', 'products', 'product_reels',
    'product_cart_items', 'product_enquiries', 'services',
    'service_appointments', 'appointment_status_logs', 'service_reviews',
    'retailer_branches', 'pos_sales_imports', 'customer_consents',
    'service_referrals', 'subscription_plans', 'subscriptions',
    'provider_leads', 'provider_reviews', 'platform_settings',
    'admin_kyc_reviews', 'flagged_content', 'platform_reports_complaints',
    'cms_content_blocks'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_set_updated_at ON public.%I;', tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_set_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      tbl
    );
  END LOOP;
END;
$$;

-- ============================================================================
-- 11. SPATIAL GIST & PERFORMANCE INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_retailer_profiles_location ON public.retailer_profiles USING GIST (location);
CREATE INDEX IF NOT EXISTS idx_service_provider_workshop_location ON public.service_provider_profiles USING GIST (workshop_location);
CREATE INDEX IF NOT EXISTS idx_customer_addresses_coordinates ON public.customer_addresses USING GIST (coordinates);
CREATE INDEX IF NOT EXISTS idx_customer_searches_location ON public.customer_searches USING GIST (search_location);
CREATE INDEX IF NOT EXISTS idx_service_appointments_location ON public.service_appointments USING GIST (service_location);
CREATE INDEX IF NOT EXISTS idx_retailer_branches_location ON public.retailer_branches USING GIST (location);

CREATE INDEX IF NOT EXISTS idx_products_retailer_active ON public.products (retailer_id, is_active, is_available);
CREATE INDEX IF NOT EXISTS idx_reels_retailer_active ON public.product_reels (retailer_id, is_active);
CREATE INDEX IF NOT EXISTS idx_appointments_customer ON public.service_appointments (customer_id, appointment_date);
CREATE INDEX IF NOT EXISTS idx_appointments_provider ON public.service_appointments (provider_id, status);
CREATE INDEX IF NOT EXISTS idx_provider_leads_expires ON public.provider_leads (provider_id, status, expires_at);

-- ============================================================================
-- 12. POSTGIS SPATIAL RPCs & ACCOUNT LIFECYCLE FUNCTIONS
-- ============================================================================

-- PostGIS 30-meter duplicate workshop detection (TR-08 / Admin Verification)
CREATE OR REPLACE FUNCTION public.check_nearby_service_provider_duplicate(
  p_lat double precision,
  p_lng double precision,
  p_exclude_id uuid DEFAULT NULL
)
RETURNS TABLE (
  nearby_provider_id uuid,
  provider_name varchar,
  distance_meters double precision
)
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT
    sp.id AS nearby_provider_id,
    sp.provider_name,
    ST_Distance(
      sp.workshop_location,
      ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography
    ) AS distance_meters
  FROM public.service_provider_profiles sp
  WHERE sp.is_active = true
    AND (p_exclude_id IS NULL OR sp.id <> p_exclude_id)
    AND ST_DWithin(
      sp.workshop_location,
      ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography,
      30
    )
  ORDER BY distance_meters ASC;
$$;

-- Nearby retailers within X km sorted by PostGIS ST_Distance
CREATE OR REPLACE FUNCTION public.search_nearby_retailers(
  p_lat double precision,
  p_lng double precision,
  p_radius_km integer DEFAULT 20,
  p_category text DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  business_name varchar,
  primary_category varchar,
  city varchar,
  state varchar,
  address_line text,
  latitude double precision,
  longitude double precision,
  distance_km double precision
)
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT
    r.id,
    r.business_name,
    r.primary_category,
    r.city,
    r.state,
    r.address_line,
    r.latitude,
    r.longitude,
    ROUND((ST_Distance(r.location, ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography) / 1000.0)::numeric, 2)::double precision AS distance_km
  FROM public.retailer_profiles r
  WHERE r.is_active = true
    AND r.kyc_status = 'approved'
    AND (p_category IS NULL OR LOWER(r.primary_category) = LOWER(p_category))
    AND ST_DWithin(
      r.location,
      ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography,
      GREATEST(1, LEAST(p_radius_km, 100)) * 1000
    )
  ORDER BY distance_km ASC;
$$;

-- Nearby online/active service providers within X km
CREATE OR REPLACE FUNCTION public.search_nearby_service_providers(
  p_lat double precision,
  p_lng double precision,
  p_radius_km integer DEFAULT 20,
  p_category text DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  provider_name varchar,
  primary_category varchar,
  city varchar,
  state varchar,
  skills text[],
  is_online boolean,
  operating_radius_km integer,
  distance_km double precision
)
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT
    sp.id,
    sp.provider_name,
    sp.primary_category,
    sp.city,
    sp.state,
    sp.skills,
    sp.is_online,
    sp.operating_radius_km,
    ROUND((ST_Distance(sp.workshop_location, ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography) / 1000.0)::numeric, 2)::double precision AS distance_km
  FROM public.service_provider_profiles sp
  WHERE sp.is_active = true
    AND sp.approval_status = 'active'
    AND (p_category IS NULL OR LOWER(sp.primary_category) = LOWER(p_category))
    AND ST_DWithin(
      sp.workshop_location,
      ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography,
      GREATEST(1, LEAST(p_radius_km, 50)) * 1000
    )
  ORDER BY sp.is_online DESC, distance_km ASC;
$$;

-- Delete user account (TR-10: 30-day soft delete + active appointment guard + mobile anonymization)
CREATE OR REPLACE FUNCTION public.delete_user_account(user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_active_appointments integer;
BEGIN
  IF (SELECT auth.uid()) IS NULL OR (SELECT auth.uid()) <> user_id THEN
    RAISE EXCEPTION 'Unauthorized account deletion request' USING ERRCODE = '42501';
  END IF;

  SELECT COUNT(*) INTO v_active_appointments
  FROM public.service_appointments
  WHERE customer_id = user_id
    AND status IN ('requested', 'confirmed', 'en_route', 'in_progress');

  IF v_active_appointments > 0 THEN
    RAISE EXCEPTION 'Cannot delete account while active service appointments are pending' USING ERRCODE = '23514';
  END IF;

  UPDATE public.retailer_profiles SET is_active = false WHERE customer_id = user_id;
  UPDATE public.service_provider_profiles SET is_active = false, is_online = false WHERE customer_id = user_id;

  UPDATE public.customers
  SET is_active = false,
      is_deleted = true,
      deleted_at = now(),
      mobile_number = 'DELETED_' || user_id::text,
      full_name = 'Deleted User',
      updated_at = now()
  WHERE id = user_id;

  RETURN jsonb_build_object('deleted', true, 'user_id', user_id, 'grace_period_days', 30);
END;
$$;

-- Admin soft delete user helper (Admin Module 10.3 / 10.4)
CREATE OR REPLACE FUNCTION public.admin_soft_delete_user(p_target_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_admin_id uuid;
BEGIN
  SELECT id INTO v_admin_id
  FROM public.admin_users
  WHERE user_id = (SELECT auth.uid()) AND is_active = true;

  IF v_admin_id IS NULL THEN
    RAISE EXCEPTION 'Access denied: Active Admin required' USING ERRCODE = '42501';
  END IF;

  UPDATE public.retailer_profiles SET is_active = false WHERE customer_id = p_target_user_id;
  UPDATE public.service_provider_profiles SET is_active = false, is_online = false WHERE customer_id = p_target_user_id;

  UPDATE public.customers
  SET is_active = false,
      is_deleted = true,
      deleted_at = now(),
      mobile_number = 'DELETED_' || p_target_user_id::text,
      updated_at = now()
  WHERE id = p_target_user_id;

  INSERT INTO public.admin_audit_logs (admin_id, action_done, item_type, item_id, item_name, change_details)
  VALUES (v_admin_id, 'DELETED_USER_ACCOUNT', 'customer', p_target_user_id, 'Customer Soft Deleted', jsonb_build_object('is_deleted', true));

  RETURN jsonb_build_object('deleted', true, 'target_user_id', p_target_user_id);
END;
$$;

-- ============================================================================
-- 13. ROW-LEVEL SECURITY (RLS) POLICIES (ALL TABLES)
-- ============================================================================

-- Helper function to check active single-tier admin cleanly without policy recursion
CREATE OR REPLACE FUNCTION public.is_active_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users
    WHERE user_id = (SELECT auth.uid()) AND is_active = true
  );
$$;

-- customers
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Customers can view only their own profile details." ON public.customers;
CREATE POLICY "Customers can view only their own profile details."
  ON public.customers FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = id);

DROP POLICY IF EXISTS "Customers can insert their own customer profile." ON public.customers;
CREATE POLICY "Customers can insert their own customer profile."
  ON public.customers FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = id);

DROP POLICY IF EXISTS "Customers can update only their own profile." ON public.customers;
CREATE POLICY "Customers can update only their own profile."
  ON public.customers FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);

DROP POLICY IF EXISTS "Authenticated users can read basic active customer profiles." ON public.customers;
CREATE POLICY "Authenticated users can read basic active customer profiles."
  ON public.customers FOR SELECT TO authenticated
  USING ((is_active = true AND is_deleted = false) OR public.is_active_admin());

-- retailer_profiles
ALTER TABLE public.retailer_profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view approved and active retailer partner profiles." ON public.retailer_profiles;
CREATE POLICY "Anyone can view approved and active retailer partner profiles."
  ON public.retailer_profiles FOR SELECT TO public
  USING (kyc_status = 'approved' AND is_active = true);

DROP POLICY IF EXISTS "Retailers can view only their own store profile." ON public.retailer_profiles;
CREATE POLICY "Retailers can view only their own store profile."
  ON public.retailer_profiles FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = customer_id OR public.is_active_admin());

DROP POLICY IF EXISTS "Retailers can submit their own store profile registration." ON public.retailer_profiles;
CREATE POLICY "Retailers can submit their own store profile registration."
  ON public.retailer_profiles FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = customer_id);

DROP POLICY IF EXISTS "Retailers can update only their own store details." ON public.retailer_profiles;
CREATE POLICY "Retailers can update only their own store details."
  ON public.retailer_profiles FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = customer_id OR public.is_active_admin())
  WITH CHECK ((SELECT auth.uid()) = customer_id OR public.is_active_admin());

-- service_provider_profiles
ALTER TABLE public.service_provider_profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view active and approved service providers." ON public.service_provider_profiles;
CREATE POLICY "Anyone can view active and approved service providers."
  ON public.service_provider_profiles FOR SELECT TO public
  USING (approval_status = 'active' AND is_active = true);

DROP POLICY IF EXISTS "Service providers can view only their own provider profile." ON public.service_provider_profiles;
CREATE POLICY "Service providers can view only their own provider profile."
  ON public.service_provider_profiles FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = customer_id OR public.is_active_admin());

DROP POLICY IF EXISTS "Service providers can register their own provider profile." ON public.service_provider_profiles;
CREATE POLICY "Service providers can register their own provider profile."
  ON public.service_provider_profiles FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = customer_id);

DROP POLICY IF EXISTS "Service providers can update only their own provider details." ON public.service_provider_profiles;
CREATE POLICY "Service providers can update only their own provider details."
  ON public.service_provider_profiles FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = customer_id OR public.is_active_admin())
  WITH CHECK ((SELECT auth.uid()) = customer_id OR public.is_active_admin());

-- user_mfa_credentials
ALTER TABLE public.user_mfa_credentials ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage only their own Google Authenticator MFA credentials." ON public.user_mfa_credentials;
CREATE POLICY "Users can manage only their own Google Authenticator MFA credentials."
  ON public.user_mfa_credentials FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- categories
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can read active categories." ON public.categories;
CREATE POLICY "Anyone can read active categories."
  ON public.categories FOR SELECT TO public
  USING (is_active = true OR public.is_active_admin());

DROP POLICY IF EXISTS "Admins can manage categories." ON public.categories;
CREATE POLICY "Admins can manage categories."
  ON public.categories FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

-- saved_list
ALTER TABLE public.saved_list ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Customers can manage their own saved items list." ON public.saved_list;
CREATE POLICY "Customers can manage their own saved items list."
  ON public.saved_list FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = customer_id)
  WITH CHECK ((SELECT auth.uid()) = customer_id);

-- customer_favourites
ALTER TABLE public.customer_favourites ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Customers can manage their own favourite businesses." ON public.customer_favourites;
CREATE POLICY "Customers can manage their own favourite businesses."
  ON public.customer_favourites FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = customer_id)
  WITH CHECK ((SELECT auth.uid()) = customer_id);

-- notifications
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view only their own notifications." ON public.notifications;
CREATE POLICY "Users can view only their own notifications."
  ON public.notifications FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id OR public.is_active_admin());

DROP POLICY IF EXISTS "Users can mark their own notifications as read." ON public.notifications;
CREATE POLICY "Users can mark their own notifications as read."
  ON public.notifications FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Admins can insert and delete notifications." ON public.notifications;
CREATE POLICY "Admins can insert and delete notifications."
  ON public.notifications FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

-- feedback
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Customers can submit and view their own feedback." ON public.feedback;
CREATE POLICY "Customers can submit and view their own feedback."
  ON public.feedback FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = customer_id OR public.is_active_admin())
  WITH CHECK ((SELECT auth.uid()) = customer_id OR public.is_active_admin());

-- support_tickets
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Customers can manage their own support tickets." ON public.support_tickets;
CREATE POLICY "Customers can manage their own support tickets."
  ON public.support_tickets FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = customer_id OR public.is_active_admin())
  WITH CHECK ((SELECT auth.uid()) = customer_id OR public.is_active_admin());

-- customer_transactions
ALTER TABLE public.customer_transactions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Customers can view their own transaction history." ON public.customer_transactions;
CREATE POLICY "Customers can view their own transaction history."
  ON public.customer_transactions FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = customer_id OR public.is_active_admin())
  WITH CHECK ((SELECT auth.uid()) = customer_id OR public.is_active_admin());

-- customer_addresses
ALTER TABLE public.customer_addresses ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Customers can manage their own delivery and service addresses." ON public.customer_addresses;
CREATE POLICY "Customers can manage their own delivery and service addresses."
  ON public.customer_addresses FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = customer_id)
  WITH CHECK ((SELECT auth.uid()) = customer_id);

-- customer_searches
ALTER TABLE public.customer_searches ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Customers can manage their own search query history." ON public.customer_searches;
CREATE POLICY "Customers can manage their own search query history."
  ON public.customer_searches FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = customer_id OR public.is_active_admin())
  WITH CHECK ((SELECT auth.uid()) = customer_id OR customer_id IS NULL);

-- customer_enquiries
ALTER TABLE public.customer_enquiries ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Customers can manage their own dispatched enquiries." ON public.customer_enquiries;
CREATE POLICY "Customers can manage their own dispatched enquiries."
  ON public.customer_enquiries FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = customer_id OR public.is_active_admin())
  WITH CHECK ((SELECT auth.uid()) = customer_id);

DROP POLICY IF EXISTS "Merchants can view enquiries sent to their business." ON public.customer_enquiries;
CREATE POLICY "Merchants can view enquiries sent to their business."
  ON public.customer_enquiries FOR SELECT TO authenticated
  USING (
    target_merchant_id IN (
      SELECT id FROM public.retailer_profiles WHERE customer_id = (SELECT auth.uid())
      UNION
      SELECT id FROM public.service_provider_profiles WHERE customer_id = (SELECT auth.uid())
    )
  );

-- conversations & messages & dora_ai_wrapper_logs
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Customers can view only their own active conversations." ON public.conversations;
CREATE POLICY "Customers can view only their own active conversations."
  ON public.conversations FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = customer_id AND is_deleted = false AND deleted_at IS NULL);

DROP POLICY IF EXISTS "Customers can create their own conversations with Dora AI." ON public.conversations;
CREATE POLICY "Customers can create their own conversations with Dora AI."
  ON public.conversations FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = customer_id);

DROP POLICY IF EXISTS "Customers can update or delete their own conversations." ON public.conversations;
CREATE POLICY "Customers can update or delete their own conversations."
  ON public.conversations FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = customer_id)
  WITH CHECK ((SELECT auth.uid()) = customer_id);

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Customers can view messages in their own conversations." ON public.messages;
CREATE POLICY "Customers can view messages in their own conversations."
  ON public.messages FOR SELECT TO authenticated
  USING (
    conversation_id IN (
      SELECT id FROM public.conversations WHERE customer_id = (SELECT auth.uid()) AND is_deleted = false
    )
  );

DROP POLICY IF EXISTS "Customers can insert messages into their own conversations." ON public.messages;
CREATE POLICY "Customers can insert messages into their own conversations."
  ON public.messages FOR INSERT TO authenticated
  WITH CHECK (
    conversation_id IN (
      SELECT id FROM public.conversations WHERE customer_id = (SELECT auth.uid())
    )
  );

ALTER TABLE public.dora_ai_wrapper_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can view Dora AI logs." ON public.dora_ai_wrapper_logs;
CREATE POLICY "Admins can view Dora AI logs."
  ON public.dora_ai_wrapper_logs FOR SELECT TO authenticated
  USING (public.is_active_admin() OR (SELECT auth.uid()) = customer_id);

-- products & reels & cart & product_enquiries
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can browse active and in-stock products." ON public.products;
CREATE POLICY "Anyone can browse active and in-stock products."
  ON public.products FOR SELECT TO public
  USING (is_available = true AND is_active = true AND moderation_status = 'approved');

DROP POLICY IF EXISTS "Retailers can manage their own products catalog." ON public.products;
CREATE POLICY "Retailers can manage their own products catalog."
  ON public.products FOR ALL TO authenticated
  USING (
    retailer_id IN (SELECT id FROM public.retailer_profiles WHERE customer_id = (SELECT auth.uid()))
    OR public.is_active_admin()
  )
  WITH CHECK (
    retailer_id IN (SELECT id FROM public.retailer_profiles WHERE customer_id = (SELECT auth.uid()))
    OR public.is_active_admin()
  );

ALTER TABLE public.product_reels ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can stream published 9:16 short video reels." ON public.product_reels;
CREATE POLICY "Anyone can stream published 9:16 short video reels."
  ON public.product_reels FOR SELECT TO public
  USING (is_active = true AND moderation_status = 'approved');

DROP POLICY IF EXISTS "Retailers can manage their own 9:16 video reels." ON public.product_reels;
CREATE POLICY "Retailers can manage their own 9:16 video reels."
  ON public.product_reels FOR ALL TO authenticated
  USING (
    retailer_id IN (SELECT id FROM public.retailer_profiles WHERE customer_id = (SELECT auth.uid()))
    OR public.is_active_admin()
  )
  WITH CHECK (
    retailer_id IN (SELECT id FROM public.retailer_profiles WHERE customer_id = (SELECT auth.uid()))
    OR public.is_active_admin()
  );

ALTER TABLE public.product_cart_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Customers can manage items in their own local cart." ON public.product_cart_items;
CREATE POLICY "Customers can manage items in their own local cart."
  ON public.product_cart_items FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = customer_id)
  WITH CHECK ((SELECT auth.uid()) = customer_id);

ALTER TABLE public.product_enquiries ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Customers can manage their own direct product enquiries." ON public.product_enquiries;
CREATE POLICY "Customers can manage their own direct product enquiries."
  ON public.product_enquiries FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = customer_id OR public.is_active_admin())
  WITH CHECK ((SELECT auth.uid()) = customer_id);

DROP POLICY IF EXISTS "Retailers can view product enquiries directed to their products." ON public.product_enquiries;
CREATE POLICY "Retailers can view product enquiries directed to their products."
  ON public.product_enquiries FOR SELECT TO authenticated
  USING (
    product_id IN (
      SELECT p.id FROM public.products p
      JOIN public.retailer_profiles r ON p.retailer_id = r.id
      WHERE r.customer_id = (SELECT auth.uid())
    )
  );

-- services & appointments & status logs & reviews
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can browse active service offerings and rate cards." ON public.services;
CREATE POLICY "Anyone can browse active service offerings and rate cards."
  ON public.services FOR SELECT TO public
  USING (is_active = true AND moderation_status = 'approved');

DROP POLICY IF EXISTS "Service providers can manage their own service catalog." ON public.services;
CREATE POLICY "Service providers can manage their own service catalog."
  ON public.services FOR ALL TO authenticated
  USING (
    provider_id IN (SELECT id FROM public.service_provider_profiles WHERE customer_id = (SELECT auth.uid()))
    OR public.is_active_admin()
  )
  WITH CHECK (
    provider_id IN (SELECT id FROM public.service_provider_profiles WHERE customer_id = (SELECT auth.uid()))
    OR public.is_active_admin()
  );

ALTER TABLE public.service_appointments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Customers can manage their own booked appointments." ON public.service_appointments;
CREATE POLICY "Customers can manage their own booked appointments."
  ON public.service_appointments FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = customer_id OR public.is_active_admin())
  WITH CHECK ((SELECT auth.uid()) = customer_id);

DROP POLICY IF EXISTS "Service providers can view and update their assigned appointments." ON public.service_appointments;
CREATE POLICY "Service providers can view and update their assigned appointments."
  ON public.service_appointments FOR ALL TO authenticated
  USING (
    provider_id IN (SELECT id FROM public.service_provider_profiles WHERE customer_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    provider_id IN (SELECT id FROM public.service_provider_profiles WHERE customer_id = (SELECT auth.uid()))
  );

ALTER TABLE public.appointment_status_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Booking participants can view appointment status audit logs." ON public.appointment_status_logs;
CREATE POLICY "Booking participants can view appointment status audit logs."
  ON public.appointment_status_logs FOR SELECT TO authenticated
  USING (
    appointment_id IN (
      SELECT id FROM public.service_appointments
      WHERE customer_id = (SELECT auth.uid())
         OR provider_id IN (SELECT id FROM public.service_provider_profiles WHERE customer_id = (SELECT auth.uid()))
    )
    OR public.is_active_admin()
  );

ALTER TABLE public.service_reviews ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view approved service reviews." ON public.service_reviews;
CREATE POLICY "Anyone can view approved service reviews."
  ON public.service_reviews FOR SELECT TO public
  USING (is_approved = true OR public.is_active_admin());

DROP POLICY IF EXISTS "Customers can write verified service reviews." ON public.service_reviews;
CREATE POLICY "Customers can write verified service reviews."
  ON public.service_reviews FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = customer_id);

-- retailer_branches, pos_sales_imports, customer_consents, service_referrals, subscriptions
ALTER TABLE public.retailer_branches ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view active retailer branches." ON public.retailer_branches;
CREATE POLICY "Anyone can view active retailer branches."
  ON public.retailer_branches FOR SELECT TO public
  USING (is_active = true);

DROP POLICY IF EXISTS "Retailers can manage their own store branches." ON public.retailer_branches;
CREATE POLICY "Retailers can manage their own store branches."
  ON public.retailer_branches FOR ALL TO authenticated
  USING (
    retailer_id IN (SELECT id FROM public.retailer_profiles WHERE customer_id = (SELECT auth.uid()))
    OR public.is_active_admin()
  )
  WITH CHECK (
    retailer_id IN (SELECT id FROM public.retailer_profiles WHERE customer_id = (SELECT auth.uid()))
    OR public.is_active_admin()
  );

ALTER TABLE public.pos_sales_imports ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Retailers can manage their own offline POS sales imports." ON public.pos_sales_imports;
CREATE POLICY "Retailers can manage their own offline POS sales imports."
  ON public.pos_sales_imports FOR ALL TO authenticated
  USING (
    retailer_id IN (SELECT id FROM public.retailer_profiles WHERE customer_id = (SELECT auth.uid()))
    OR public.is_active_admin()
  )
  WITH CHECK (
    retailer_id IN (SELECT id FROM public.retailer_profiles WHERE customer_id = (SELECT auth.uid()))
    OR public.is_active_admin()
  );

ALTER TABLE public.customer_consents ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Retailers can view customer consent statuses for their sales." ON public.customer_consents;
CREATE POLICY "Retailers can view customer consent statuses for their sales."
  ON public.customer_consents FOR SELECT TO authenticated
  USING (
    pos_sale_id IN (
      SELECT id FROM public.pos_sales_imports
      WHERE retailer_id IN (SELECT id FROM public.retailer_profiles WHERE customer_id = (SELECT auth.uid()))
    )
    OR public.is_active_admin()
  );

ALTER TABLE public.service_referrals ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Retailers and providers can access their own service referrals." ON public.service_referrals;
CREATE POLICY "Retailers and providers can access their own service referrals."
  ON public.service_referrals FOR ALL TO authenticated
  USING (
    retailer_id IN (SELECT id FROM public.retailer_profiles WHERE customer_id = (SELECT auth.uid()))
    OR target_provider_id IN (SELECT id FROM public.service_provider_profiles WHERE customer_id = (SELECT auth.uid()))
    OR public.is_active_admin()
  )
  WITH CHECK (
    retailer_id IN (SELECT id FROM public.retailer_profiles WHERE customer_id = (SELECT auth.uid()))
    OR target_provider_id IN (SELECT id FROM public.service_provider_profiles WHERE customer_id = (SELECT auth.uid()))
    OR public.is_active_admin()
  );

ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can browse active B2B subscription plans." ON public.subscription_plans;
CREATE POLICY "Anyone can browse active B2B subscription plans."
  ON public.subscription_plans FOR SELECT TO public
  USING (is_active = true);

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Merchants can view only their own active subscriptions." ON public.subscriptions;
CREATE POLICY "Merchants can view only their own active subscriptions."
  ON public.subscriptions FOR SELECT TO authenticated
  USING (
    retailer_id IN (SELECT id FROM public.retailer_profiles WHERE customer_id = (SELECT auth.uid()))
    OR public.is_active_admin()
  );

ALTER TABLE public.payment_webhook_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Only administrators can inspect payment webhook logs." ON public.payment_webhook_events;
CREATE POLICY "Only administrators can inspect payment webhook logs."
  ON public.payment_webhook_events FOR SELECT TO authenticated
  USING (public.is_active_admin());

-- provider_leads & provider_reviews
ALTER TABLE public.provider_leads ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Service providers can access their assigned customer leads." ON public.provider_leads;
CREATE POLICY "Service providers can access their assigned customer leads."
  ON public.provider_leads FOR ALL TO authenticated
  USING (
    provider_id IN (SELECT id FROM public.service_provider_profiles WHERE customer_id = (SELECT auth.uid()))
    OR public.is_active_admin()
  )
  WITH CHECK (
    provider_id IN (SELECT id FROM public.service_provider_profiles WHERE customer_id = (SELECT auth.uid()))
    OR public.is_active_admin()
  );

ALTER TABLE public.provider_reviews ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view approved customer reviews." ON public.provider_reviews;
CREATE POLICY "Anyone can view approved customer reviews."
  ON public.provider_reviews FOR SELECT TO public
  USING (is_approved = true OR public.is_active_admin());

DROP POLICY IF EXISTS "Customers can write verified service provider reviews." ON public.provider_reviews;
CREATE POLICY "Customers can write verified service provider reviews."
  ON public.provider_reviews FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = customer_id);

-- Admin single-tier tables
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Administrators can manage admin user accounts." ON public.admin_users;
CREATE POLICY "Administrators can manage admin user accounts."
  ON public.admin_users FOR ALL TO authenticated
  USING (public.is_active_admin() OR user_id = (SELECT auth.uid()))
  WITH CHECK (public.is_active_admin());

ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Administrators can manage and delete global platform settings." ON public.platform_settings;
CREATE POLICY "Administrators can manage and delete global platform settings."
  ON public.platform_settings FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

ALTER TABLE public.admin_kyc_reviews ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Administrators can review and process merchant KYC applications." ON public.admin_kyc_reviews;
CREATE POLICY "Administrators can review and process merchant KYC applications."
  ON public.admin_kyc_reviews FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

ALTER TABLE public.flagged_content ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Administrators can review, hide, or delete reported items." ON public.flagged_content;
CREATE POLICY "Administrators can review, hide, or delete reported items."
  ON public.flagged_content FOR ALL TO authenticated
  USING (public.is_active_admin() OR reported_by = (SELECT auth.uid()))
  WITH CHECK (public.is_active_admin() OR reported_by = (SELECT auth.uid()));

ALTER TABLE public.platform_reports_complaints ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Customers can file complaints and administrators can solve or delete them." ON public.platform_reports_complaints;
CREATE POLICY "Customers can file complaints and administrators can solve or delete them."
  ON public.platform_reports_complaints FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = complained_by OR public.is_active_admin())
  WITH CHECK ((SELECT auth.uid()) = complained_by OR public.is_active_admin());

ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Administrators can insert permanent platform activity logs." ON public.admin_audit_logs;
CREATE POLICY "Administrators can insert permanent platform activity logs."
  ON public.admin_audit_logs FOR INSERT TO authenticated
  WITH CHECK (public.is_active_admin());

DROP POLICY IF EXISTS "Administrators can view platform activity logs." ON public.admin_audit_logs;
CREATE POLICY "Administrators can view platform activity logs."
  ON public.admin_audit_logs FOR SELECT TO authenticated
  USING (public.is_active_admin());

ALTER TABLE public.cms_content_blocks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view live website banners and text." ON public.cms_content_blocks;
CREATE POLICY "Anyone can view live website banners and text."
  ON public.cms_content_blocks FOR SELECT TO public
  USING (is_live = true);

DROP POLICY IF EXISTS "Administrators can create, edit, and delete CMS content blocks." ON public.cms_content_blocks;
CREATE POLICY "Administrators can create, edit, and delete CMS content blocks."
  ON public.cms_content_blocks FOR ALL TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

-- ============================================================================
-- 14. SUPABASE STORAGE BUCKETS & ACCESS POLICIES (TR Section 11.2)
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('storefront-media', 'storefront-media', true, 15728640, ARRAY['image/jpeg', 'image/png', 'image/webp', 'video/mp4']),
  ('verification-docs', 'verification-docs', false, 10485760, ARRAY['application/pdf', 'image/jpeg', 'image/png']),
  ('pos-imports', 'pos-imports', false, 52428800, ARRAY['text/csv', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel']),
  ('dora-audio', 'dora-audio', true, 5242880, ARRAY['audio/webm', 'audio/mp4', 'audio/ogg']),
  ('job-photos', 'job-photos', false, 10485760, ARRAY['image/jpeg', 'image/png'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public read storefront and dora audio" ON storage.objects;
CREATE POLICY "Public read storefront and dora audio"
  ON storage.objects FOR SELECT TO public
  USING (bucket_id IN ('storefront-media', 'dora-audio'));

DROP POLICY IF EXISTS "Authenticated users upload media to own path" ON storage.objects;
CREATE POLICY "Authenticated users upload media to own path"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN ('storefront-media', 'verification-docs', 'pos-imports', 'dora-audio', 'job-photos')
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

DROP POLICY IF EXISTS "Users or Admins read private verification and job files" ON storage.objects;
CREATE POLICY "Users or Admins read private verification and job files"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id IN ('verification-docs', 'pos-imports', 'job-photos')
    AND ((storage.foldername(name))[1] = (SELECT auth.uid())::text OR public.is_active_admin())
  );

-- ============================================================================
-- 15. REFERENCE MASTER SEED DATA (B2B PLANS, CATEGORIES & DEFAULTS)
-- ============================================================================

INSERT INTO public.subscription_plans (
  plan_code, name, description, price_inr, billing_interval, max_products, max_reels, has_pos_ingestion, has_priority_listing, has_multi_branch
) VALUES
  ('basic', 'Basic Free Partner', 'Starter storefront listing for Telangana & Andhra Pradesh local businesses.', 0, 'monthly', 15, 2, false, false, false),
  ('silver', 'Silver Retailer Partner', 'Expanded catalog with up to 50 products and 5 vertical 9:16 reels.', 999, 'monthly', 50, 5, false, false, false),
  ('gold', 'Gold Retailer Partner', 'Multi-branch store support plus Offline POS Purchase Ingestion & Installer Referrals.', 2499, 'monthly', 250, 20, true, true, true),
  ('platinum', 'Platinum Featured Partner', 'Unlimited priority discovery visibility across Telangana & AP, multi-branch & full POS referral suite.', 4999, 'monthly', 1000, 100, true, true, true)
ON CONFLICT (plan_code) DO UPDATE SET
  name = EXCLUDED.name,
  price_inr = EXCLUDED.price_inr,
  max_products = EXCLUDED.max_products,
  max_reels = EXCLUDED.max_reels,
  has_pos_ingestion = EXCLUDED.has_pos_ingestion,
  has_priority_listing = EXCLUDED.has_priority_listing,
  has_multi_branch = EXCLUDED.has_multi_branch;

INSERT INTO public.categories (slug, name, category_type, icon_name, display_order)
VALUES
  ('electronics', 'Electronics & Appliances', 'shop', 'Tv', 1),
  ('pharmacy', 'Pharmacy & Wellness', 'shop', 'Cross', 2),
  ('grocery', 'Grocery & Supermarkets', 'shop', 'ShoppingBag', 3),
  ('restaurants', 'Restaurants & Dining', 'shop', 'Utensils', 4),
  ('fashion', 'Fashion & Footwear', 'shop', 'Shirt', 5),
  ('home-decor', 'Home Decor & Furniture', 'shop', 'Sofa', 6),
  ('beauty-salon', 'Beauty & Salon', 'service', 'Scissors', 7),
  ('ac-repair', 'AC & Appliance Repair', 'service', 'Wrench', 8),
  ('electricians', 'Electricians', 'service', 'Zap', 9),
  ('plumbers', 'Plumbers', 'service', 'Droplets', 10),
  ('cleaning', 'Home Cleaning', 'service', 'Sparkles', 11),
  ('automotive', 'Automotive Service', 'service', 'Car', 12)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.platform_settings (setting_name, setting_value, section_name, change_reason, status)
VALUES
  ('max_search_distance_km', '{"km": 20}'::jsonb, 'search', 'Default hyperlocal discovery radius across TS & AP', 'active'),
  ('service_provider_duplicate_radius_m', '{"meters": 30}'::jsonb, 'safety', 'PostGIS workshop duplicate prevention threshold', 'active'),
  ('max_reel_duration_seconds', '{"seconds": 15}'::jsonb, 'videos', 'Short 9:16 merchant video reel duration ceiling', 'active'),
  ('zero_commission_policy', '{"consumer_fee_inr": 0, "service_booking_fee_inr": 0}'::jsonb, 'shop_rules', 'Zero commission direct store & doorstep settlement rule', 'active')
ON CONFLICT (setting_name) DO NOTHING;
