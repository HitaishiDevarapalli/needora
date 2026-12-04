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
