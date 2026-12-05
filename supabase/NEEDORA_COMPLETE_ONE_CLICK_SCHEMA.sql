-- ============================================================================
-- NEEDORA PLATFORM - COMPLETE ONE-CLICK SUPABASE SQL SCHEMA (v3.5.0 + Maps + Razorpay + Sync)
-- ============================================================================
-- Target Project: "Needora website" (Supabase PostgreSQL + PostGIS + Realtime)
-- How to run: Open Supabase Dashboard -> SQL Editor -> New Query -> Paste & Run
-- ============================================================================

-- >>> BEGIN migrations\004_tr_v350_exact_schema.sql <<<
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

-- >>> END migrations\004_tr_v350_exact_schema.sql <<<

-- >>> BEGIN migrations\005_complete_platform_cms_ecommerce.sql <<<
-- ============================================================================
-- NEEDORA COMPLETE PLATFORM — EXTENDED COMMERCE, REELS, BOOKINGS & VISUAL CMS
-- Complements 004_tr_v350_exact_schema.sql seamlessly (PostgreSQL + Supabase)
-- ============================================================================

-- 1. Auth & Account Security Helpers
CREATE TABLE IF NOT EXISTS public.otp_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  target varchar(255) NOT NULL,
  channel varchar(20) NOT NULL CHECK (channel IN ('email', 'sms')),
  code_hash text NOT NULL,
  purpose varchar(40) NOT NULL CHECK (purpose IN ('login', 'signup', 'reset_password', 'delete_account')),
  expires_at timestamptz NOT NULL,
  verified_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.password_resets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  used_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Full Marketplace Taxonomy & Products Extensions
CREATE TABLE IF NOT EXISTS public.subcategories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  slug varchar(100) NOT NULL UNIQUE,
  name varchar(120) NOT NULL,
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.product_variants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variant_label varchar(120) NOT NULL,
  sku varchar(80) NULL,
  price_inr numeric(12, 2) NOT NULL CHECK (price_inr >= 0),
  stock_qty integer NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  is_available boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.wishlists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, product_id)
);

CREATE TABLE IF NOT EXISTS public.coupons_offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  retailer_id uuid NULL REFERENCES public.retailer_profiles(id) ON DELETE CASCADE,
  code varchar(40) NOT NULL UNIQUE,
  title varchar(180) NOT NULL,
  discount_type varchar(20) NOT NULL CHECK (discount_type IN ('percentage', 'flat')),
  discount_value numeric(10, 2) NOT NULL CHECK (discount_value > 0),
  min_order_inr numeric(10, 2) NOT NULL DEFAULT 0,
  valid_until timestamptz NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. E-Commerce Orders, Items & Payments
CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number varchar(40) NOT NULL UNIQUE,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  retailer_id uuid NULL REFERENCES public.retailer_profiles(id) ON DELETE SET NULL,
  shipping_address jsonb NOT NULL,
  subtotal_inr numeric(12, 2) NOT NULL CHECK (subtotal_inr >= 0),
  discount_inr numeric(12, 2) NOT NULL DEFAULT 0 CHECK (discount_inr >= 0),
  total_inr numeric(12, 2) NOT NULL CHECK (total_inr >= 0),
  payment_method varchar(30) NOT NULL CHECK (payment_method IN ('upi', 'card', 'netbanking', 'cod', 'in_store_pickup')),
  payment_status varchar(30) NOT NULL DEFAULT 'pending'
    CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')),
  order_status varchar(30) NOT NULL DEFAULT 'placed'
    CHECK (order_status IN ('placed', 'confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  product_name varchar(200) NOT NULL,
  quantity integer NOT NULL CHECK (quantity >= 1),
  unit_price_inr numeric(12, 2) NOT NULL CHECK (unit_price_inr >= 0),
  line_total_inr numeric(12, 2) NOT NULL CHECK (line_total_inr >= 0)
);

CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  subscription_id uuid NULL REFERENCES public.subscriptions(id) ON DELETE CASCADE,
  gateway varchar(30) NOT NULL DEFAULT 'razorpay',
  gateway_payment_id varchar(120) NULL UNIQUE,
  amount_inr numeric(12, 2) NOT NULL CHECK (amount_inr >= 0),
  status varchar(30) NOT NULL DEFAULT 'created' CHECK (status IN ('created', 'authorized', 'captured', 'failed', 'refunded')),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Reels Social Interactions & Events
CREATE TABLE IF NOT EXISTS public.reel_likes (
  reel_id uuid NOT NULL REFERENCES public.product_reels(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (reel_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.reel_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reel_id uuid NOT NULL REFERENCES public.product_reels(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  comment_text text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.shop_follows (
  customer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  retailer_id uuid NOT NULL REFERENCES public.retailer_profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (customer_id, retailer_id)
);

CREATE TABLE IF NOT EXISTS public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title varchar(200) NOT NULL,
  slug varchar(120) NOT NULL UNIQUE,
  description text NOT NULL,
  city varchar(100) NOT NULL,
  venue text NOT NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NULL,
  banner_url text NULL,
  category varchar(80) NOT NULL DEFAULT 'Local Fair',
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.event_rsvps (
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (event_id, user_id)
);

-- 5. Advanced Visual CMS, Themes, Banners, SEO & Admin Roles
CREATE TABLE IF NOT EXISTS public.cms_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  config_key varchar(80) NOT NULL UNIQUE,
  draft_value jsonb NOT NULL DEFAULT '{}'::jsonb,
  published_value jsonb NOT NULL DEFAULT '{}'::jsonb,
  status varchar(20) NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published')),
  updated_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  published_at timestamptz NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cms_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  section_key varchar(80) NOT NULL UNIQUE,
  title varchar(180) NOT NULL,
  subtitle text NULL,
  display_order integer NOT NULL,
  is_enabled boolean NOT NULL DEFAULT true,
  bg_color varchar(30) NULL DEFAULT '#FFFFFF',
  cta_label varchar(60) NULL,
  cta_href varchar(160) NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cms_banners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  placement varchar(60) NOT NULL DEFAULT 'homepage_promo',
  headline varchar(200) NOT NULL,
  subtext text NULL,
  image_url text NULL,
  cta_label varchar(60) NULL,
  cta_href varchar(160) NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.cms_themes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  theme_name varchar(80) NOT NULL UNIQUE,
  primary_navy varchar(20) NOT NULL DEFAULT '#101A43',
  secondary_navy varchar(20) NOT NULL DEFAULT '#18275B',
  brand_orange varchar(20) NOT NULL DEFAULT '#FF681E',
  orange_hover varchar(20) NOT NULL DEFAULT '#F15A16',
  heading_font varchar(80) NOT NULL DEFAULT 'Plus Jakarta Sans',
  body_font varchar(80) NOT NULL DEFAULT 'Inter',
  button_radius varchar(20) NOT NULL DEFAULT '12px',
  is_active boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.seo_metadata (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  route_path varchar(180) NOT NULL UNIQUE,
  meta_title varchar(160) NOT NULL,
  meta_description text NOT NULL,
  og_image_url text NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.admin_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role_key varchar(60) NOT NULL UNIQUE,
  label varchar(100) NOT NULL,
  permissions text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Additional Storage Buckets
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('product-images', 'product-images', true, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('reels-videos', 'reels-videos', true, 52428800, ARRAY['video/mp4', 'video/webm']),
  ('cms-assets', 'cms-assets', true, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']),
  ('user-avatars', 'user-avatars', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

-- RLS Enablement for New Tables
ALTER TABLE public.subcategories ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public read active subcategories" ON public.subcategories;
CREATE POLICY "Public read active subcategories" ON public.subcategories FOR SELECT TO public USING (is_active = true);

ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage own wishlists" ON public.wishlists;
CREATE POLICY "Users manage own wishlists" ON public.wishlists FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users manage own orders" ON public.orders;
CREATE POLICY "Users manage own orders" ON public.orders FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = customer_id OR public.is_active_admin())
  WITH CHECK ((SELECT auth.uid()) = customer_id OR public.is_active_admin());

ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public read published events" ON public.events;
CREATE POLICY "Public read published events" ON public.events FOR SELECT TO public USING (is_published = true);

ALTER TABLE public.cms_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public read published cms settings" ON public.cms_settings;
CREATE POLICY "Public read published cms settings" ON public.cms_settings FOR SELECT TO public USING (status = 'published' OR public.is_active_admin());
DROP POLICY IF EXISTS "Admins manage cms settings" ON public.cms_settings;
CREATE POLICY "Admins manage cms settings" ON public.cms_settings FOR ALL TO authenticated
  USING (public.is_active_admin()) WITH CHECK (public.is_active_admin());

ALTER TABLE public.cms_sections ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public read enabled cms sections" ON public.cms_sections;
CREATE POLICY "Public read enabled cms sections" ON public.cms_sections FOR SELECT TO public USING (is_enabled = true OR public.is_active_admin());

ALTER TABLE public.cms_themes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public read active theme" ON public.cms_themes;
CREATE POLICY "Public read active theme" ON public.cms_themes FOR SELECT TO public USING (is_active = true);

-- Master Seed CMS Theme + 14 Homepage Sections
INSERT INTO public.cms_themes (theme_name, primary_navy, secondary_navy, brand_orange, orange_hover)
VALUES ('Needora Official V4', '#101A43', '#18275B', '#FF681E', '#F15A16')
ON CONFLICT (theme_name) DO NOTHING;

INSERT INTO public.cms_sections (section_key, title, subtitle, display_order, is_enabled) VALUES
  ('hero', 'Discover Your City. Shop Local. Live Better.', 'Discover verified local shops, explore products, connect with trusted professionals and experience everything happening around you.', 1, true),
  ('explore_categories', 'Explore Categories', 'Browse local shops, curated products, and verified home services', 2, true),
  ('local_reels', 'Needora Local Reels', 'Watch live store demos, arrivals and technician work nearby', 3, true),
  ('trending_businesses', 'Trending Local Businesses', 'Verified neighbourhood stores trusted by your community', 4, true),
  ('featured_products', 'Featured Products', 'Shop top-rated picks from nearby verified merchants', 5, true),
  ('compare_prices', 'Compare Local Prices', 'Save instantly by comparing multiple local store offers side-by-side', 6, true),
  ('popular_services', 'Popular Service Professionals', 'Verified electricians, plumbers, AC technicians and home experts', 7, true),
  ('trending_offers', 'Trending Offers & Deals', 'Limited-time store discounts and festive coupons near you', 8, true),
  ('upcoming_events', 'Upcoming Local Events', 'Workshops, expos, tech fests and weekend markets in your city', 9, true),
  ('recent_shops', 'Recently Added Shops', 'Newly verified stores and boutiques that joined Needora', 10, true),
  ('recommended', 'Recommended For You', 'Personalized local favourites picked around your location', 11, true),
  ('become_partner', 'Become a Needora Partner', 'Grow your retail store or service business with Needora', 12, true),
  ('mobile_promo', 'Needora Everywhere', 'Seamless fast discovery across desktop, tablet, and mobile browsers', 13, true),
  ('footer', 'Needora Platform Footer', 'Quick links, categories, support & legal policies', 14, true)
ON CONFLICT (section_key) DO NOTHING;

-- >>> END migrations\005_complete_platform_cms_ecommerce.sql <<<

-- >>> BEGIN migrations\006_audit_fixes_views_rls_indexes.sql <<<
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

-- >>> END migrations\006_audit_fixes_views_rls_indexes.sql <<<

-- >>> BEGIN migrations\007_realtime_and_portal_sync.sql <<<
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

-- >>> END migrations\007_realtime_and_portal_sync.sql <<<

-- >>> BEGIN migrations\008_google_maps_location_sync.sql <<<
-- ============================================================================
-- NEEDORA GOOGLE MAPS PLATFORM & POSTGIS SYNC MIGRATION (008)
-- Non-destructive upgrade preserving all existing records.
-- Adds locality/country/accuracy fields, keeps PostGIS geography synchronized,
-- widens customer GPS storage for global browser testing, and upgrades nearby RPCs.
-- ============================================================================

-- 1. Structured Address Completeness (locality, country, accuracy_meters)
ALTER TABLE public.retailer_profiles
  ADD COLUMN IF NOT EXISTS locality varchar(150) NULL,
  ADD COLUMN IF NOT EXISTS country varchar(80) NOT NULL DEFAULT 'India';

ALTER TABLE public.service_provider_profiles
  ADD COLUMN IF NOT EXISTS locality varchar(150) NULL,
  ADD COLUMN IF NOT EXISTS country varchar(80) NOT NULL DEFAULT 'India';

ALTER TABLE public.retailer_branches
  ADD COLUMN IF NOT EXISTS country varchar(80) NOT NULL DEFAULT 'India';

ALTER TABLE public.customer_addresses
  ADD COLUMN IF NOT EXISTS country varchar(80) NOT NULL DEFAULT 'India',
  ADD COLUMN IF NOT EXISTS accuracy_meters numeric(10, 2) NULL CHECK (accuracy_meters IS NULL OR accuracy_meters >= 0);

-- Widen customer_addresses coordinate/state checks so GPS detection works regardless of test city
ALTER TABLE public.customer_addresses
  DROP CONSTRAINT IF EXISTS customer_addresses_state_check,
  DROP CONSTRAINT IF EXISTS customer_addresses_latitude_check,
  DROP CONSTRAINT IF EXISTS customer_addresses_longitude_check,
  DROP CONSTRAINT IF EXISTS customer_addresses_pincode_check;

ALTER TABLE public.customer_addresses
  ADD CONSTRAINT customer_addresses_latitude_check CHECK (latitude BETWEEN -90 AND 90),
  ADD CONSTRAINT customer_addresses_longitude_check CHECK (longitude BETWEEN -180 AND 180);

-- Ensure only one default saved address per customer
CREATE UNIQUE INDEX IF NOT EXISTS idx_customer_addresses_one_default
  ON public.customer_addresses (customer_id)
  WHERE is_default = true;

-- 2. Trigger Function: Always Keep PostGIS Geography Synchronized With lat/lng
CREATE OR REPLACE FUNCTION public.sync_postgis_geography_from_lat_lng()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_TABLE_NAME = 'retailer_profiles' OR TG_TABLE_NAME = 'retailer_branches' THEN
    IF NEW.latitude IS NOT NULL AND NEW.longitude IS NOT NULL THEN
      NEW.location := ST_SetSRID(ST_MakePoint(NEW.longitude, NEW.latitude), 4326)::geography;
    END IF;
  ELSIF TG_TABLE_NAME = 'service_provider_profiles' THEN
    IF NEW.latitude IS NOT NULL AND NEW.longitude IS NOT NULL THEN
      NEW.workshop_location := ST_SetSRID(ST_MakePoint(NEW.longitude, NEW.latitude), 4326)::geography;
    END IF;
  ELSIF TG_TABLE_NAME = 'customer_addresses' THEN
    IF NEW.latitude IS NOT NULL AND NEW.longitude IS NOT NULL THEN
      NEW.coordinates := ST_SetSRID(ST_MakePoint(NEW.longitude, NEW.latitude), 4326)::geography;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_retailer_geo ON public.retailer_profiles;
CREATE TRIGGER trg_sync_retailer_geo
  BEFORE INSERT OR UPDATE OF latitude, longitude ON public.retailer_profiles
  FOR EACH ROW EXECUTE FUNCTION public.sync_postgis_geography_from_lat_lng();

DROP TRIGGER IF EXISTS trg_sync_branch_geo ON public.retailer_branches;
CREATE TRIGGER trg_sync_branch_geo
  BEFORE INSERT OR UPDATE OF latitude, longitude ON public.retailer_branches
  FOR EACH ROW EXECUTE FUNCTION public.sync_postgis_geography_from_lat_lng();

DROP TRIGGER IF EXISTS trg_sync_provider_geo ON public.service_provider_profiles;
CREATE TRIGGER trg_sync_provider_geo
  BEFORE INSERT OR UPDATE OF latitude, longitude ON public.service_provider_profiles
  FOR EACH ROW EXECUTE FUNCTION public.sync_postgis_geography_from_lat_lng();

DROP TRIGGER IF EXISTS trg_sync_customer_addr_geo ON public.customer_addresses;
CREATE TRIGGER trg_sync_customer_addr_geo
  BEFORE INSERT OR UPDATE OF latitude, longitude ON public.customer_addresses
  FOR EACH ROW EXECUTE FUNCTION public.sync_postgis_geography_from_lat_lng();

-- 3. Upgraded PostGIS Nearby Search RPCs (Return Full Public Coordinates & Structured Address)
DROP FUNCTION IF EXISTS public.search_nearby_retailers(double precision, double precision, integer, text);
CREATE FUNCTION public.search_nearby_retailers(
  p_lat double precision,
  p_lng double precision,
  p_radius_km integer DEFAULT 20,
  p_category text DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  business_name varchar,
  primary_category varchar,
  address_line text,
  locality varchar,
  city varchar,
  state varchar,
  country varchar,
  pincode varchar,
  latitude double precision,
  longitude double precision,
  kyc_status varchar,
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
    r.address_line,
    r.locality,
    r.city,
    r.state,
    r.country,
    r.pincode,
    r.latitude,
    r.longitude,
    r.kyc_status,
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

DROP FUNCTION IF EXISTS public.search_nearby_service_providers(double precision, double precision, integer, text);
CREATE FUNCTION public.search_nearby_service_providers(
  p_lat double precision,
  p_lng double precision,
  p_radius_km integer DEFAULT 20,
  p_category text DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  provider_name varchar,
  primary_category varchar,
  skills text[],
  workshop_address text,
  locality varchar,
  city varchar,
  state varchar,
  country varchar,
  pincode varchar,
  latitude double precision,
  longitude double precision,
  is_online boolean,
  operating_radius_km integer,
  approval_status varchar,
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
    sp.skills,
    sp.workshop_address,
    sp.locality,
    sp.city,
    sp.state,
    sp.country,
    sp.pincode,
    sp.latitude,
    sp.longitude,
    sp.is_online,
    sp.operating_radius_km,
    sp.approval_status,
    ROUND((ST_Distance(sp.workshop_location, ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography) / 1000.0)::numeric, 2)::double precision AS distance_km
  FROM public.service_provider_profiles sp
  WHERE sp.is_active = true
    AND sp.approval_status = 'active'
    AND (p_category IS NULL OR LOWER(sp.primary_category) = LOWER(p_category))
    AND ST_DWithin(
      sp.workshop_location,
      ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography,
      GREATEST(1, LEAST(p_radius_km, 100)) * 1000
    )
  ORDER BY sp.is_online DESC, distance_km ASC;
$$;

-- 4. Public-Safe Views Excluding Private Merchant Contact/Tax Columns
CREATE OR REPLACE VIEW public.public_approved_retailers AS
SELECT
  id,
  business_name,
  primary_category,
  address_line,
  locality,
  city,
  state,
  country,
  pincode,
  latitude,
  longitude,
  location,
  kyc_status,
  created_at
FROM public.retailer_profiles
WHERE kyc_status = 'approved' AND is_active = true;

CREATE OR REPLACE VIEW public.public_active_service_providers AS
SELECT
  id,
  provider_name,
  primary_category,
  skills,
  workshop_address,
  locality,
  city,
  state,
  country,
  pincode,
  latitude,
  longitude,
  workshop_location,
  operating_radius_km,
  is_online,
  approval_status,
  created_at
FROM public.service_provider_profiles
WHERE approval_status = 'active' AND is_active = true;

-- >>> END migrations\008_google_maps_location_sync.sql <<<

-- >>> BEGIN migrations\009_razorpay_payments_subscriptions.sql <<<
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

-- >>> END migrations\009_razorpay_payments_subscriptions.sql <<<



-- >>> BEGIN migrations\010_centralized_rbac.sql <<<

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


-- >>> END migrations\010_centralized_rbac.sql <<<

