import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServiceClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/**
 * PostGIS Nearby Shops & Service Providers Search Endpoint.
 * Queries verified Supabase PostgreSQL records via PostGIS ST_DWithin / ST_Distance RPCs.
 */
export async function GET(req: NextRequest) {
  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({
      dbConnected: false,
      message: 'Supabase environment variables are not configured.',
      items: [],
    });
  }

  const lat = Number(req.nextUrl.searchParams.get('lat'));
  const lng = Number(req.nextUrl.searchParams.get('lng'));
  const radiusRaw = Number(req.nextUrl.searchParams.get('radiusKm') || 20);
  const radiusKm = Math.max(1, Math.min(100, Number.isFinite(radiusRaw) ? radiusRaw : 20));
  const type = (req.nextUrl.searchParams.get('type') || 'all').toLowerCase();
  const category = (req.nextUrl.searchParams.get('category') || '').trim() || null;
  const q = (req.nextUrl.searchParams.get('q') || '').trim().toLowerCase();

  const hasCoords = Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;

  try {
    const items: any[] = [];

    if (hasCoords) {
      const [retRes, provRes] = await Promise.all([
        type === 'provider'
          ? Promise.resolve({ data: [], error: null })
          : supabase.rpc('search_nearby_retailers', {
              p_lat: lat,
              p_lng: lng,
              p_radius_km: radiusKm,
              p_category: category,
            }),
        type === 'retailer'
          ? Promise.resolve({ data: [], error: null })
          : supabase.rpc('search_nearby_service_providers', {
              p_lat: lat,
              p_lng: lng,
              p_radius_km: radiusKm,
              p_category: category,
            }),
      ]);

      // Fallback direct table queries if 008 RPC signature hasn't been executed yet
      let retailerRows = retRes.data || [];
      let providerRows = provRes.data || [];

      if (retRes.error && type !== 'provider') {
        const directRet = await supabase
          .from('public_approved_retailers')
          .select('*')
          .limit(50);
        retailerRows = directRet.data || [];
      }
      if (provRes.error && type !== 'retailer') {
        const directProv = await supabase
          .from('public_active_service_providers')
          .select('*')
          .limit(50);
        providerRows = directProv.data || [];
      }

      retailerRows.forEach((r: any) => {
        if (typeof r.latitude !== 'number' || typeof r.longitude !== 'number') return;
        items.push({
          id: r.id,
          name: r.business_name,
          category: r.primary_category,
          address: [r.address_line, r.locality].filter(Boolean).join(', '),
          locality: r.locality || '',
          city: r.city,
          state: r.state,
          country: r.country || 'India',
          postalCode: r.pincode || '',
          latitude: r.latitude,
          longitude: r.longitude,
          distanceKm: typeof r.distance_km === 'number' ? r.distance_km : undefined,
          verified: r.kyc_status === 'approved',
          businessType: 'retailer' as const,
          href: `/businesses/${r.id}`,
        });
      });

      providerRows.forEach((p: any) => {
        if (typeof p.latitude !== 'number' || typeof p.longitude !== 'number') return;
        items.push({
          id: p.id,
          name: p.provider_name,
          category: p.primary_category,
          address: [p.workshop_address, p.locality].filter(Boolean).join(', '),
          locality: p.locality || '',
          city: p.city,
          state: p.state,
          country: p.country || 'India',
          postalCode: p.pincode || '',
          latitude: p.latitude,
          longitude: p.longitude,
          distanceKm: typeof p.distance_km === 'number' ? p.distance_km : undefined,
          verified: p.approval_status === 'active',
          isOnline: Boolean(p.is_online),
          operatingRadiusKm: p.operating_radius_km,
          businessType: 'service_provider' as const,
          href: `/services`,
        });
      });
    } else {
      const [retDirect, provDirect] = await Promise.all([
        type === 'provider'
          ? Promise.resolve({ data: [] })
          : supabase.from('retailer_profiles').select('id, business_name, primary_category, address_line, locality, city, state, country, pincode, latitude, longitude, kyc_status').eq('kyc_status', 'approved').eq('is_active', true).limit(40),
        type === 'retailer'
          ? Promise.resolve({ data: [] })
          : supabase.from('service_provider_profiles').select('id, provider_name, primary_category, workshop_address, locality, city, state, country, pincode, latitude, longitude, is_online, operating_radius_km, approval_status').eq('approval_status', 'active').eq('is_active', true).limit(40),
      ]);

      (retDirect.data || []).forEach((r: any) => {
        if (typeof r.latitude !== 'number' || typeof r.longitude !== 'number') return;
        items.push({
          id: r.id,
          name: r.business_name,
          category: r.primary_category,
          address: [r.address_line, r.locality].filter(Boolean).join(', '),
          city: r.city,
          state: r.state,
          country: r.country || 'India',
          postalCode: r.pincode || '',
          latitude: r.latitude,
          longitude: r.longitude,
          verified: true,
          businessType: 'retailer' as const,
          href: `/businesses/${r.id}`,
        });
      });

      (provDirect.data || []).forEach((p: any) => {
        if (typeof p.latitude !== 'number' || typeof p.longitude !== 'number') return;
        items.push({
          id: p.id,
          name: p.provider_name,
          category: p.primary_category,
          address: [p.workshop_address, p.locality].filter(Boolean).join(', '),
          city: p.city,
          state: p.state,
          country: p.country || 'India',
          postalCode: p.pincode || '',
          latitude: p.latitude,
          longitude: p.longitude,
          verified: true,
          isOnline: Boolean(p.is_online),
          operatingRadiusKm: p.operating_radius_km,
          businessType: 'service_provider' as const,
          href: `/services`,
        });
      });
    }

    const filtered = items
      .filter((item) => {
        const matchQ =
          !q ||
          item.name.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.address.toLowerCase().includes(q) ||
          item.city.toLowerCase().includes(q);
        const matchCat =
          !category ||
          item.category.toLowerCase().includes(category.toLowerCase());
        return matchQ && matchCat;
      })
      .sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));

    return NextResponse.json({
      dbConnected: true,
      radiusKm,
      count: filtered.length,
      items: filtered,
    });
  } catch (err) {
    console.error('GET /api/maps/nearby error:', err);
    return NextResponse.json({ error: 'Unable to query nearby locations.' }, { status: 500 });
  }
}
