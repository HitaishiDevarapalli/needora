import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { revalidateServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { authorizeUserAction, isAdminRole } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const session = await revalidateServerUnifiedSession();
  const auth = authorizeUserAction(session, {
    requiredRoles: ['service_provider', 'service_partner'],
  });
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.reason }, { status: auth.status });
  }

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ dbConnected: false, categories: [], services: [], leads: [], appointments: [], reviews: [] });
  }

  const isAdmin = isAdminRole(session!.roles);
  const requestedProviderId = req.nextUrl.searchParams.get('providerId');

  const profRes =
    isAdmin && requestedProviderId
      ? await supabase.from('service_provider_profiles').select('*').eq('id', requestedProviderId).maybeSingle()
      : await supabase.from('service_provider_profiles').select('*').eq('customer_id', session!.userId).maybeSingle();
  const providerId = profRes.data?.id || null;

  const [catRes, srvRes, leadRes, aptRes, revRes] = await Promise.all([
    supabase.from('categories').select('*').eq('is_active', true).order('display_order', { ascending: true }),
    providerId
      ? supabase.from('services').select('*').eq('provider_id', providerId)
      : Promise.resolve({ data: [] }),
    providerId
      ? supabase.from('provider_leads').select('*').eq('provider_id', providerId).order('created_at', { ascending: false })
      : Promise.resolve({ data: [] }),
    providerId
      ? supabase.from('service_appointments').select('*').eq('provider_id', providerId).order('appointment_date', { ascending: true })
      : Promise.resolve({ data: [] }),
    providerId
      ? supabase.from('provider_reviews').select('*').eq('provider_id', providerId).order('created_at', { ascending: false })
      : Promise.resolve({ data: [] }),
  ]);

  return NextResponse.json({
    dbConnected: true,
    profile: profRes.data || null,
    categories: catRes.data || [],
    services: srvRes.data || [],
    leads: leadRes.data || [],
    appointments: aptRes.data || [],
    reviews: revRes.data || [],
  });
}

export async function POST(req: NextRequest) {
  const session = await revalidateServerUnifiedSession();
  const auth = authorizeUserAction(session, {
    requiredRoles: ['service_provider', 'service_partner'],
    requireActivePartnerStatus: 'service',
  });
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.reason }, { status: auth.status });
  }

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Database unavailable. Configure Supabase env vars.' }, { status: 503 });
  }

  let body: { action?: string; payload?: Record<string, unknown> } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const { action, payload = {} } = body;
  const isAdmin = isAdminRole(session!.roles);
  const { data: ownProfile } = await supabase
    .from('service_provider_profiles')
    .select('id')
    .eq('customer_id', session!.userId)
    .maybeSingle();
  const targetProviderId = isAdmin && payload.provider_id ? String(payload.provider_id) : ownProfile?.id;
  if (!targetProviderId) {
    return NextResponse.json({ error: 'No verified service partner profile linked to this account.' }, { status: 403 });
  }

  try {
    switch (action) {
      case 'toggle_online': {
        const { data, error } = await supabase
          .from('service_provider_profiles')
          .update({ is_online: Boolean(payload.is_online) })
          .eq('id', targetProviderId)
          .select()
          .single();
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
        return NextResponse.json({ ok: true, profile: data });
      }

      case 'respond_lead': {
        const leadId = String(payload.lead_id || '');
        const status = payload.status === 'accepted' ? 'accepted' : 'declined';
        const { data, error } = await supabase
          .from('provider_leads')
          .update({ status })
          .eq('id', leadId)
          .eq('provider_id', targetProviderId)
          .select()
          .single();
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
        return NextResponse.json({ ok: true, lead: data });
      }

      case 'update_appointment_status': {
        const { data, error } = await supabase
          .from('service_appointments')
          .update({ status: String(payload.status) })
          .eq('id', payload.appointment_id)
          .eq('provider_id', targetProviderId)
          .select()
          .single();
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
        return NextResponse.json({ ok: true, appointment: data });
      }

      case 'upsert_rate_card': {
        const fee = Number(payload.price_inr);
        if (fee < 100 || fee > 5000) {
          return NextResponse.json({ error: 'Starting inspection fee must be between ₹100 and ₹5,000.' }, { status: 400 });
        }
        const { data, error } = await supabase
          .from('services')
          .upsert({
            id: payload.id || undefined,
            provider_id: targetProviderId,
            service_name: String(payload.service_name || '').trim(),
            category: String(payload.category || 'AC Repair').trim(),
            price_inr: fee,
            is_active: true,
          })
          .select()
          .single();
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
        return NextResponse.json({ ok: true, service: data });
      }

      case 'update_location': {
        const latitude = Number(payload.latitude);
        const longitude = Number(payload.longitude);
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
          return NextResponse.json({ error: 'Valid latitude and longitude coordinates are required.' }, { status: 400 });
        }
        const workshop_address = String(payload.workshop_address || '').trim();
        const city = String(payload.city || '').trim();
        if (!workshop_address || !city) {
          return NextResponse.json({ error: 'Workshop address and city are required.' }, { status: 400 });
        }
        const radius = Math.max(1, Math.min(50, Number(payload.operating_radius_km || 10)));

        // Check PostGIS 30m duplicate workshop guard
        let duplicateSuspect = false;
        const { data: dupRows } = await supabase.rpc('check_nearby_service_provider_duplicate', {
          p_lat: latitude,
          p_lng: longitude,
          p_exclude_id: targetProviderId,
        });
        if (Array.isArray(dupRows) && dupRows.length > 0) {
          duplicateSuspect = true;
        }

        const patch: Record<string, unknown> = {
          workshop_address,
          locality: String(payload.locality || city).trim(),
          city,
          state: String(payload.state || 'Telangana').trim(),
          country: String(payload.country || 'India').trim(),
          pincode: String(payload.pincode || '500081').trim(),
          latitude,
          longitude,
          workshop_location: `SRID=4326;POINT(${longitude} ${latitude})`,
          operating_radius_km: radius,
          duplicate_suspect: duplicateSuspect,
        };
        const { data, error } = await supabase
          .from('service_provider_profiles')
          .update(patch)
          .eq('id', targetProviderId)
          .select()
          .single();
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
        return NextResponse.json({ ok: true, profile: data, duplicateSuspect });
      }

      default:
        return NextResponse.json({ error: 'Unsupported provider sync action.' }, { status: 400 });
    }
  } catch (err) {
    console.error('POST /api/sync/provider error:', err);
    return NextResponse.json({ error: 'Provider sync mutation failed.' }, { status: 500 });
  }
}
