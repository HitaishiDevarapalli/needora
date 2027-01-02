import { TOP_PRICE } from '@/lib/topPrice';
import { ownHalf } from '@/lib/supabase/ownBusiness';
import {changeAppointment} from '@/lib/supabase/appointments';
import { accountTransaction } from '@/lib/supabase/transactions';
import { z } from 'zod';
import { after, NextRequest, NextResponse } from 'next/server';
import { deliverPushes } from '@/lib/push';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { isAdminRole } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const session = await getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required to view service partner records.' }, { status: 401 });
  }

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ dbConnected: false, categories: [], services: [], leads: [], appointments: [], reviews: [] });
  }

  const isAdmin = isAdminRole(session.roles || []);
  const requestedProviderId = req.nextUrl.searchParams.get('providerId');

  const profRes =
    isAdmin && requestedProviderId
      ? await supabase.from('service_provider_profiles').select('*').eq('id', requestedProviderId).maybeSingle()
      : await ownHalf(supabase, 'services', session.userId);
  const providerId = profRes.data?.id || null;

  const [catRes, srvRes, leadRes, aptRes, revRes] = await Promise.all([
    supabase.from('categories').select('*').eq('is_active', true).order('display_order', { ascending: true }),
    providerId
      ? supabase.from('services').select('*').eq('provider_id', providerId).eq('is_active', true).order('created_at', { ascending: false })
      : Promise.resolve({ data: [], error: null }),
    providerId
      ? supabase.from('provider_leads').select('*').eq('provider_id', providerId).order('created_at', { ascending: false })
      : Promise.resolve({ data: [], error: null }),
    providerId
      ? supabase.from('service_appointments').select('*').eq('provider_id', providerId).order('appointment_date', { ascending: true })
      : Promise.resolve({ data: [], error: null }),
    providerId
      ? supabase.from('service_reviews').select('*').eq('provider_id', providerId).order('created_at', { ascending: false })
      : Promise.resolve({ data: [], error: null }),
  ]);

  for (const result of [profRes, catRes, srvRes, leadRes, aptRes, revRes]) {
    if (result.error) return NextResponse.json({ error: 'Unable to load service partner records.' }, { status: 503 });
  }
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
  after(deliverPushes);
  const session = await getServerUnifiedSession();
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
  const isAdmin = isAdminRole(session.roles || []);
  const { data: ownProfile } = await ownHalf(supabase, 'services', session.userId);
  const targetProviderId = ownProfile?.id;
  if (!targetProviderId) {
    return NextResponse.json({ error: 'No verified service partner profile linked to this account.' }, { status: 403 });
  }

  if (!ownProfile?.is_active || ownProfile.approval_status !== 'active') {
    return NextResponse.json({ error: 'Service partner approval is required.' }, { status: 403 });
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
        const parsed = z.object({ lead_id:z.string().uuid(),status:z.enum(['accepted','declined']) }).safeParse(payload);
        if (!parsed.success) return NextResponse.json({error:'Select a lead and response.'},{status:400});
        try {
          await accountTransaction(session.userId,async transaction=>{
            const leads=await transaction.$queryRaw<Array<{appointment_id:string}>>`UPDATE public.provider_leads SET status=${parsed.data.status},updated_at=now() WHERE id=${parsed.data.lead_id}::uuid AND provider_id=${targetProviderId}::uuid AND status='pending' AND expires_at>now() RETURNING appointment_id`;
            if(!leads.length)throw new Error('Lead unavailable.');
            if(parsed.data.status==='accepted'){
              const updated=await transaction.$executeRaw`UPDATE public.service_appointments SET status='confirmed',updated_by=${session.userId}::uuid,change_note='Provider accepted the booking',updated_at=now() WHERE id=${leads[0].appointment_id}::uuid AND provider_id=${targetProviderId}::uuid AND status='requested'`;
              if(!updated)throw new Error('Appointment unavailable.');
            }else await transaction.$executeRaw`UPDATE public.service_appointments SET status='cancelled',updated_by=${session.userId}::uuid,change_note='Provider declined the booking',updated_at=now() WHERE id=${leads[0].appointment_id}::uuid AND provider_id=${targetProviderId}::uuid AND status='requested'`;
          });
          return NextResponse.json({ok:true});
        } catch {return NextResponse.json({error:'This lead has expired or is no longer available.'},{status:400});}
      }
      case 'update_appointment_status':
      case 'reschedule_appointment':
      case 'record_appointment_payment': {
        const parsed=z.object({appointment_id:z.string().uuid(),status:z.enum(['confirmed','en_route','in_progress','completed','cancelled']).optional(),date:z.string().optional(),slot:z.string().optional(),amount:z.number().nonnegative().optional(),note:z.string().max(1000).optional()}).safeParse(payload);
        if(!parsed.success)return NextResponse.json({error:'Complete the booking update.'},{status:400});
        try{await changeAppointment(session.userId,parsed.data.appointment_id,action==='reschedule_appointment'?'reschedule':action==='record_appointment_payment'?'payment':'status',parsed.data,targetProviderId);return NextResponse.json({ok:true});}catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Unable to update booking.'},{status:400});}
      }
      case 'delete_service': {
        const parsed=z.object({id:z.string().uuid()}).safeParse(payload);if(!parsed.success)return NextResponse.json({error:'Select a service.'},{status:400});
        const refs=await supabase.from('service_appointments').select('id').eq('service_id',parsed.data.id).limit(1);
        if(!refs.error&&(!refs.data||refs.data.length===0)){
          const del=await supabase.from('services').delete().eq('id',parsed.data.id).eq('provider_id',targetProviderId).select('id').maybeSingle();
          if(!del.error&&del.data)return NextResponse.json({ok:true});
        }
        const result=await supabase.from('services').update({is_active:false,moderation_status:'archived'}).eq('id',parsed.data.id).eq('provider_id',targetProviderId).select('id').single();
        if(result.error)return NextResponse.json({error:'Unable to remove this service.'},{status:400});return NextResponse.json({ok:true});
      }

      case 'upsert_rate_card': {
        const fee = Number(payload.price_inr);
        if (!Number.isFinite(fee) || fee < 1 || fee > TOP_PRICE) {
          return NextResponse.json({ error: 'Enter a starting price between ₹1 and ₹5 crore.' }, { status: 400 });
        }
        const record = {
          provider_id: targetProviderId,
          service_name: String(payload.service_name || '').trim(),
          ...(payload.category!==undefined?{category:String(payload.category).trim()}:{}),
          ...(payload.description!==undefined?{description:String(payload.description).trim()}:{}),
          ...(Array.isArray(payload.image_paths)?{image_paths:payload.image_paths}:{}),
          price_inr: fee,
          is_active: true,
          moderation_status: 'published',
        };
        const write = (values: Record<string, unknown>) => (payload.id
          ? supabase.from('services').update(values).eq('id', String(payload.id)).eq('provider_id', targetProviderId)
          : supabase.from('services').insert(values)).select().single();
        const type = payload.sub_category === undefined ? {} : { sub_category: String(payload.sub_category).trim().slice(0, 40) || null };
        const usual = payload.original_price_inr === undefined ? undefined : payload.original_price_inr === null ? null : Number(payload.original_price_inr);
        if (usual != null && !(usual > fee && usual <= TOP_PRICE)) return NextResponse.json({ error: 'The offer price must be lower than the usual price.' }, { status: 400 });
        const offer = usual === undefined ? {} : { original_price_inr: usual };
        let { data, error } = await write({ ...record, ...type, ...offer });
        // Before the offer SQL has run a service can be saved, but not with an offer.
        if (error && /original_price_inr/.test(error.message)) {
          if (usual != null) return NextResponse.json({ error: 'Service offers aren’t ready yet. Save without the offer for now.' }, { status: 503 });
          ({ data, error } = await write({ ...record, ...type }));
        }
        // Before the latest SQL has run there is nowhere to keep the subcategory; the service still saves.
        if (error && /sub_category/.test(error.message)) ({ data, error } = await write(record));
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
        return NextResponse.json({ ok: true, service: data });
      }

      case 'update_location': {
        const latitude = Number(payload.latitude);
        const longitude = Number(payload.longitude);
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
          return NextResponse.json({ error: 'Valid latitude and longitude are required.' }, { status: 400 });
        }
        const workshop_address = String(payload.workshop_address || payload.address || '').trim();
        const city = String(payload.city || '').trim();
        if (!workshop_address || !city) {
          return NextResponse.json({ error: 'Workshop address and city are required.' }, { status: 400 });
        }
        const rawState = String(payload.state || '');
        const state = rawState.includes('Telangana') ? 'Andhra Pradesh' : 'Andhra Pradesh';
        const rawPin = String(payload.pincode || payload.postalCode || '').replace(/\D/g, '');
        const pincode = /^[1-9][0-9]{5}$/.test(rawPin) ? rawPin : '500081';
        const operating_radius_km = Math.max(1, Math.min(50, Number(payload.operating_radius_km || 10)));
        const { data, error } = await supabase
          .from('service_provider_profiles')
          .update({
            workshop_address,
            locality: String(payload.locality || city).trim(),
            city,
            state,
            country: String(payload.country || 'India').trim(),
            pincode,
            latitude,
            longitude,
            operating_radius_km,
            workshop_location: `SRID=4326;POINT(${longitude} ${latitude})`,
          })
          .eq('id', targetProviderId)
          .select()
          .single();
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
        return NextResponse.json({ ok: true, profile: data });
      }

      default:
        return NextResponse.json({ error: 'Unsupported provider sync action.' }, { status: 400 });
    }
  } catch (err) {
    console.error('POST /api/sync/provider error:', err);
    return NextResponse.json({ error: 'Provider sync mutation failed.' }, { status: 500 });
  }
}
