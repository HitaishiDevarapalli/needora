import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';

export const dynamic = 'force-dynamic';

/**
 * Authenticated Customer Saved Location Endpoint backed by public.customer_addresses.
 */
export async function GET() {
  const session = getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ authenticated: false, location: null });
  }

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ authenticated: true, dbConnected: false, location: null });
  }

  const { data } = await supabase
    .from('customer_addresses')
    .select('id, label, address_line, locality, city, state, country, pincode, latitude, longitude, accuracy_meters, updated_at')
    .eq('customer_id', session.userId)
    .order('is_default', { ascending: false })
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  return NextResponse.json({
    authenticated: true,
    dbConnected: true,
    location: data
      ? {
          formattedAddress: data.address_line,
          locality: data.locality,
          city: data.city,
          state: data.state,
          country: data.country || 'India',
          postalCode: data.pincode,
          latitude: data.latitude,
          longitude: data.longitude,
          accuracyMeters: data.accuracy_meters ? Number(data.accuracy_meters) : undefined,
        }
      : null,
  });
}

export async function POST(req: NextRequest) {
  const session = getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required to save location to profile.' }, { status: 401 });
  }

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  let body: Record<string, unknown> = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request.' }, { status: 400 });
  }

  const latitude = Number(body.latitude);
  const longitude = Number(body.longitude);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    return NextResponse.json({ error: 'Valid latitude and longitude are required.' }, { status: 400 });
  }

  const addressLine = String(body.formattedAddress || body.addressLine || `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`).trim();
  const city = String(body.city || 'Vijayawada').trim();
  const locality = String(body.locality || city).trim();
  const state = String(body.state || 'Andhra Pradesh').trim();
  const country = String(body.country || 'India').trim();
  const postalCode = String(body.postalCode || '520010').trim();
  const accuracyMeters = body.accuracyMeters !== undefined ? Number(body.accuracyMeters) : null;

  // Clear previous default and upsert default customer location
  await supabase
    .from('customer_addresses')
    .update({ is_default: false })
    .eq('customer_id', session.userId)
    .eq('is_default', true);

  const { data, error } = await supabase
    .from('customer_addresses')
    .insert({
      customer_id: session.userId,
      label: 'Home',
      address_line: addressLine,
      locality,
      city,
      state,
      country,
      pincode: postalCode,
      latitude,
      longitude,
      coordinates: `SRID=4326;POINT(${longitude} ${latitude})`,
      accuracy_meters: accuracyMeters,
      is_default: true,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true, saved: data });
}
