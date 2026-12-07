import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

function extractComponent(components: Array<{ longText?: string; types?: string[] }>, types: string[]): string {
  for (const t of types) {
    const hit = components.find((c) => Array.isArray(c.types) && c.types.includes(t));
    if (hit?.longText) return hit.longText;
  }
  return '';
}

/**
 * Places API (New) Autocomplete & Place Details Proxy.
 */
export async function GET(req: NextRequest) {
  const key = (process.env.GOOGLE_MAPS_SERVER_KEY || process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '').trim();
  if (!key) {
    return NextResponse.json({ configured: false, suggestions: [], error: 'Google Maps API key not configured.' });
  }

  const placeId = req.nextUrl.searchParams.get('placeId');
  const query = (req.nextUrl.searchParams.get('input') || '').trim();

  if (placeId) {
    try {
      const res = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`, {
        headers: {
          'X-Goog-Api-Key': key,
          'X-Goog-FieldMask': 'id,formattedAddress,location,addressComponents,displayName',
        },
        cache: 'no-store',
      });
      const json = await res.json();
      if (!res.ok) {
        return NextResponse.json({ error: json?.error?.message || 'Place lookup failed.' }, { status: res.status });
      }
      const comps = json.addressComponents || [];
      return NextResponse.json({
        configured: true,
        place: {
          placeId: json.id || placeId,
          formattedAddress: json.formattedAddress || json.displayName?.text || '',
          locality: extractComponent(comps, ['sublocality_level_1', 'sublocality', 'neighborhood']),
          city: extractComponent(comps, ['locality', 'administrative_area_level_2']),
          state: extractComponent(comps, ['administrative_area_level_1']),
          country: extractComponent(comps, ['country']) || 'India',
          postalCode: extractComponent(comps, ['postal_code']),
          latitude: json.location?.latitude ?? null,
          longitude: json.location?.longitude ?? null,
        },
      });
    } catch {
      return NextResponse.json({ error: 'Place details request failed.' }, { status: 500 });
    }
  }

  if (query.length < 2) {
    return NextResponse.json({ configured: true, suggestions: [] });
  }

  try {
    const res = await fetch('https://places.googleapis.com/v1/places:autocomplete', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': key,
      },
      body: JSON.stringify({
        input: query,
        includedRegionCodes: ['IN'],
      }),
      cache: 'no-store',
    });
    const json = await res.json();
    if (!res.ok) {
      return NextResponse.json({ error: json?.error?.message || 'Autocomplete failed.', suggestions: [] }, { status: res.status });
    }
    const suggestions = Array.isArray(json.suggestions)
      ? json.suggestions
          .filter((s: { placePrediction?: unknown }) => Boolean(s.placePrediction))
          .slice(0, 6)
          .map((s: { placePrediction: { placeId: string; text?: { text?: string }; structuredFormat?: { mainText?: { text?: string }; secondaryText?: { text?: string } } } }) => ({
            placeId: s.placePrediction.placeId,
            description: s.placePrediction.text?.text || '',
            mainText: s.placePrediction.structuredFormat?.mainText?.text || s.placePrediction.text?.text || '',
            secondaryText: s.placePrediction.structuredFormat?.secondaryText?.text || '',
          }))
      : [];
    return NextResponse.json({ configured: true, suggestions });
  } catch {
    return NextResponse.json({ error: 'Places autocomplete request failed.', suggestions: [] }, { status: 500 });
  }
}
