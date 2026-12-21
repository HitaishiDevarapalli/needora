import type { SupabaseClient } from '@supabase/supabase-js';

export async function readCategories(database: SupabaseClient) {
  const [categories, subcategories] = await Promise.all([
    database.from('categories').select('id, name, slug, icon_name, category_type').eq('is_active', true).order('display_order'),
    database.from('subcategories').select('id, category_id, name, slug').eq('is_active', true).order('display_order'),
  ]);
  if (categories.error || subcategories.error) return null;

  return {
    categories: categories.data.map(category => ({
      id: category.id,
      name: category.name,
      slug: category.slug,
      icon: category.icon_name,
      categoryType: category.category_type,
      subcategories: subcategories.data.filter(subcategory => subcategory.category_id === category.id),
    })),
  };
}

export function parseNearbySearch(params: URLSearchParams) {
  const lat = Number(params.get('lat') || '16.5062');
  const lng = Number(params.get('lng') || '80.648');
  const radius = Number(params.get('radiusKm') || '20');
  const kind = params.get('kind') || 'all';
  const category = (params.get('category') || '').trim();

  if (!Number.isFinite(lat) || Math.abs(lat) > 90 ||
    !Number.isFinite(lng) || Math.abs(lng) > 180 ||
    !Number.isFinite(radius) || category.length > 160 ||
    !['all', 'retailer', 'provider', 'service_provider'].includes(kind)) return null;

  return { lat, lng, radiusKm: Math.max(1, Math.min(100, radius)), kind, category };
}

type NearbySearch = NonNullable<ReturnType<typeof parseNearbySearch>>;

export async function readNearbyMerchants(database: SupabaseClient, search: NearbySearch) {
  const { lat, lng, radiusKm, kind, category } = search;
  const { data, error } = await database.rpc('search_nearby_needora_merchants', {
    p_lat: lat,
    p_lng: lng,
    p_radius_km: radiusKm,
    p_kind: kind,
    p_category: category || null,
    p_limit: 50,
  });
  if (error) return null;

  return {
    dbConnected: true,
    origin: { lat, lng, radiusKm },
    items: (data || []).map((row: Record<string, unknown>) => ({
      id: row.id,
      slug: row.slug,
      merchantKind: row.merchant_kind,
      name: row.name,
      category: row.category,
      address: row.address,
      locality: row.locality,
      city: row.city,
      latitude: Number(row.latitude),
      longitude: Number(row.longitude),
      verified: Boolean(row.verified),
      isOnline: Boolean(row.is_online),
      operatingRadiusKm: row.operating_radius_km,
      distanceKm: Number(row.distance_km),
      href: row.merchant_kind === 'service_provider'
        ? `/services?provider=${encodeURIComponent(String(row.id))}`
        : `/businesses/${row.slug || row.id}`,
    })),
  };
}
