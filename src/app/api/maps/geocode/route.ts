import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Server-side Google Maps Geocoding proxy.
 * Uses GOOGLE_MAPS_SERVER_KEY (never exposed to browser) when configured.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const address = (searchParams.get('address') || '').trim();
  const lat = searchParams.get('lat');
  const lng = searchParams.get('lng');

  const key = process.env.GOOGLE_MAPS_SERVER_KEY || process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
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
      results: (json.results || []).slice(0, 5).map((r: any) => ({
        formattedAddress: r.formatted_address,
        latitude: r.geometry?.location?.lat ?? null,
        longitude: r.geometry?.location?.lng ?? null,
      })),
    });
  } catch {
    return NextResponse.json({ error: 'Geocoding lookup failed.' }, { status: 500 });
  }
}
