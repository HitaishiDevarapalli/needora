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
