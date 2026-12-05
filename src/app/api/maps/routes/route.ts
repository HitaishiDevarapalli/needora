import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

function formatDuration(secondsTotal: number): string {
  if (!Number.isFinite(secondsTotal) || secondsTotal <= 0) return '1 min';
  const mins = Math.round(secondsTotal / 60);
  if (mins < 60) return `${Math.max(1, mins)} min`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hrs} hr ${rem} min` : `${hrs} hr`;
}

function formatDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters < 0) return '0 m';
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

/**
 * Google Routes API v2 Proxy (Replaces legacy DirectionsService / DistanceMatrixService).
 * POST { originLat, originLng, destLat, destLng, travelMode: 'DRIVE' | 'WALK' }
 */
export async function POST(req: NextRequest) {
  const key = process.env.GOOGLE_MAPS_SERVER_KEY || process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  if (!key) {
    return NextResponse.json(
      { configured: false, error: 'Google Maps API key is not configured for Routes API.' },
      { status: 503 }
    );
  }

  let body: {
    originLat?: number;
    originLng?: number;
    destLat?: number;
    destLng?: number;
    travelMode?: 'DRIVE' | 'WALK';
  } = {};

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request.' }, { status: 400 });
  }

  const originLat = Number(body.originLat);
  const originLng = Number(body.originLng);
  const destLat = Number(body.destLat);
  const destLng = Number(body.destLng);
  const travelMode = body.travelMode === 'WALK' ? 'WALK' : 'DRIVE';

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
        'X-Goog-FieldMask':
          'routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline,routes.legs.steps.navigationInstruction,routes.legs.distanceMeters,routes.legs.duration',
      },
      body: JSON.stringify({
        origin: {
          location: { latLng: { latitude: originLat, longitude: originLng } },
        },
        destination: {
          location: { latLng: { latitude: destLat, longitude: destLng } },
        },
        travelMode,
        routingPreference: travelMode === 'DRIVE' ? 'TRAFFIC_AWARE' : undefined,
        computeAlternativeRoutes: false,
        units: 'METRIC',
      }),
      cache: 'no-store',
    });

    const json = await res.json();
    if (!res.ok) {
      return NextResponse.json(
        { configured: true, error: json?.error?.message || 'Google Routes API failed.' },
        { status: res.status }
      );
    }

    const route = json.routes?.[0];
    if (!route) {
      return NextResponse.json(
        { configured: true, error: 'No drivable or walkable route found between these points.' },
        { status: 404 }
      );
    }

    const durationSec = Number(String(route.duration || '0s').replace('s', '')) || 0;
    const distanceMeters = Number(route.distanceMeters || 0);
    const steps = (route.legs?.[0]?.steps || [])
      .slice(0, 8)
      .map((s: any) => s.navigationInstruction?.instructions)
      .filter(Boolean);

    return NextResponse.json({
      configured: true,
      travelMode,
      distanceMeters,
      distanceText: formatDistance(distanceMeters),
      durationSeconds: durationSec,
      durationText: formatDuration(durationSec),
      encodedPolyline: route.polyline?.encodedPolyline || '',
      steps,
    });
  } catch (err) {
    console.error('Google Routes API v2 error:', err);
    return NextResponse.json({ error: 'Unable to compute route.' }, { status: 500 });
  }
}
