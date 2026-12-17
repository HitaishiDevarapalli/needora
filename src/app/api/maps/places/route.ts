import { NextRequest, NextResponse } from 'next/server';
import { MAP_CONFIG, getCachedMapValue, setCachedMapValue } from '@/lib/maps/config';
import { decodeGeohash, encodeGeohash, isValidCoordinatePair } from '@/lib/maps/geohash';

export const dynamic = 'force-dynamic';

const PRESET_PLACES = [
  {
    placeId: 'preset-nidamanuru',
    description: 'Nidamanuru, Vijayawada, Andhra Pradesh, 521104',
    mainText: 'Nidamanuru',
    secondaryText: 'Vijayawada, Andhra Pradesh',
    locality: 'Nidamanuru',
    latitude: 16.5262,
    longitude: 80.7066,
    geohash: encodeGeohash(16.5262, 80.7066, 7),
    city: 'Nidamanuru',
    state: 'Andhra Pradesh',
    country: 'India',
    postalCode: '521104',
  },
  {
    placeId: 'preset-vijayawada',
    description: 'Vijayawada, Andhra Pradesh, India',
    mainText: 'Vijayawada',
    secondaryText: 'Andhra Pradesh, India',
    locality: 'Vijayawada',
    latitude: 16.5062,
    longitude: 80.648,
    geohash: encodeGeohash(16.5062, 80.648, 7),
    city: 'Vijayawada',
    state: 'Andhra Pradesh',
    country: 'India',
    postalCode: '520001',
  },
  {
    placeId: 'preset-ramavarapadu',
    description: 'Ramavarapadu, Vijayawada, Andhra Pradesh, 521108',
    mainText: 'Ramavarapadu',
    secondaryText: 'Vijayawada, Andhra Pradesh',
    locality: 'Ramavarapadu',
    latitude: 16.5215,
    longitude: 80.6744,
    geohash: encodeGeohash(16.5215, 80.6744, 7),
    city: 'Ramavarapadu',
    state: 'Andhra Pradesh',
    country: 'India',
    postalCode: '521108',
  },
  {
    placeId: 'preset-benz-circle',
    description: 'Benz Circle, Vijayawada, Andhra Pradesh, 520010',
    mainText: 'Benz Circle',
    secondaryText: 'Vijayawada, Andhra Pradesh',
    locality: 'Benz Circle',
    latitude: 16.4971,
    longitude: 80.6562,
    geohash: encodeGeohash(16.4971, 80.6562, 7),
    city: 'Vijayawada',
    state: 'Andhra Pradesh',
    country: 'India',
    postalCode: '520010',
  },
  {
    placeId: 'preset-patamata',
    description: 'Patamata, Vijayawada, Andhra Pradesh, 520010',
    mainText: 'Patamata',
    secondaryText: 'Vijayawada, Andhra Pradesh',
    locality: 'Patamata',
    latitude: 16.4945,
    longitude: 80.6625,
    geohash: encodeGeohash(16.4945, 80.6625, 7),
    city: 'Vijayawada',
    state: 'Andhra Pradesh',
    country: 'India',
    postalCode: '520010',
  },
  {
    placeId: 'preset-poranki',
    description: 'Poranki, Vijayawada, Andhra Pradesh, 521137',
    mainText: 'Poranki',
    secondaryText: 'Vijayawada, Andhra Pradesh',
    locality: 'Poranki',
    latitude: 16.4801,
    longitude: 80.7037,
    geohash: encodeGeohash(16.4801, 80.7037, 7),
    city: 'Poranki',
    state: 'Andhra Pradesh',
    country: 'India',
    postalCode: '521137',
  },
  {
    placeId: 'preset-gannavaram',
    description: 'Gannavaram, Andhra Pradesh, 521101',
    mainText: 'Gannavaram',
    secondaryText: 'Krishna District, Andhra Pradesh',
    locality: 'Gannavaram',
    latitude: 16.5414,
    longitude: 80.805,
    geohash: encodeGeohash(16.5414, 80.805, 7),
    city: 'Gannavaram',
    state: 'Andhra Pradesh',
    country: 'India',
    postalCode: '521101',
  },
];

function formatPhotonFeature(feature: any) {
  const props = feature?.properties || {};
  const coords = feature?.geometry?.coordinates;
  if (!Array.isArray(coords) || coords.length < 2) return null;
  const lon = Number(coords[0]);
  const lat = Number(coords[1]);
  if (!isValidCoordinatePair(lat, lon)) return null;

  const locality = props.locality || props.suburb || props.district || '';
  const city =
    props.city || props.town || props.village || props.county || props.state_district || locality || props.name || '';
  const mainText = props.name || props.street || locality || city || 'Selected Location';
  const state = props.state || '';
  const country = props.country || '';
  const postalCode = props.postcode || '';
  const secondaryParts = [locality, city, state, postalCode].filter(
    (part) => part && part !== mainText
  );
  const secondaryText = [...new Set(secondaryParts)].join(', ');
  const description = [mainText, secondaryText].filter(Boolean).join(', ');
  const placeId = `photon:${lat.toFixed(6)},${lon.toFixed(6)}`;

  return {
    placeId,
    description,
    mainText,
    secondaryText,
    formattedAddress: description,
    locality: locality || mainText,
    city: city || mainText,
    state,
    country,
    postalCode,
    latitude: lat,
    longitude: lon,
    geohash: encodeGeohash(lat, lon, 7),
  };
}

function formatNominatimPlace(item: any) {
  const lat = Number(item?.lat);
  const lon = Number(item?.lon);
  if (!isValidCoordinatePair(lat, lon)) return null;
  const addr = item?.address || {};
  const locality = addr.suburb || addr.neighbourhood || addr.village || addr.hamlet || '';
  const city = addr.city || addr.town || addr.county || addr.state_district || locality || item?.name || '';
  const state = addr.state || '';
  const postalCode = addr.postcode || '';
  const mainText = item?.name || locality || city || item?.display_name?.split(',')[0] || 'Selected Location';
  const secondaryText = [...new Set([locality, city, state, postalCode].filter((p) => p && p !== mainText))].join(', ');
  const description = item?.display_name || [mainText, secondaryText].filter(Boolean).join(', ');
  return {
    placeId: `osm:${lat.toFixed(6)},${lon.toFixed(6)}`,
    description,
    mainText,
    secondaryText,
    formattedAddress: description,
    locality: locality || mainText,
    city: city || mainText,
    state,
    country: addr.country || 'India',
    postalCode,
    latitude: lat,
    longitude: lon,
    geohash: encodeGeohash(lat, lon, 7),
  };
}

export async function GET(req: NextRequest) {
  const input = (req.nextUrl.searchParams.get('input') || '').trim();
  const placeId = (req.nextUrl.searchParams.get('placeId') || '').trim();

  if (placeId) {
    const preset = PRESET_PLACES.find((p) => p.placeId === placeId);
    if (preset) {
      return NextResponse.json({ provider: 'needora-presets', place: preset });
    }
    const cachedPlace = getCachedMapValue<any>(`place:${placeId}`);
    if (cachedPlace) {
      return NextResponse.json({ provider: 'photon-cache', place: cachedPlace });
    }
    if (placeId.startsWith('photon:') || placeId.startsWith('osm:') || placeId.startsWith('geohash:')) {
      let lat = NaN;
      let lon = NaN;
      if (placeId.startsWith('geohash:')) {
        const decoded = decodeGeohash(placeId.replace('geohash:', ''));
        if (decoded) {
          lat = decoded.latitude;
          lon = decoded.longitude;
        }
      } else {
        const [latStr, lonStr] = placeId.replace(/^(?:photon|osm):/, '').split(',');
        lat = Number(latStr);
        lon = Number(lonStr);
      }

      if (isValidCoordinatePair(lat, lon)) {
        const revRes = await fetch(
          `${MAP_CONFIG.nominatimBaseUrl}/reverse?format=json&addressdetails=1&lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lon))}`,
          { headers: { 'User-Agent': MAP_CONFIG.userAgent }, cache: 'no-store', signal: AbortSignal.timeout(5000) }
        ).catch(() => null);
        if (revRes?.ok) {
          const revJson = await revRes.json().catch(() => null);
          const resolved = formatNominatimPlace(revJson);
          if (resolved) {
            return NextResponse.json({ provider: 'nominatim-osm', place: resolved });
          }
        }
        return NextResponse.json({
          provider: 'osm-coords',
          place: {
            placeId,
            formattedAddress: `${lat.toFixed(5)}, ${lon.toFixed(5)}`,
            locality: '',
            city: '',
            state: '',
            country: 'India',
            postalCode: '',
            latitude: lat,
            longitude: lon,
            geohash: encodeGeohash(lat, lon, 7),
          },
        });
      }
    }
    return NextResponse.json({ error: 'Place not found' }, { status: 404 });
  }

  if (input.length < 2) {
    return NextResponse.json({ suggestions: PRESET_PLACES, provider: 'needora-presets' });
  }

  const cacheKey = `places:${input.toLowerCase()}`;
  const cached = getCachedMapValue<any[]>(cacheKey);
  if (cached) {
    return NextResponse.json({ suggestions: cached, provider: 'photon-cache' });
  }

  const presetMatches = PRESET_PLACES.filter(
    (p) =>
      p.description.toLowerCase().includes(input.toLowerCase()) ||
      p.mainText.toLowerCase().includes(input.toLowerCase())
  );

  try {
    const photonUrl = `${MAP_CONFIG.photonBaseUrl}/api/?q=${encodeURIComponent(input)}&limit=8&lat=16.5062&lon=80.6480&lang=en`;
    const res = await fetch(photonUrl, {
      headers: { 'User-Agent': MAP_CONFIG.userAgent },
      cache: 'no-store',
      signal: AbortSignal.timeout(6500),
    });
    if (res.ok) {
      const json = await res.json().catch(() => null);
      const features = Array.isArray(json?.features) ? json.features : [];
      const mapped = features.map(formatPhotonFeature).filter(Boolean) as any[];
      const indian = mapped.filter((s) => String(s.country || '').toLowerCase() === 'india');
      const photonSuggestions = indian.length > 0 ? indian : mapped;

      if (photonSuggestions.length > 0) {
        photonSuggestions.forEach((s: any) => {
          setCachedMapValue(`place:${s.placeId}`, s, 30 * 60 * 1000);
        });
        const combined = [...presetMatches, ...photonSuggestions].slice(0, 7);
        setCachedMapValue(cacheKey, combined, 15 * 60 * 1000);
        return NextResponse.json({ suggestions: combined, provider: 'photon' });
      }
    }
  } catch {
    // Fall back to Nominatim when Photon is unreachable
  }

  try {
    const nomUrl = `${MAP_CONFIG.nominatimBaseUrl}/search?format=json&addressdetails=1&limit=6&countrycodes=in&q=${encodeURIComponent(input)}`;
    const nomRes = await fetch(nomUrl, {
      headers: { 'User-Agent': MAP_CONFIG.userAgent, Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(6500),
    });
    if (nomRes.ok) {
      const nomJson = await nomRes.json().catch(() => null);
      const list = Array.isArray(nomJson) ? nomJson : [];
      const nomSuggestions = list.map(formatNominatimPlace).filter(Boolean) as any[];
      if (nomSuggestions.length > 0) {
        const combined = [...presetMatches, ...nomSuggestions].slice(0, 7);
        setCachedMapValue(cacheKey, combined, 15 * 60 * 1000);
        return NextResponse.json({ suggestions: combined, provider: 'nominatim-osm' });
      }
    }
  } catch {
    // Fall back to preset places if both OSM providers are unreachable
  }

  return NextResponse.json({
    suggestions: presetMatches,
    provider: 'needora-presets',
  });
}
