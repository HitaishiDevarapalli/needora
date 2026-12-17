import { NextRequest, NextResponse } from 'next/server';
import { MAP_CONFIG, getCachedMapValue, setCachedMapValue } from '@/lib/maps/config';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const q = (
    req.nextUrl.searchParams.get('q') ||
    req.nextUrl.searchParams.get('address') ||
    ''
  ).trim();
  const lat = req.nextUrl.searchParams.get('lat')?.trim();
  const lng = req.nextUrl.searchParams.get('lng')?.trim();

  if (!q && (!lat || !lng)) {
    return NextResponse.json(
      { error: 'Provide either `q` (address/place) or `lat` & `lng`.' },
      { status: 400 }
    );
  }

  const cacheKey = q ? `geo:q:${q.toLowerCase()}` : `geo:rev:${Number(lat).toFixed(4)},${Number(lng).toFixed(4)}`;
  const cached = getCachedMapValue<any[]>(cacheKey);
  if (cached) {
    return NextResponse.json({
      configured: true,
      provider: 'osm-cache',
      status: 'OK',
      results: cached,
    });
  }

  try {
    // Forward geocoding via Photon first
    if (q) {
      const photonRes = await fetch(
        `${MAP_CONFIG.photonBaseUrl}/api/?q=${encodeURIComponent(q)}&limit=5&lat=16.5062&lon=80.6480&lang=en`,
        { headers: { 'User-Agent': MAP_CONFIG.userAgent }, cache: 'no-store' }
      ).catch(() => null);

      if (photonRes?.ok) {
        const photonJson = await photonRes.json().catch(() => null);
        const features = Array.isArray(photonJson?.features) ? photonJson.features : [];
        if (features.length > 0) {
          const results = features.map((f: any) => {
            const p = f.properties || {};
            const coords = f.geometry?.coordinates || [80.648, 16.5062];
            const formatted = [p.name, p.street, p.district || p.locality, p.city, p.state, p.postcode]
              .filter(Boolean)
              .join(', ');
            return {
              placeId: `photon:${Number(coords[1]).toFixed(6)},${Number(coords[0]).toFixed(6)}`,
              formattedAddress: formatted || q,
              latitude: Number(coords[1]),
              longitude: Number(coords[0]),
              locality: p.district || p.locality || p.suburb || '',
              city: p.city || p.town || p.county || 'Nidamanuru',
              state: p.state || 'Andhra Pradesh',
              country: p.country || 'India',
              postalCode: p.postcode || '',
            };
          });
          setCachedMapValue(cacheKey, results);
          return NextResponse.json({
            configured: true,
            provider: 'photon',
            status: 'OK',
            results,
          });
        }
      }
    }

    // Reverse geocoding (or forward fallback) via Nominatim
    const nomUrl = q
      ? `${MAP_CONFIG.nominatimBaseUrl}/search?format=json&addressdetails=1&limit=5&countrycodes=in&q=${encodeURIComponent(q)}`
      : `${MAP_CONFIG.nominatimBaseUrl}/reverse?format=json&addressdetails=1&lat=${encodeURIComponent(lat!)}&lon=${encodeURIComponent(lng!)}`;

    const nomRes = await fetch(nomUrl, {
      headers: { 'User-Agent': MAP_CONFIG.userAgent },
      cache: 'no-store',
    });
    const nomJson = await nomRes.json();
    const list = Array.isArray(nomJson) ? nomJson : nomJson?.lat ? [nomJson] : [];
    const results = list.map((item: any) => {
      const addr = item.address || {};
      return {
        placeId: String(item.place_id || ''),
        formattedAddress: item.display_name || q || `${lat}, ${lng}`,
        latitude: Number(item.lat),
        longitude: Number(item.lon),
        locality: addr.suburb || addr.neighbourhood || addr.village || addr.town || '',
        city: addr.city || addr.town || addr.county || addr.state_district || 'Nidamanuru',
        state: addr.state || 'Andhra Pradesh',
        country: addr.country || 'India',
        postalCode: addr.postcode || '',
      };
    });

    if (results.length > 0) {
      setCachedMapValue(cacheKey, results);
    }

    return NextResponse.json({
      configured: true,
      provider: 'nominatim-osm',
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
