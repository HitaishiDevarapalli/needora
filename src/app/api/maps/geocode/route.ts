import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

function extractComponent(components: Array<{ long_name: string; short_name: string; types: string[] }>, types: string[]): string {
  for (const t of types) {
    const match = components.find((c) => Array.isArray(c.types) && c.types.includes(t));
    if (match?.long_name) return match.long_name;
  }
  return '';
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const address = (searchParams.get('address') || '').trim();
  const lat = searchParams.get('lat');
  const lng = searchParams.get('lng');

  const key = (process.env.GOOGLE_MAPS_SERVER_KEY || process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '').trim();
  if (!key) {
    return NextResponse.json({
      configured: false,
      message: 'Google Maps API key is not configured on the server yet.',
      results: [],
    });
  }

  try {
    const queryParam =
      lat && lng
        ? `latlng=${encodeURIComponent(`${lat},${lng}`)}`
        : `address=${encodeURIComponent(address || 'Vijayawada, India')}`;

    const res = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?${queryParam}&key=${encodeURIComponent(key)}`,
      { cache: 'no-store' }
    );
    const json = await res.json();
    return NextResponse.json({
      configured: true,
      status: json.status,
      results: (json.results || []).slice(0, 5).map((r: {
        formatted_address: string;
        place_id?: string;
        geometry?: { location?: { lat?: number; lng?: number } };
        address_components?: Array<{ long_name: string; short_name: string; types: string[] }>;
      }) => {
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
  } catch {
    return NextResponse.json({ error: 'Geocoding lookup failed.' }, { status: 500 });
  }
}
