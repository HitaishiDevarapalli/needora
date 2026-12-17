import { NextRequest, NextResponse } from 'next/server';
import { parseNearbySearch, readNearbyMerchants } from '../../../../../supabase/functions/_shared/directory';
import { readDirectoryEdge } from '@/lib/supabase/directory-edge';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { decodeGeohash, encodeGeohash } from '@/lib/maps/geohash';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const params = new URLSearchParams(request.nextUrl.searchParams);
  const geohashParam = params.get('geohash')?.trim();
  if (geohashParam && (!params.get('lat') || !params.get('lng'))) {
    const decoded = decodeGeohash(geohashParam);
    if (!decoded) {
      return NextResponse.json({ error: 'Invalid geohash parameter.', items: [] }, { status: 400 });
    }
    params.set('lat', String(decoded.latitude));
    params.set('lng', String(decoded.longitude));
  }

  const search = parseNearbySearch(params);
  if (!search) {
    return NextResponse.json({ error: 'Invalid nearby search parameters.', items: [] }, { status: 400 });
  }

  const edge = await readDirectoryEdge('nearby-merchants', 'items', params);
  if (edge) return NextResponse.json(edge);

  const database = getSupabaseServiceClient();
  if (!database) return NextResponse.json({ dbConnected: false, items: [] });

  const data = await readNearbyMerchants(database, search);
  if (!data) {
    return NextResponse.json({ dbConnected: true, error: 'Unable to load nearby merchants.', items: [] }, { status: 500 });
  }

  return NextResponse.json({
    ...data,
    origin: {
      ...data.origin,
      geohash: encodeGeohash(data.origin.lat, data.origin.lng, 7),
    },
    items: data.items.map((item: any) => ({
      ...item,
      geohash: encodeGeohash(Number(item.latitude), Number(item.longitude), 7),
    })),
  });
}
