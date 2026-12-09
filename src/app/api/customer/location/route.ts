import { NextRequest, NextResponse } from 'next/server';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ authenticated: false, location: null });
  }

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ authenticated: true, dbConnected: false, location: null });
  }

  const [{ data: addr }, { data: cust }] = await Promise.all([
    supabase
      .from('customer_addresses')
      .select('address_line, locality, city, state, country, pincode, latitude, longitude, accuracy_meters')
      .eq('customer_id', session.userId)
      .order('is_default', { ascending: false })
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('customers')
      .select('city, state, location_label, latitude, longitude')
      .eq('id', session.userId)
      .maybeSingle(),
  ]);

  const lat = addr?.latitude ?? cust?.latitude;
  const lng = addr?.longitude ?? cust?.longitude;
  if (lat == null || lng == null) {
    return NextResponse.json({ authenticated: true, dbConnected: true, location: null });
  }

  return NextResponse.json({
    authenticated: true,
    dbConnected: true,
    location: {
      formattedAddress: addr?.address_line || cust?.location_label || cust?.city || 'Saved Location',
      locality: addr?.locality || cust?.city || '',
      city: addr?.city || cust?.city || 'Nidamanuru',
      state: addr?.state || cust?.state || 'Andhra Pradesh',
      country: addr?.country || 'India',
      postalCode: addr?.pincode || '520010',
      latitude: Number(lat),
      longitude: Number(lng),
      accuracyMeters: addr?.accuracy_meters ?? undefined,
    },
  });
}

export async function POST(req: NextRequest) {
  const session = await getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required to save location.' }, { status: 401 });
  }

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  const body = await req.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: 'Invalid JSON request.' }, { status: 400 });
  }

  const latitude = Number(body.latitude);
  const longitude = Number(body.longitude);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return NextResponse.json({ error: 'Valid coordinates are required.' }, { status: 400 });
  }

  const addressLine = String(body.formattedAddress || body.addressLine || `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`).trim();
  const city = String(body.city || 'Nidamanuru').trim();
  const locality = String(body.locality || city).trim();
  const rawState = String(body.state || '');
  const state = rawState.includes('Telangana') ? 'Andhra Pradesh' : 'Andhra Pradesh';
  const country = String(body.country || 'India').trim();
  const rawPin = String(body.postalCode || '').replace(/\D/g, '');
  const pincode = /^[1-9][0-9]{5}$/.test(rawPin) ? rawPin : '520010';
  const accuracyMeters = body.accuracyMeters !== undefined ? Number(body.accuracyMeters) : null;

  await supabase.from('customers').update({
    city,
    state,
    location_label: addressLine,
    latitude,
    longitude,
  }).eq('id', session.userId);

  await supabase
    .from('customer_addresses')
    .update({ is_default: false })
    .eq('customer_id', session.userId)
    .eq('is_default', true);

  const { error } = await supabase.from('customer_addresses').insert({
    customer_id: session.userId,
    label: 'Home',
    address_line: addressLine,
    locality,
    city,
    state,
    country,
    pincode,
    latitude,
    longitude,
    accuracy_meters: accuracyMeters,
    coordinates: `SRID=4326;POINT(${longitude} ${latitude})`,
    is_default: true,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
