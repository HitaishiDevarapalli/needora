import { NextRequest, NextResponse } from 'next/server';
import { getServerGoogleMapsKey, isQuotaExceededPayload } from '@/lib/maps/config';

export const dynamic = 'force-dynamic';

const PRESET_PLACES = [
  {
    placeId: 'preset-nidamanuru',
    description: 'Nidamanuru, Vijayawada, Andhra Pradesh, 521104',
    mainText: 'Nidamanuru',
    secondaryText: 'Vijayawada, Andhra Pradesh',
    latitude: 16.5262,
    longitude: 80.7066,
    city: 'Nidamanuru',
    state: 'Andhra Pradesh',
    postalCode: '521104',
  },
  {
    placeId: 'preset-vijayawada',
    description: 'Vijayawada, Andhra Pradesh, India',
    mainText: 'Vijayawada',
    secondaryText: 'Andhra Pradesh, India',
    latitude: 16.5062,
    longitude: 80.648,
    city: 'Vijayawada',
    state: 'Andhra Pradesh',
    postalCode: '520001',
  },
  {
    placeId: 'preset-ramavarapadu',
    description: 'Ramavarapadu, Vijayawada, Andhra Pradesh, 521108',
    mainText: 'Ramavarapadu',
    secondaryText: 'Vijayawada, Andhra Pradesh',
    latitude: 16.5215,
    longitude: 80.6744,
    city: 'Ramavarapadu',
    state: 'Andhra Pradesh',
    postalCode: '521108',
  },
  {
    placeId: 'preset-benz-circle',
    description: 'Benz Circle, Vijayawada, Andhra Pradesh, 520010',
    mainText: 'Benz Circle',
    secondaryText: 'Vijayawada, Andhra Pradesh',
    latitude: 16.4971,
    longitude: 80.6562,
    city: 'Vijayawada',
    state: 'Andhra Pradesh',
    postalCode: '520010',
  },
  {
    placeId: 'preset-patamata',
    description: 'Patamata, Vijayawada, Andhra Pradesh, 520010',
    mainText: 'Patamata',
    secondaryText: 'Vijayawada, Andhra Pradesh',
    latitude: 16.4945,
    longitude: 80.6625,
    city: 'Vijayawada',
    state: 'Andhra Pradesh',
    postalCode: '520010',
  },
  {
    placeId: 'preset-poranki',
    description: 'Poranki, Vijayawada, Andhra Pradesh, 521137',
    mainText: 'Poranki',
    secondaryText: 'Vijayawada, Andhra Pradesh',
    latitude: 16.4801,
    longitude: 80.7037,
    city: 'Poranki',
    state: 'Andhra Pradesh',
    postalCode: '521137',
  },
  {
    placeId: 'preset-gannavaram',
    description: 'Gannavaram, Andhra Pradesh, 521101',
    mainText: 'Gannavaram',
    secondaryText: 'Krishna District, Andhra Pradesh',
    latitude: 16.5414,
    longitude: 80.805,
    city: 'Gannavaram',
    state: 'Andhra Pradesh',
    postalCode: '521101',
  },
];

function extractFromV1Components(components: any[] = []) {
  const find = (type: string) =>
    components.find((c) => Array.isArray(c.types) && c.types.includes(type))?.longText || '';
  return {
    locality:
      find('sublocality_level_1') ||
      find('sublocality') ||
      find('neighborhood') ||
      find('locality'),
    city: find('locality') || find('administrative_area_level_2') || 'Nidamanuru',
    state: find('administrative_area_level_1') || 'Andhra Pradesh',
    country: find('country') || 'India',
    postalCode: find('postal_code') || '',
  };
}

function extractFromLegacyComponents(components: any[] = []) {
  const find = (type: string) =>
    components.find((c) => Array.isArray(c.types) && c.types.includes(type))?.long_name || '';
  return {
    locality:
      find('sublocality_level_1') ||
      find('sublocality') ||
      find('neighborhood') ||
      find('locality'),
    city: find('locality') || find('administrative_area_level_2') || 'Nidamanuru',
    state: find('administrative_area_level_1') || 'Andhra Pradesh',
    country: find('country') || 'India',
    postalCode: find('postal_code') || '',
  };
}

export async function GET(req: NextRequest) {
  const input = req.nextUrl.searchParams.get('input')?.trim() || '';
  const placeId = req.nextUrl.searchParams.get('placeId')?.trim() || '';
  const key = getServerGoogleMapsKey();

  // 1. Place Details lookup
  if (placeId) {
    const preset = PRESET_PLACES.find((p) => p.placeId === placeId);
    if (preset) {
      return NextResponse.json({
        configured: Boolean(key),
        provider: 'preset',
        place: {
          placeId: preset.placeId,
          formattedAddress: preset.description,
          locality: preset.mainText,
          city: preset.city,
          state: preset.state,
          country: 'India',
          postalCode: preset.postalCode,
          latitude: preset.latitude,
          longitude: preset.longitude,
        },
      });
    }

    if (key) {
      try {
        // Try Places API (New) first
        const v1Res = await fetch(
          `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?languageCode=en`,
          {
            headers: {
              'X-Goog-Api-Key': key,
              'X-Goog-FieldMask': 'id,displayName,formattedAddress,location,addressComponents',
            },
            cache: 'no-store',
          }
        );
        const v1Json = await v1Res.json().catch(() => ({}));

        if (isQuotaExceededPayload(v1Res.status, v1Json)) {
          return NextResponse.json(
            {
              configured: true,
              error: {
                status: 'RESOURCE_EXHAUSTED',
                message: v1Json.error?.message || 'Google Places API quota exceeded.',
              },
            },
            { status: 429 }
          );
        }

        if (v1Res.ok && v1Json.location) {
          return NextResponse.json({
            configured: true,
            provider: 'google-places-v1',
            place: {
              placeId: v1Json.id || placeId,
              formattedAddress: v1Json.formattedAddress || v1Json.displayName?.text || '',
              latitude: v1Json.location.latitude,
              longitude: v1Json.location.longitude,
              ...extractFromV1Components(v1Json.addressComponents || []),
            },
          });
        }

        // Fallback to Legacy Place Details REST if enabled on key
        const legacyRes = await fetch(
          `https://maps.googleapis.com/maps/api/place/details/json?place_id=${encodeURIComponent(placeId)}&fields=place_id,formatted_address,geometry,address_component&language=en&key=${encodeURIComponent(key)}`,
          { cache: 'no-store' }
        );
        const legacyJson = await legacyRes.json().catch(() => ({}));
        if (isQuotaExceededPayload(legacyRes.status, legacyJson)) {
          return NextResponse.json(
            {
              configured: true,
              error: {
                status: 'RESOURCE_EXHAUSTED',
                message: legacyJson.error_message || 'Google Places API quota exceeded.',
              },
            },
            { status: 429 }
          );
        }
        if (legacyRes.ok && legacyJson.status === 'OK' && legacyJson.result) {
          const r = legacyJson.result;
          return NextResponse.json({
            configured: true,
            provider: 'google-places',
            place: {
              placeId: r.place_id,
              formattedAddress: r.formatted_address,
              latitude: r.geometry?.location?.lat,
              longitude: r.geometry?.location?.lng,
              ...extractFromLegacyComponents(r.address_components),
            },
          });
        }
      } catch {
        // fall through to geocode fallback
      }
    }

    return NextResponse.json({ error: 'Place details not found' }, { status: 404 });
  }

  // 2. Autocomplete predictions
  if (!input) {
    return NextResponse.json({
      configured: Boolean(key),
      provider: 'preset',
      suggestions: PRESET_PLACES,
    });
  }

  if (key) {
    try {
      // Places API (New) Autocomplete
      const v1Res = await fetch('https://places.googleapis.com/v1/places:autocomplete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': key,
        },
        body: JSON.stringify({
          input,
          includedRegionCodes: ['in'],
          languageCode: 'en',
          locationBias: {
            circle: {
              center: { latitude: 16.515, longitude: 80.68 },
              radius: 45000,
            },
          },
        }),
        cache: 'no-store',
      });
      const v1Json = await v1Res.json().catch(() => ({}));

      if (isQuotaExceededPayload(v1Res.status, v1Json)) {
        return NextResponse.json(
          {
            configured: true,
            error: {
              status: 'RESOURCE_EXHAUSTED',
              message: v1Json.error?.message || 'Google Places Autocomplete quota exceeded.',
            },
            suggestions: [],
          },
          { status: 429 }
        );
      }

      if (v1Res.ok && Array.isArray(v1Json.suggestions) && v1Json.suggestions.length > 0) {
        const suggestions = v1Json.suggestions
          .map((item: any) => item.placePrediction)
          .filter(Boolean)
          .slice(0, 6)
          .map((p: any) => ({
            placeId: p.placeId,
            description: p.text?.text || '',
            mainText: p.structuredFormat?.mainText?.text || p.text?.text || '',
            secondaryText: p.structuredFormat?.secondaryText?.text || '',
          }));
        if (suggestions.length > 0) {
          return NextResponse.json({
            configured: true,
            provider: 'google-places-v1',
            suggestions,
          });
        }
      }

      // Fallback to Legacy Places Autocomplete REST
      const url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(input)}&components=country:in&language=en&key=${encodeURIComponent(key)}`;
      const res = await fetch(url, { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));

      if (isQuotaExceededPayload(res.status, json)) {
        return NextResponse.json(
          {
            configured: true,
            error: {
              status: 'RESOURCE_EXHAUSTED',
              message: json.error_message || 'Google Places Autocomplete quota exceeded.',
            },
            suggestions: [],
          },
          { status: 429 }
        );
      }

      if (res.ok && json.status === 'OK' && Array.isArray(json.predictions)) {
        const suggestions = json.predictions.slice(0, 6).map((p: any) => ({
          placeId: p.place_id,
          description: p.description,
          mainText: p.structured_formatting?.main_text || p.description,
          secondaryText: p.structured_formatting?.secondary_text || '',
        }));
        return NextResponse.json({
          configured: true,
          provider: 'google-places',
          suggestions,
        });
      }
    } catch {
      // fall through to local matches
    }
  }

  const lower = input.toLowerCase();
  const filtered = PRESET_PLACES.filter((p) => p.description.toLowerCase().includes(lower));
  return NextResponse.json({
    configured: Boolean(key),
    provider: 'preset-fallback',
    suggestions: filtered.length > 0 ? filtered : PRESET_PLACES,
  });
}
