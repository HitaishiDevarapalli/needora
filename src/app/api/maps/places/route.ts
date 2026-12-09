import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const LOCAL_PRESETS = [
  {
    placeId: 'preset-nidamanuru',
    description: 'Nidamanuru, Vijayawada, Andhra Pradesh, 521104',
    mainText: 'Nidamanuru',
    secondaryText: 'Vijayawada, Andhra Pradesh 521104',
    locality: 'Nidamanuru',
    city: 'Nidamanuru',
    state: 'Andhra Pradesh',
    postalCode: '521104',
    latitude: 16.4326,
    longitude: 80.6542,
  },
  {
    placeId: 'preset-vijayawada',
    description: 'Vijayawada, Andhra Pradesh, 520010',
    mainText: 'Vijayawada',
    secondaryText: 'Andhra Pradesh 520010',
    locality: 'Vijayawada',
    city: 'Vijayawada',
    state: 'Andhra Pradesh',
    postalCode: '520010',
    latitude: 16.5062,
    longitude: 80.648,
  },
  {
    placeId: 'preset-ramavarapadu',
    description: 'Ramavarapadu, Vijayawada, Andhra Pradesh, 521108',
    mainText: 'Ramavarapadu',
    secondaryText: 'Vijayawada, Andhra Pradesh 521108',
    locality: 'Ramavarapadu',
    city: 'Ramavarapadu',
    state: 'Andhra Pradesh',
    postalCode: '521108',
    latitude: 16.5269,
    longitude: 80.6822,
  },
  {
    placeId: 'preset-benz-circle',
    description: 'Benz Circle, Vijayawada, Andhra Pradesh, 520010',
    mainText: 'Benz Circle',
    secondaryText: 'Vijayawada, Andhra Pradesh 520010',
    locality: 'Benz Circle',
    city: 'Vijayawada',
    state: 'Andhra Pradesh',
    postalCode: '520010',
    latitude: 16.4971,
    longitude: 80.6531,
  },
  {
    placeId: 'preset-patamata',
    description: 'Patamata, Vijayawada, Andhra Pradesh, 520010',
    mainText: 'Patamata',
    secondaryText: 'Vijayawada, Andhra Pradesh 520010',
    locality: 'Patamata',
    city: 'Vijayawada',
    state: 'Andhra Pradesh',
    postalCode: '520010',
    latitude: 16.4958,
    longitude: 80.6656,
  },
  {
    placeId: 'preset-labbipet',
    description: 'Labbipet, MG Road, Vijayawada, Andhra Pradesh, 520010',
    mainText: 'Labbipet',
    secondaryText: 'MG Road, Vijayawada, Andhra Pradesh 520010',
    locality: 'Labbipet',
    city: 'Vijayawada',
    state: 'Andhra Pradesh',
    postalCode: '520010',
    latitude: 16.5023,
    longitude: 80.6422,
  },
];

function extractComponent(components: Array<{ longText?: string; types?: string[] }>, types: string[]): string {
  for (const t of types) {
    const hit = components.find((c) => Array.isArray(c.types) && c.types.includes(t));
    if (hit?.longText) return hit.longText;
  }
  return '';
}

export async function GET(req: NextRequest) {
  const key = (process.env.GOOGLE_MAPS_SERVER_KEY || process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '').trim();
  const placeId = req.nextUrl.searchParams.get('placeId');
  const query = (req.nextUrl.searchParams.get('input') || '').trim();

  if (placeId?.startsWith('preset-')) {
    const preset = LOCAL_PRESETS.find((p) => p.placeId === placeId);
    if (preset) {
      return NextResponse.json({
        configured: Boolean(key),
        place: {
          placeId: preset.placeId,
          formattedAddress: preset.description,
          locality: preset.locality,
          city: preset.city,
          state: preset.state,
          country: 'India',
          postalCode: preset.postalCode,
          latitude: preset.latitude,
          longitude: preset.longitude,
        },
      });
    }
  }

  if (placeId?.startsWith('osm-')) {
    try {
      const osmQuery = decodeURIComponent(placeId.slice(4));
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=1&q=${encodeURIComponent(osmQuery)}`,
        { headers: { 'User-Agent': 'NeedoraMarketplace/1.0' }, cache: 'no-store' }
      );
      const list = await res.json();
      const r = Array.isArray(list) ? list[0] : null;
      if (r) {
        const addr = r.address || {};
        return NextResponse.json({
          configured: Boolean(key),
          place: {
            placeId,
            formattedAddress: r.display_name || osmQuery,
            locality: addr.suburb || addr.neighbourhood || addr.road || '',
            city: addr.city || addr.town || addr.village || 'Nidamanuru',
            state: String(addr.state || '').toLowerCase().includes('telangana') ? 'Andhra Pradesh' : 'Andhra Pradesh',
            country: addr.country || 'India',
            postalCode: addr.postcode || '',
            latitude: Number(r.lat),
            longitude: Number(r.lon),
          },
        });
      }
    } catch {
      // fall through
    }
  }

  if (placeId && key) {
    try {
      const res = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`, {
        headers: {
          'X-Goog-Api-Key': key,
          'X-Goog-FieldMask': 'id,formattedAddress,location,addressComponents,displayName',
        },
        cache: 'no-store',
      });
      const json = await res.json();
      if (res.ok) {
        const comps = json.addressComponents || [];
        return NextResponse.json({
          configured: true,
          place: {
            placeId: json.id || placeId,
            formattedAddress: json.formattedAddress || json.displayName?.text || '',
            locality: extractComponent(comps, ['sublocality_level_1', 'sublocality', 'neighborhood']),
            city: extractComponent(comps, ['locality', 'administrative_area_level_2']),
            state: extractComponent(comps, ['administrative_area_level_1']),
            country: extractComponent(comps, ['country']) || 'India',
            postalCode: extractComponent(comps, ['postal_code']),
            latitude: json.location?.latitude ?? null,
            longitude: json.location?.longitude ?? null,
          },
        });
      }
    } catch {
      // fall through
    }
  }

  if (placeId) {
    return NextResponse.json({ error: 'Place details unavailable.' }, { status: 404 });
  }

  if (query.length < 2) {
    return NextResponse.json({ configured: Boolean(key), suggestions: [] });
  }

  if (key) {
    try {
      const res = await fetch('https://places.googleapis.com/v1/places:autocomplete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': key,
        },
        body: JSON.stringify({
          input: query,
          includedRegionCodes: ['IN'],
        }),
        cache: 'no-store',
      });
      const json = await res.json();
      if (res.ok && Array.isArray(json.suggestions)) {
        const suggestions = json.suggestions
          .filter((s: { placePrediction?: unknown }) => Boolean(s.placePrediction))
          .slice(0, 6)
          .map((s: { placePrediction: { placeId: string; text?: { text?: string }; structuredFormat?: { mainText?: { text?: string }; secondaryText?: { text?: string } } } }) => ({
            placeId: s.placePrediction.placeId,
            description: s.placePrediction.text?.text || '',
            mainText: s.placePrediction.structuredFormat?.mainText?.text || s.placePrediction.text?.text || '',
            secondaryText: s.placePrediction.structuredFormat?.secondaryText?.text || '',
          }));
        if (suggestions.length > 0) {
          return NextResponse.json({ configured: true, suggestions });
        }
      }
    } catch {
      // fall through to Nominatim / local presets
    }
  }

  // Fallback suggestions (Nominatim + curated AP/TS presets)
  const qLower = query.toLowerCase();
  const presetMatches = LOCAL_PRESETS.filter(
    (p) => p.description.toLowerCase().includes(qLower) || p.mainText.toLowerCase().includes(qLower)
  ).map((p) => ({
    placeId: p.placeId,
    description: p.description,
    mainText: p.mainText,
    secondaryText: p.secondaryText,
  }));

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=in&limit=5&q=${encodeURIComponent(query)}`,
      { headers: { 'User-Agent': 'NeedoraMarketplace/1.0' }, cache: 'no-store' }
    );
    const list = await res.json();
    const osmMatches = Array.isArray(list)
      ? list.map((r: any) => {
          const parts = String(r.display_name || '').split(',').map((s: string) => s.trim());
          return {
            placeId: `osm-${encodeURIComponent(r.display_name || query)}`,
            description: r.display_name || query,
            mainText: parts[0] || query,
            secondaryText: parts.slice(1, 4).join(', '),
          };
        })
      : [];
    const combined = [...presetMatches, ...osmMatches].slice(0, 6);
    return NextResponse.json({ configured: Boolean(key), suggestions: combined });
  } catch {
    return NextResponse.json({ configured: Boolean(key), suggestions: presetMatches.slice(0, 6) });
  }
}
