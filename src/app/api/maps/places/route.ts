import { NextRequest, NextResponse } from 'next/server';
import { MAP_CONFIG, getCachedMapValue, setCachedMapValue } from '@/lib/maps/config';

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
    city: 'Gannavaram',
    state: 'Andhra Pradesh',
    country: 'India',
    postalCode: '521101',
  },
];

function formatPhotonFeature(feature: any) {
  const props = feature?.properties || {};
  const coords = feature?.geometry?.coordinates || [80.648, 16.5062];
  const lon = Number(coords[0]);
  const lat = Number(coords[1]);
  const mainText =
    props.name || props.street || props.district || props.locality || props.city || 'Selected Location';
  const city = props.city || props.town || props.county || props.state_district || 'Nidamanuru';
  const state = props.state || 'Andhra Pradesh';
  const country = props.country || 'India';
  const postalCode = props.postcode || '';
  const secondaryParts = [props.district || props.locality, city, state, postalCode].filter(Boolean);
  const secondaryText = [...new Set(secondaryParts)].join(', ');
  const description = [mainText, secondaryText].filter(Boolean).join(', ');
  const placeId = `photon:${lat.toFixed(6)},${lon.toFixed(6)}`;

  return {
    placeId,
    description,
    mainText,
    secondaryText,
    formattedAddress: description,
    locality: props.district || props.locality || props.suburb || mainText,
    city,
    state,
    country,
    postalCode,
    latitude: lat,
    longitude: lon,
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
    if (placeId.startsWith('photon:')) {
      const [latStr, lonStr] = placeId.replace('photon:', '').split(',');
      const lat = Number(latStr);
      const lon = Number(lonStr);
      if (Number.isFinite(lat) && Number.isFinite(lon)) {
        return NextResponse.json({
          provider: 'photon-coords',
          place: {
            placeId,
            formattedAddress: `${lat.toFixed(5)}, ${lon.toFixed(5)}`,
            locality: '',
            city: 'Nidamanuru',
            state: 'Andhra Pradesh',
            country: 'India',
            postalCode: '',
            latitude: lat,
            longitude: lon,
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
    const photonUrl = `${MAP_CONFIG.photonBaseUrl}/api/?q=${encodeURIComponent(input)}&limit=6&lat=16.5062&lon=80.6480&lang=en`;
    const res = await fetch(photonUrl, {
      headers: { 'User-Agent': MAP_CONFIG.userAgent },
      cache: 'no-store',
    });
    if (res.ok) {
      const json = await res.json();
      const features = Array.isArray(json?.features) ? json.features : [];
      const photonSuggestions = features.map(formatPhotonFeature);
      photonSuggestions.forEach((s: any) => {
        setCachedMapValue(`place:${s.placeId}`, s, 30 * 60 * 1000);
      });
      const combined = [...presetMatches, ...photonSuggestions].slice(0, 7);
      setCachedMapValue(cacheKey, combined, 15 * 60 * 1000);
      return NextResponse.json({ suggestions: combined, provider: 'photon' });
    }
  } catch {
    // Fall back to preset places when Photon is unreachable
  }

  return NextResponse.json({
    suggestions: presetMatches.length > 0 ? presetMatches : PRESET_PLACES.slice(0, 5),
    provider: 'needora-presets',
  });
}
