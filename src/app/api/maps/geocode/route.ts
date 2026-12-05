import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

interface ParsedAddressComponents {
  streetAddress: string;
  locality: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
}

function parseAddressComponents(components: any[]): ParsedAddressComponents {
  const find = (...types: string[]) =>
    components?.find((c) => Array.isArray(c.types) && types.some((t) => c.types.includes(t)))?.long_name || '';

  const streetNumber = find('street_number');
  const route = find('route');
  const sublocality =
    find('sublocality_level_1', 'sublocality', 'neighborhood') ||
    find('sublocality_level_2');
  const city =
    find('locality') ||
    find('administrative_area_level_3') ||
    find('administrative_area_level_2');
  const state = find('administrative_area_level_1');
  const country = find('country') || 'India';
  const postalCode = find('postal_code');

  return {
    streetAddress: [streetNumber, route, sublocality].filter(Boolean).join(', '),
    locality: sublocality || city,
    city,
    state,
    country,
    postalCode,
  };
}

/**
 * Server-side Google Maps Geocoding & Reverse Geocoding proxy.
 * Uses GOOGLE_MAPS_SERVER_KEY (or NEXT_PUBLIC_GOOGLE_MAPS_API_KEY) securely server-side.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const address = (searchParams.get('address') || '').trim();
  const latRaw = searchParams.get('lat');
  const lngRaw = searchParams.get('lng');

  const key = process.env.GOOGLE_MAPS_SERVER_KEY || process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  if (!key) {
    return NextResponse.json(
      {
        configured: false,
        error: 'Google Maps API key is not configured.',
        results: [],
      },
      { status: 503 }
    );
  }

  let queryParam = '';
  if (latRaw !== null && lngRaw !== null) {
    const lat = Number(latRaw);
    const lng = Number(lngRaw);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return NextResponse.json({ error: 'Invalid latitude or longitude coordinates.' }, { status: 400 });
    }
    queryParam = `latlng=${encodeURIComponent(`${lat},${lng}`)}`;
  } else if (address) {
    queryParam = `address=${encodeURIComponent(address)}&region=in`;
  } else {
    return NextResponse.json({ error: 'Provide either address or lat & lng parameters.' }, { status: 400 });
  }

  try {
    const res = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?${queryParam}&key=${encodeURIComponent(key)}`,
      { cache: 'no-store' }
    );
    const json = await res.json();

    if (json.status !== 'OK' && json.status !== 'ZERO_RESULTS') {
      return NextResponse.json(
        {
          configured: true,
          status: json.status,
          error: json.error_message || `Geocoding failed with status: ${json.status}`,
          results: [],
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      configured: true,
      status: json.status,
      results: (json.results || []).slice(0, 5).map((r: any) => {
        const parsed = parseAddressComponents(r.address_components || []);
        return {
          placeId: r.place_id || '',
          formattedAddress: r.formatted_address || '',
          latitude: r.geometry?.location?.lat ?? null,
          longitude: r.geometry?.location?.lng ?? null,
          ...parsed,
        };
      }),
    });
  } catch (err) {
    console.error('Google Geocoding API error:', err);
    return NextResponse.json({ error: 'Geocoding request failed.' }, { status: 500 });
  }
}
