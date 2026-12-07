import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServiceClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/**
 * PostGIS-powered nearby discovery across verified Needora retailers & service providers.
 */
export async function GET(req: NextRequest) {
  const lat = Number(req.nextUrl.searchParams.get('lat') || '16.5062');
  const lng = Number(req.nextUrl.searchParams.get('lng') || '80.648');
  const radiusKm = Math.max(1, Math.min(100, Number(req.nextUrl.searchParams.get('radiusKm') || '20')));
  const kind = req.nextUrl.searchParams.get('kind') || 'all';
  const category = req.nextUrl.searchParams.get('category') || '';

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ dbConnected: false, items: [] });
  }

  const { data, error } = await supabase.rpc('search_nearby_needora_merchants', {
    p_lat: Number.isFinite(lat) ? lat : 16.5062,
    p_lng: Number.isFinite(lng) ? lng : 80.648,
    p_radius_km: radiusKm,
    p_kind: kind,
    p_category: category || null,
    p_limit: 50,
  });

  if (error) {
    return NextResponse.json({ dbConnected: true, error: error.message, items: [] }, { status: 500 });
  }

  return NextResponse.json({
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
      href:
        row.merchant_kind === 'service_provider'
          ? `/services?provider=${encodeURIComponent(String(row.id))}`
          : `/businesses/${row.slug || row.id}`,
    })),
  });
}
