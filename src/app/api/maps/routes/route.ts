import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Official Google Routes API v2 Proxy (computeRoutes).
 */
export async function POST(req: NextRequest) {
  const key = (process.env.GOOGLE_MAPS_SERVER_KEY || process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '').trim();
  if (!key) {
    return NextResponse.json({ configured: false, error: 'Google Maps API key not configured.' }, { status: 503 });
  }

  let body: { originLat?: number; originLng?: number; destLat?: number; destLng?: number; travelMode?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request.' }, { status: 400 });
  }

  const { originLat, originLng, destLat, destLng, travelMode = 'DRIVE' } = body;
  if (
    !Number.isFinite(originLat) ||
    !Number.isFinite(originLng) ||
    !Number.isFinite(destLat) ||
    !Number.isFinite(destLng)
  ) {
    return NextResponse.json({ error: 'Valid origin and destination coordinates are required.' }, { status: 400 });
  }

  try {
    const res = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': key,
        'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters',
      },
      body: JSON.stringify({
        origin: { location: { latLng: { latitude: originLat, longitude: originLng } } },
        destination: { location: { latLng: { latitude: destLat, longitude: destLng } } },
        travelMode,
        routingPreference: travelMode === 'DRIVE' ? 'TRAFFIC_AWARE' : undefined,
      }),
      cache: 'no-store',
    });
    const json = await res.json();
    const route = json?.routes?.[0];
    if (!res.ok || !route) {
      return NextResponse.json(
        { error: json?.error?.message || 'Unable to compute route.' },
        { status: res.ok ? 404 : res.status }
      );
    }

    const distanceMeters = Number(route.distanceMeters || 0);
    const durationSec = Number(String(route.duration || '0s').replace('s', ''));
    return NextResponse.json({
      configured: true,
      distanceMeters,
      distanceKm: Math.round((distanceMeters / 1000) * 10) / 10,
      durationSeconds: durationSec,
      durationMinutes: Math.max(1, Math.round(durationSec / 60)),
    });
  } catch {
    return NextResponse.json({ error: 'Routes API call failed.' }, { status: 500 });
  }
}
