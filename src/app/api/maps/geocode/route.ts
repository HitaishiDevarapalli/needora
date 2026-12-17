import { NextRequest, NextResponse } from 'next/server';
import { MAP_CONFIG, getCachedMapValue, setCachedMapValue } from '@/lib/maps/config';
import { decodeGeohash, encodeGeohash, isValidCoordinatePair } from '@/lib/maps/geohash';

export const dynamic = 'force-dynamic';

interface GeocodeResultItem {
  placeId: string;
  formattedAddress: string;
  latitude: number;
  longitude: number;
  geohash: string;
  locality: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
}

function mapPhotonFeature(f: any, fallbackLabel: string): GeocodeResultItem | null {
  const p = f?.properties || {};
  const coords = f?.geometry?.coordinates;
  if (!Array.isArray(coords) || coords.length < 2) return null;
  const latitude = Number(coords[1]);
  const longitude = Number(coords[0]);
  if (!isValidCoordinatePair(latitude, longitude)) return null;

  const locality = p.locality || p.suburb || p.district || p.neighbourhood || '';
  const city = p.city || p.town || p.village || p.county || p.state_district || locality || p.name || '';
  const state = p.state || '';
  const country = p.country || '';
  const postalCode = p.postcode || '';
  const formatted = [p.name, p.street, locality, city !== locality ? city : '', state, postalCode]
    .filter(Boolean)
    .join(', ');

  return {
    placeId: `photon:${latitude.toFixed(6)},${longitude.toFixed(6)}`,
    formattedAddress: formatted || fallbackLabel || `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`,
    latitude,
    longitude,
    geohash: encodeGeohash(latitude, longitude, 7),
    locality: locality || city,
    city,
    state,
    country,
    postalCode,
  };
}

function mapNominatimItem(item: any, fallbackLabel: string): GeocodeResultItem | null {
  const latitude = Number(item?.lat);
  const longitude = Number(item?.lon);
  if (!isValidCoordinatePair(latitude, longitude)) return null;
  const addr = item?.address || {};
  const locality = addr.suburb || addr.neighbourhood || addr.residential || addr.village || addr.hamlet || '';
  const city = addr.city || addr.town || addr.county || addr.state_district || locality || '';
  return {
    placeId: String(item?.place_id || `osm:${latitude.toFixed(6)},${longitude.toFixed(6)}`),
    formattedAddress: item?.display_name || fallbackLabel || `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`,
    latitude,
    longitude,
    geohash: encodeGeohash(latitude, longitude, 7),
    locality: locality || city,
    city,
    state: addr.state || '',
    country: addr.country || '',
    postalCode: addr.postcode || '',
  };
}

export async function GET(req: NextRequest) {
  const rawQ = (
    req.nextUrl.searchParams.get('q') ||
    req.nextUrl.searchParams.get('address') ||
    ''
  ).trim();
  const explicitGeohash = (req.nextUrl.searchParams.get('geohash') || '').trim();
  const latParam = req.nextUrl.searchParams.get('lat')?.trim();
  const lngParam = req.nextUrl.searchParams.get('lng')?.trim();

  let q = rawQ;
  let lat = latParam != null && latParam !== '' ? Number(latParam) : NaN;
  let lng = lngParam != null && lngParam !== '' ? Number(lngParam) : NaN;
  let decodedGeohashInput = '';

  const prefixedGh = /^(?:gh|geohash):([0-9b-hjkmnp-z]{3,12})$/i.exec(rawQ)?.[1];
  const geohashCandidate = explicitGeohash || prefixedGh || '';
  if (geohashCandidate) {
    const decoded = decodeGeohash(geohashCandidate);
    if (!decoded) {
      return NextResponse.json({ error: 'Invalid geohash string.', results: [] }, { status: 400 });
    }
    lat = decoded.latitude;
    lng = decoded.longitude;
    decodedGeohashInput = geohashCandidate.toLowerCase();
    q = '';
  }

  const hasCoords = Number.isFinite(lat) && Number.isFinite(lng);
  if (!q && !hasCoords) {
    return NextResponse.json(
      { error: 'Provide either `q` (address/place), `geohash`, or valid `lat` & `lng`.' },
      { status: 400 }
    );
  }
  if (hasCoords && !isValidCoordinatePair(lat, lng)) {
    return NextResponse.json({ error: 'Coordinates out of valid range.', results: [] }, { status: 400 });
  }

  const cacheKey = q ? `geo:q:${q.toLowerCase()}` : `geo:rev:${lat.toFixed(4)},${lng.toFixed(4)}`;
  const cached = getCachedMapValue<GeocodeResultItem[]>(cacheKey);
  if (cached) {
    return NextResponse.json({
      configured: true,
      provider: 'osm-cache',
      status: 'OK',
      geohash: cached[0]?.geohash || (hasCoords ? encodeGeohash(lat, lng, 7) : undefined),
      results: cached,
    });
  }

  try {
    // 1. Forward geocoding: Photon first, preferring Indian matches
    if (q) {
      const photonRes = await fetch(
        `${MAP_CONFIG.photonBaseUrl}/api/?q=${encodeURIComponent(q)}&limit=8&lat=16.5062&lon=80.6480&lang=en`,
        {
          headers: { 'User-Agent': MAP_CONFIG.userAgent },
          cache: 'no-store',
          signal: AbortSignal.timeout(7000),
        }
      ).catch(() => null);

      if (photonRes?.ok) {
        const photonJson = await photonRes.json().catch(() => null);
        const features = Array.isArray(photonJson?.features) ? photonJson.features : [];
        const mapped: GeocodeResultItem[] = features
          .map((f: any) => mapPhotonFeature(f, q))
          .filter((item: GeocodeResultItem | null): item is GeocodeResultItem => Boolean(item));
        const indianOnly = mapped.filter((m: GeocodeResultItem) => m.country.toLowerCase() === 'india');
        const preferred = (indianOnly.length > 0 ? indianOnly : mapped).slice(0, 5);
        if (preferred.length > 0 && indianOnly.length > 0) {
          setCachedMapValue(cacheKey, preferred);
          return NextResponse.json({
            configured: true,
            provider: 'photon',
            status: 'OK',
            geohash: preferred[0].geohash,
            results: preferred,
          });
        }
      }
    }

    // 2. Nominatim (reverse geocoding, or forward fallback restricted to India)
    const nomUrl = q
      ? `${MAP_CONFIG.nominatimBaseUrl}/search?format=json&addressdetails=1&limit=5&countrycodes=in&q=${encodeURIComponent(q)}`
      : `${MAP_CONFIG.nominatimBaseUrl}/reverse?format=json&addressdetails=1&lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lng))}`;

    const nomRes = await fetch(nomUrl, {
      headers: { 'User-Agent': MAP_CONFIG.userAgent, Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(7000),
    }).catch(() => null);

    if (nomRes?.ok) {
      const nomJson = await nomRes.json().catch(() => null);
      const list = Array.isArray(nomJson) ? nomJson : nomJson?.lat ? [nomJson] : [];
      const results = list
        .map((item: any) => mapNominatimItem(item, q || `${lat.toFixed(5)}, ${lng.toFixed(5)}`))
        .filter((item: GeocodeResultItem | null): item is GeocodeResultItem => Boolean(item));
      if (results.length > 0) {
        setCachedMapValue(cacheKey, results);
        return NextResponse.json({
          configured: true,
          provider: 'nominatim-osm',
          status: 'OK',
          geohash: decodedGeohashInput || results[0].geohash,
          results,
        });
      }
    }

    // 3. Photon reverse-geocoding fallback when Nominatim rate-limits or returns empty
    if (hasCoords) {
      const photonRevRes = await fetch(
        `${MAP_CONFIG.photonBaseUrl}/reverse?lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lng))}&lang=en`,
        {
          headers: { 'User-Agent': MAP_CONFIG.userAgent },
          cache: 'no-store',
          signal: AbortSignal.timeout(7000),
        }
      ).catch(() => null);

      if (photonRevRes?.ok) {
        const revJson = await photonRevRes.json().catch(() => null);
        const features = Array.isArray(revJson?.features) ? revJson.features : [];
        const revResults = features
          .map((f: any) => mapPhotonFeature(f, `${lat.toFixed(5)}, ${lng.toFixed(5)}`))
          .filter((item: GeocodeResultItem | null): item is GeocodeResultItem => Boolean(item))
          .slice(0, 3);
        if (revResults.length > 0) {
          setCachedMapValue(cacheKey, revResults);
          return NextResponse.json({
            configured: true,
            provider: 'photon-reverse',
            status: 'OK',
            geohash: decodedGeohashInput || revResults[0].geohash,
            results: revResults,
          });
        }
      }

      // 4. Coordinate-preserving fallback (e.g., if external OSM reverse endpoint is temporarily rate-limited)
      const gh = decodedGeohashInput || encodeGeohash(lat, lng, 7);
      const coordFallback: GeocodeResultItem = {
        placeId: `coords:${lat.toFixed(6)},${lng.toFixed(6)}`,
        formattedAddress: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
        latitude: lat,
        longitude: lng,
        geohash: gh,
        locality: '',
        city: '',
        state: '',
        country: 'India',
        postalCode: '',
      };
      return NextResponse.json({
        configured: true,
        provider: 'coords-fallback',
        status: 'OK',
        geohash: gh,
        results: [coordFallback],
      });
    }

    return NextResponse.json({
      configured: true,
      provider: 'nominatim-osm',
      status: 'ZERO_RESULTS',
      results: [],
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Geocoding failed', results: [] },
      { status: 500 }
    );
  }
}
