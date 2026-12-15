import { NextRequest, NextResponse } from 'next/server';
import { getServerGoogleMapsKey, isQuotaExceededPayload } from '@/lib/maps/config';

export const dynamic = 'force-dynamic';

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const originLat = Number(body.originLat);
    const originLng = Number(body.originLng);
    const destLat = Number(body.destLat);
    const destLng = Number(body.destLng);
    const travelMode = String(body.travelMode || 'DRIVE').toUpperCase();

    if (![originLat, originLng, destLat, destLng].every(Number.isFinite)) {
      return NextResponse.json({ error: 'Invalid origin/destination coordinates' }, { status: 400 });
    }

    const key = getServerGoogleMapsKey();

    if (key) {
      const routesRes = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': key,
          'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline',
        },
        body: JSON.stringify({
          origin: { location: { latLng: { latitude: originLat, longitude: originLng } } },
          destination: { location: { latLng: { latitude: destLat, longitude: destLng } } },
          travelMode,
          routingPreference: travelMode === 'DRIVE' ? 'TRAFFIC_AWARE' : undefined,
        }),
        cache: 'no-store',
      });

      const routesJson = await routesRes.json().catch(() => ({}));

      if (isQuotaExceededPayload(routesRes.status, routesJson)) {
        return NextResponse.json(
          {
            configured: true,
            error: {
              status: 'RESOURCE_EXHAUSTED',
              message: routesJson.error?.message || 'Google Routes API quota exceeded.',
            },
          },
          { status: 429 }
        );
      }

      if (routesRes.ok && Array.isArray(routesJson?.routes) && routesJson.routes.length > 0) {
        const route = routesJson.routes[0];
        const meters = Number(route.distanceMeters || 0);
        const seconds = Number(String(route.duration || '0s').replace('s', '')) || 0;
        return NextResponse.json({
          provider: 'google-routes-v2',
          distanceMeters: meters,
          distanceText: meters >= 1000 ? `${(meters / 1000).toFixed(1)} km` : `${meters} m`,
          durationSeconds: seconds,
          durationText: `${Math.max(1, Math.round(seconds / 60))} mins`,
          encodedPolyline: route.polyline?.encodedPolyline || null,
        });
      }
    }

    // Distance/ETA fallback when Routes API is unavailable
    const km = haversineKm(originLat, originLng, destLat, destLng);
    const roadKm = Math.max(0.2, km * 1.28);
    const speedKmh = travelMode === 'WALK' ? 4.8 : travelMode === 'TWO_WHEELER' ? 28 : 24;
    const mins = Math.max(2, Math.round((roadKm / speedKmh) * 60));

    return NextResponse.json({
      provider: 'haversine-estimate',
      distanceMeters: Math.round(roadKm * 1000),
      distanceText: `${roadKm.toFixed(1)} km`,
      durationSeconds: mins * 60,
      durationText: `${mins} mins`,
      encodedPolyline: null,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Route calculation failed' }, { status: 500 });
  }
}
