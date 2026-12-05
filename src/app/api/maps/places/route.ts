import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

function extractComponents(addressComponents: any[]) {
  const get = (...types: string[]) =>
    addressComponents?.find((c) => Array.isArray(c.types) && types.some((t) => c.types.includes(t)))?.longText || '';

  const streetNumber = get('street_number');
  const route = get('route');
  const sublocality = get('sublocality_level_1', 'sublocality', 'neighborhood', 'sublocality_level_2');
  const city = get('locality', 'administrative_area_level_3', 'administrative_area_level_2');
  const state = get('administrative_area_level_1');
  const country = get('country') || 'India';
  const postalCode = get('postal_code');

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
 * Google Places API (New): Autocomplete predictions
 * POST { input, sessionToken?, latitude?, longitude? }
 */
export async function POST(req: NextRequest) {
  const key = process.env.GOOGLE_MAPS_SERVER_KEY || process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  if (!key) {
    return NextResponse.json({ configured: false, error: 'Google Maps API key not configured.', suggestions: [] }, { status: 503 });
  }

  let body: { input?: string; sessionToken?: string; latitude?: number; longitude?: number } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request.' }, { status: 400 });
  }

  const input = (body.input || '').trim();
  if (input.length < 2) {
    return NextResponse.json({ configured: true, suggestions: [] });
  }

  const payload: Record<string, unknown> = {
    input,
    includedRegionCodes: ['in'],
    languageCode: 'en',
  };

  if (body.sessionToken) {
    payload.sessionToken = body.sessionToken;
  }

  if (typeof body.latitude === 'number' && typeof body.longitude === 'number') {
    payload.locationBias = {
      circle: {
        center: { latitude: body.latitude, longitude: body.longitude },
        radius: 50000,
      },
    };
  }

  try {
    const res = await fetch('https://places.googleapis.com/v1/places:autocomplete', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': key,
      },
      body: JSON.stringify(payload),
      cache: 'no-store',
    });

    const json = await res.json();
    if (!res.ok) {
      return NextResponse.json(
        { configured: true, error: json?.error?.message || 'Places Autocomplete error', suggestions: [] },
        { status: res.status }
      );
    }

    const suggestions = (json.suggestions || [])
      .map((s: any) => s.placePrediction)
      .filter(Boolean)
      .slice(0, 6)
      .map((p: any) => ({
        placeId: p.placeId,
        description: p.text?.text || '',
        mainText: p.structuredFormat?.mainText?.text || p.text?.text || '',
        secondaryText: p.structuredFormat?.secondaryText?.text || '',
      }));

    return NextResponse.json({ configured: true, suggestions });
  } catch (err) {
    console.error('Places Autocomplete (New) error:', err);
    return NextResponse.json({ error: 'Places autocomplete lookup failed.', suggestions: [] }, { status: 500 });
  }
}

/**
 * Google Places API (New): Place Details by placeId
 * GET ?placeId=...&sessionToken=...
 */
export async function GET(req: NextRequest) {
  const key = process.env.GOOGLE_MAPS_SERVER_KEY || process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  if (!key) {
    return NextResponse.json({ configured: false, error: 'Google Maps API key not configured.' }, { status: 503 });
  }

  const placeId = (req.nextUrl.searchParams.get('placeId') || '').trim();
  const sessionToken = (req.nextUrl.searchParams.get('sessionToken') || '').trim();
  if (!placeId) {
    return NextResponse.json({ error: 'placeId is required.' }, { status: 400 });
  }

  const url = new URL(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`);
  if (sessionToken) url.searchParams.set('sessionToken', sessionToken);

  try {
    const res = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'X-Goog-Api-Key': key,
        'X-Goog-FieldMask': 'id,displayName,formattedAddress,location,addressComponents',
      },
      cache: 'no-store',
    });
    const json = await res.json();
    if (!res.ok) {
      return NextResponse.json(
        { configured: true, error: json?.error?.message || 'Unable to fetch place details.' },
        { status: res.status }
      );
    }

    const parsed = extractComponents(json.addressComponents || []);
    return NextResponse.json({
      configured: true,
      place: {
        placeId: json.id || placeId,
        displayName: json.displayName?.text || '',
        formattedAddress: json.formattedAddress || '',
        latitude: json.location?.latitude ?? null,
        longitude: json.location?.longitude ?? null,
        ...parsed,
      },
    });
  } catch (err) {
    console.error('Places Details (New) error:', err);
    return NextResponse.json({ error: 'Place details lookup failed.' }, { status: 500 });
  }
}
