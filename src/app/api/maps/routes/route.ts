import { NextRequest, NextResponse } from 'next/server';
import { MAP_CONFIG, getCachedMapValue, setCachedMapValue } from '@/lib/maps/config';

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

    const osrmProfile =
      travelMode === 'WALK' ? 'foot' : travelMode === 'TWO_WHEELER' ? 'bike' : 'driving';

    const cacheKey = `osrm:${osrmProfile}:${originLat.toFixed(4)},${originLng.toFixed(4)}->${destLat.toFixed(4)},${destLng.toFixed(4)}`;
    const cached = getCachedMapValue<any>(cacheKey);
    if (cached) {
      return NextResponse.json({ ...cached, cached: true });
    }

    try {
      const osrmUrl = `${MAP_CONFIG.osrmBaseUrl}/route/v1/${osrmProfile}/${originLng},${originLat};${destLng},${destLat}?overview=full&geometries=geojson&steps=true`;
      const osrmRes = await fetch(osrmUrl, {
        headers: { 'User-Agent': MAP_CONFIG.userAgent },
        cache: 'no-store',
      });
      if (osrmRes.ok) {
        const osrmJson = await osrmRes.json();
        const route = osrmJson?.routes?.[0];
        if (route) {
          const meters = Math.round(Number(route.distance || 0));
          const seconds = Math.round(Number(route.duration || 0));
          const rawCoords: [number, number][] = Array.isArray(route.geometry?.coordinates)
            ? route.geometry.coordinates
            : [];
          const coordinates: [number, number][] = rawCoords.map(([lon, lat]) => [lat, lon]);
          const rawSteps = Array.isArray(route.legs?.[0]?.steps) ? route.legs[0].steps : [];
          const steps = rawSteps.slice(0, 12).map((s: any) => ({
            instruction:
              [s.maneuver?.type, s.maneuver?.modifier, s.name ? `onto ${s.name}` : '']
                .filter(Boolean)
                .join(' ')
                .replace(/\b\w/g, (c: string) => c.toUpperCase()) || 'Continue',
            distanceText:
              Number(s.distance) >= 1000
                ? `${(Number(s.distance) / 1000).toFixed(1)} km`
                : `${Math.round(Number(s.distance || 0))} m`,
          }));

          const payload = {
            provider: 'osrm',
            distanceMeters: meters,
            distanceText: meters >= 1000 ? `${(meters / 1000).toFixed(1)} km` : `${meters} m`,
            durationSeconds: seconds,
            durationText: `${Math.max(1, Math.round(seconds / 60))} mins`,
            coordinates,
            steps,
          };
          setCachedMapValue(cacheKey, payload, 10 * 60 * 1000);
          return NextResponse.json(payload);
        }
      }
    } catch {
      // Fall back to Haversine estimate if OSRM is unreachable
    }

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
      coordinates: [
        [originLat, originLng],
        [destLat, destLng],
      ],
      steps: [],
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Route calculation failed' }, { status: 500 });
  }
}
