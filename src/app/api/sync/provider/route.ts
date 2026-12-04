import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const session = getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required to view service partner records.' }, { status: 401 });
  }

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ dbConnected: false, categories: [], services: [], leads: [], appointments: [], reviews: [] });
  }

  const isAdmin = session.roles?.includes('admin');
  const requestedProviderId = req.nextUrl.searchParams.get('providerId');

  const profRes =
    isAdmin && requestedProviderId
      ? await supabase.from('service_provider_profiles').select('*').eq('id', requestedProviderId).maybeSingle()
      : await supabase.from('service_provider_profiles').select('*').eq('user_id', session.userId).maybeSingle();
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
  const session = getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required to update provider state.' }, { status: 401 });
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
  const isAdmin = session.roles?.includes('admin');
  const { data: ownProfile } = await supabase
    .from('service_provider_profiles')
    .select('id')
    .eq('user_id', session.userId)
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
          .update({ status, responded_at: new Date().toISOString() })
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

      default:
        return NextResponse.json({ error: 'Unsupported provider sync action.' }, { status: 400 });
    }
  } catch (err) {
    console.error('POST /api/sync/provider error:', err);
    return NextResponse.json({ error: 'Provider sync mutation failed.' }, { status: 500 });
  }
}
