import { NextRequest, NextResponse } from 'next/server';
import { getServerGoogleMapsKey, isQuotaExceededPayload } from '@/lib/maps/config';

export const dynamic = 'force-dynamic';

function parseAddressComponents(components: any[] = []) {
  const find = (type: string) =>
    components.find((c) => Array.isArray(c.types) && c.types.includes(type))?.long_name || '';

  return {
    locality:
      find('sublocality_level_1') ||
      find('sublocality') ||
      find('neighborhood') ||
      find('locality'),
    city: find('locality') || find('administrative_area_level_2') || 'Nidamanuru',
    state: find('administrative_area_level_1') || 'Andhra Pradesh',
    country: find('country') || 'India',
    postalCode: find('postal_code') || '',
  };
}

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get('q') || req.nextUrl.searchParams.get('address') || '').trim();
  const lat = req.nextUrl.searchParams.get('lat')?.trim();
  const lng = req.nextUrl.searchParams.get('lng')?.trim();

  if (!q && (!lat || !lng)) {
    return NextResponse.json(
      { error: 'Provide either `q` (address/place) or `lat` & `lng`.' },
      { status: 400 }
    );
  }

  const key = getServerGoogleMapsKey();

  try {
    if (key) {
      const url = q
        ? `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(q)}&region=in&language=en&key=${encodeURIComponent(key)}`
        : `https://maps.googleapis.com/maps/api/geocode/json?latlng=${encodeURIComponent(`${lat},${lng}`)}&language=en&key=${encodeURIComponent(key)}`;

      const res = await fetch(url, { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));

      if (isQuotaExceededPayload(res.status, json)) {
        return NextResponse.json(
          {
            configured: true,
            error: {
              status: 'RESOURCE_EXHAUSTED',
              message: json.error_message || 'Google Maps Geocoding quota exceeded.',
            },
            results: [],
          },
          { status: 429 }
        );
      }

      if (res.ok && json.status === 'OK' && Array.isArray(json.results) && json.results.length > 0) {
        const results = json.results.slice(0, 5).map((r: any) => ({
          placeId: r.place_id,
          formattedAddress: r.formatted_address,
          latitude: r.geometry?.location?.lat,
          longitude: r.geometry?.location?.lng,
          ...parseAddressComponents(r.address_components),
        }));
        return NextResponse.json({
          configured: true,
          provider: 'google-geocode',
          status: 'OK',
          results,
        });
      }
    }

    // Graceful fallback when key is unavailable or returns ZERO_RESULTS
    const nomUrl = q
      ? `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=5&countrycodes=in&q=${encodeURIComponent(q)}`
      : `https://nominatim.openstreetmap.org/reverse?format=json&addressdetails=1&lat=${encodeURIComponent(lat!)}&lon=${encodeURIComponent(lng!)}`;

    const nomRes = await fetch(nomUrl, {
      headers: { 'User-Agent': 'NeedoraHyperlocal/2.0 (support@needora.in)' },
      cache: 'no-store',
    });
    const nomJson = await nomRes.json();
    const list = Array.isArray(nomJson) ? nomJson : nomJson?.lat ? [nomJson] : [];
    const results = list.map((item: any) => {
      const addr = item.address || {};
      return {
        placeId: String(item.place_id || ''),
        formattedAddress: item.display_name || q,
        latitude: Number(item.lat),
        longitude: Number(item.lon),
        locality: addr.suburb || addr.neighbourhood || addr.village || addr.town || '',
        city: addr.city || addr.town || addr.county || addr.state_district || 'Nidamanuru',
        state: addr.state || 'Andhra Pradesh',
        country: addr.country || 'India',
        postalCode: addr.postcode || '',
      };
    });

    return NextResponse.json({
      configured: Boolean(key),
      provider: 'nominatim-fallback',
      status: results.length > 0 ? 'OK' : 'ZERO_RESULTS',
      results,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Geocoding failed', results: [] },
      { status: 500 }
    );
  }
}
