import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

interface GeoResult {
  formattedAddress: string;
  placeId: string;
  locality: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
  latitude: number | null;
  longitude: number | null;
}

function extractComponent(
  components: Array<{ long_name?: string; longText?: string; types?: string[] }>,
  types: string[]
): string {
  for (const t of types) {
    const match = components.find((c) => Array.isArray(c.types) && c.types.includes(t));
    if (match?.long_name) return match.long_name;
    if (match?.longText) return match.longText;
  }
  return '';
}

async function nominatimFallback(params: { lat: string | null; lng: string | null; address: string }): Promise<GeoResult[]> {
  try {
    const url =
      params.lat && params.lng
        ? `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&lat=${encodeURIComponent(params.lat)}&lon=${encodeURIComponent(params.lng)}`
        : `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=in&limit=5&q=${encodeURIComponent(params.address || 'Nidamanuru, Andhra Pradesh, India')}`;

    const res = await fetch(url, {
      headers: { 'User-Agent': 'NeedoraMarketplace/1.0 (https://needora-theta.vercel.app)' },
      cache: 'no-store',
    });
    if (!res.ok) return [];
    const data = await res.json();
    const list = Array.isArray(data) ? data : data ? [data] : [];
    return list
      .filter((r: any) => r && r.lat && r.lon)
      .slice(0, 5)
      .map((r: any) => {
        const addr = r.address || {};
        const city =
          addr.city ||
          addr.town ||
          addr.village ||
          addr.municipality ||
          addr.county ||
          'Nidamanuru';
        const locality = addr.suburb || addr.neighbourhood || addr.road || city;
        const rawState = String(addr.state || '');
        const state = rawState.toLowerCase().includes('telangana') ? 'Andhra Pradesh' : rawState || 'Andhra Pradesh';
        return {
          formattedAddress: r.display_name || `${locality}, ${city}, ${state}`,
          placeId: r.place_id ? String(r.place_id) : '',
          locality,
          city,
          state,
          country: addr.country || 'India',
          postalCode: addr.postcode || '',
          latitude: Number(r.lat),
          longitude: Number(r.lon),
        };
      });
  } catch {
    return [];
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const address = (searchParams.get('address') || searchParams.get('q') || '').trim();
  const lat = searchParams.get('lat');
  const lng = searchParams.get('lng');

  const key = (
    process.env.GOOGLE_MAPS_SERVER_KEY ||
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ||
    ''
  ).trim();

  if (key) {
    try {
      const queryParam =
        lat && lng
          ? `latlng=${encodeURIComponent(`${lat},${lng}`)}`
          : `address=${encodeURIComponent(address || 'Nidamanuru, Andhra Pradesh, India')}`;

      const res = await fetch(
        `https://maps.googleapis.com/maps/api/geocode/json?${queryParam}&key=${encodeURIComponent(key)}`,
        { cache: 'no-store' }
      );
      const json = await res.json();
      if (json.status === 'OK' && Array.isArray(json.results) && json.results.length > 0) {
        return NextResponse.json({
          configured: true,
          provider: 'google-geocode',
          status: json.status,
          results: json.results.slice(0, 5).map((r: any) => {
            const comps = r.address_components || [];
            return {
              formattedAddress: r.formatted_address,
              placeId: r.place_id || '',
              locality: extractComponent(comps, ['sublocality_level_1', 'sublocality', 'neighborhood']),
              city: extractComponent(comps, ['locality', 'administrative_area_level_2']),
              state: extractComponent(comps, ['administrative_area_level_1']),
              country: extractComponent(comps, ['country']) || 'India',
              postalCode: extractComponent(comps, ['postal_code']),
              latitude: r.geometry?.location?.lat ?? null,
              longitude: r.geometry?.location?.lng ?? null,
            };
          }),
        });
      }

      // If Geocoding API is disabled for this key, use Places Text Search for forward queries
      if (!lat && !lng && address) {
        const placesRes = await fetch('https://places.googleapis.com/v1/places:searchText', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': key,
            'X-Goog-FieldMask': 'places.id,places.formattedAddress,places.location,places.addressComponents,places.displayName',
          },
          body: JSON.stringify({
            textQuery: address.toLowerCase().includes('india') ? address : `${address}, India`,
            regionCode: 'IN',
            pageSize: 5,
          }),
          cache: 'no-store',
        });
        const placesJson = await placesRes.json();
        if (placesRes.ok && Array.isArray(placesJson.places) && placesJson.places.length > 0) {
          return NextResponse.json({
            configured: true,
            provider: 'google-places',
            status: 'OK',
            results: placesJson.places.map((p: any) => {
              const comps = p.addressComponents || [];
              return {
                formattedAddress: p.formattedAddress || p.displayName?.text || address,
                placeId: p.id || '',
                locality: extractComponent(comps, ['sublocality_level_1', 'sublocality', 'neighborhood']),
                city: extractComponent(comps, ['locality', 'administrative_area_level_2']),
                state: extractComponent(comps, ['administrative_area_level_1']),
                country: extractComponent(comps, ['country']) || 'India',
                postalCode: extractComponent(comps, ['postal_code']),
                latitude: p.location?.latitude ?? null,
                longitude: p.location?.longitude ?? null,
              };
            }),
          });
        }
      }
    } catch {
      // Fall through to Nominatim fallback cleanly
    }
  }

  const fallbackResults = await nominatimFallback({ lat, lng, address });
  if (fallbackResults.length > 0) {
    return NextResponse.json({
      configured: Boolean(key),
      provider: 'nominatim-fallback',
      status: 'OK',
      results: fallbackResults,
    });
  }

  const lower = address.toLowerCase();
  const localPresets: Array<{ match: string[]; result: GeoResult }> = [
    {
      match: ['ramavarapadu', 'ramavarappadu'],
      result: {
        formattedAddress: 'Ramavarapadu, Vijayawada, Andhra Pradesh 521108, India',
        placeId: 'preset-ramavarapadu',
        locality: 'Ramavarapadu',
        city: 'Ramavarapadu',
        state: 'Andhra Pradesh',
        country: 'India',
        postalCode: '521108',
        latitude: 16.5269,
        longitude: 80.6822,
      },
    },
    {
      match: ['vijayawada', 'benz', 'patamata', 'labbipet'],
      result: {
        formattedAddress: 'Vijayawada, Andhra Pradesh 520010, India',
        placeId: 'preset-vijayawada',
        locality: 'Vijayawada',
        city: 'Vijayawada',
        state: 'Andhra Pradesh',
        country: 'India',
        postalCode: '520010',
        latitude: 16.5062,
        longitude: 80.648,
      },
    },
    {
      match: ['nidamanuru', 'nidamuru', 'nidamarru'],
      result: {
        formattedAddress: 'Nidamanuru, Vijayawada, Andhra Pradesh 521104, India',
        placeId: 'preset-nidamanuru',
        locality: 'Nidamanuru',
        city: 'Nidamanuru',
        state: 'Andhra Pradesh',
        country: 'India',
        postalCode: '521104',
        latitude: 16.4326,
        longitude: 80.6542,
      },
    },
  ];
  const matched = localPresets.find((entry) => entry.match.some((m) => lower.includes(m)));
  const finalResults = matched ? [matched.result] : [];
  return NextResponse.json({
    configured: Boolean(key),
    provider: matched ? 'neighbourhood-preset' : 'nominatim-fallback',
    status: finalResults.length ? 'OK' : 'ZERO_RESULTS',
    results: finalResults,
  });
}
