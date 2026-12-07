import {ownerNotifications} from '@/lib/supabase/ownerNotifications';
import { NextRequest, NextResponse } from 'next/server';
import { GET as loadProvider, POST as mutateProvider } from '@/app/api/sync/provider/route';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { authorizeUserAction } from '@/lib/rbac';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { mapReel } from '@/lib/supabase/catalog';
import { mapEnquiry } from '@/lib/supabase/enquiries';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const response = await loadProvider(request);
  const data = await response.json();
  if (!response.ok) return NextResponse.json(data, { status: response.status });
  const database = getSupabaseServiceClient();
  const profile = data.profile;
  let notifications;try{notifications=profile?await ownerNotifications(profile.customer_id):[];}catch{return NextResponse.json({error:'Unable to load partner notifications.'},{status:503});}
  const [agreements, reels, custEnquiries] = database && profile ? await Promise.all([
    database.from('service_matching_agreements').select('*').eq('provider_id', profile.id),
    database.from('product_reels').select('*').eq('provider_id', profile.id).order('created_at', { ascending: false }),
    database.from('customer_enquiries').select('*, customer:customers(full_name,mobile_number)').eq('target_merchant_id', profile.id).order('created_at', { ascending: false }).limit(50),
  ]) : [{ data: [], error: null }, { data: [], error: null }, { data: [], error: null }];
  if (agreements.error || reels.error || custEnquiries.error) return NextResponse.json({ error: 'Unable to load service records.' }, { status: 503 });
  const reviews = data.reviews || [];
  const appointments = data.appointments || [];
  const mappedEnquiries = (custEnquiries.data || []).map((row: Record<string, any>) => mapEnquiry(row, profile));
  return NextResponse.json({
    dbConnected: data.dbConnected,
    profile: profile ? {
      id: profile.id, name: profile.provider_name, description: profile.description,
      status: profile.approval_status, verified: profile.approval_status === 'active',
      branch: { address: profile.workshop_address, city: profile.city, latitude: profile.latitude, longitude: profile.longitude },
    } : null,
    services: (data.services || []).map((row: Record<string, any>) => ({
      ...row, name: row.service_name, indicativePrice: Number(row.price_inr),
      skills: profile.skills, workingHours: profile.working_hours,
      serviceStatus: row.is_active ? 'active' : 'suspended',
      serviceAreas: (profile.service_localities || []).map((locality: string) => ({ locality, city: profile.city })),
    })),
    matches: (data.leads || []).map((row: Record<string, any>) => ({ ...row, matchStatus: row.status, createdAt: row.created_at })),
    agreements: (agreements.data || []).map((row: Record<string, any>) => ({
      ...row, agreementStatus: row.agreement_status === 'accepted' ? 'confirmed' : row.agreement_status,
      providerName: profile?.provider_name, createdAt: row.created_at,
    })),
    appointments,
    enquiries: mappedEnquiries,
    reels: (reels.data || []).map(mapReel), reviews, notifications,
    stats: {
      serviceEnquiries: mappedEnquiries.length,
      appointmentsCount: appointments.length,
      incomingRequirements:
        (data.leads || []).filter((row: Record<string, any>) => row.status === 'pending').length +
        appointments.filter((row: Record<string, any>) => row.status === 'requested').length +
        mappedEnquiries.filter((row: Record<string, any>) => row.status === 'Submitted').length,
      successfulMatches: (data.leads || []).filter((row: Record<string, any>) => row.status === 'accepted').length,
      activeAgreements: agreements.data?.filter(row => row.agreement_status === 'accepted').length || 0,
      ratingAverage: reviews.length ? reviews.reduce((sum: number, row: Record<string, any>) => sum + row.rating, 0) / reviews.length : null,
    },
  });
}

export async function POST(request: Request) {
  const session = await getServerUnifiedSession();
  const authorization = authorizeUserAction(session, { requiredRoles: ['service_partner'], requireActivePartnerStatus: 'service' });
  if (!authorization.authorized) return NextResponse.json({ error: authorization.reason }, { status: authorization.status });
  const database = getSupabaseServiceClient();
  if (!database) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  const { data: profile } = await database.from('service_provider_profiles').select('*').eq('customer_id', session!.userId).single();
  if (!profile) return NextResponse.json({ error: 'Service profile unavailable.' }, { status: 404 });
  const body = await request.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  const payload = body.payload || {};
  let result;
  switch (body.action) {
    case 'update_service_profile':
      result = await database.from('service_provider_profiles').update({
        provider_name: payload.name || profile.provider_name,
        description: payload.description ?? profile.description,
        skills: payload.skills ?? profile.skills, working_hours: payload.workingHours ?? profile.working_hours,
      }).eq('id', profile.id);
      break;
    case 'update_service_location': {
      const latitude = Number(payload.latitude ?? profile.latitude);
      const longitude = Number(payload.longitude ?? profile.longitude);
      result = await database.from('service_provider_profiles').update({
        workshop_address: payload.address || profile.workshop_address,
        city: payload.city || profile.city, service_localities: payload.localities ?? profile.service_localities,
        latitude, longitude, workshop_location: `SRID=4326;POINT(${longitude} ${latitude})`,
      }).eq('id', profile.id);
      break;
    }
    case 'respond_match': {
      return mutateProvider(new NextRequest(request.url, { method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'respond_lead',payload:{lead_id:body.targetId,status:payload.matchStatus}}) }));
    }
    case 'update_agreement_status': {
      const status = payload.agreementStatus === 'confirmed' ? 'accepted' : payload.agreementStatus;
      if (!body.targetId || !['accepted', 'completed', 'cancelled'].includes(status)) return NextResponse.json({ error: 'Invalid agreement status.' }, { status: 400 });
      result = await database.from('service_matching_agreements').update({ agreement_status: status })
        .eq('id', body.targetId).eq('provider_id', profile.id);
      break;
    }
    case 'upload_service_reel':
      if (!payload.videoUrl || !payload.caption) return NextResponse.json({ error: 'Video and caption are required.' }, { status: 400 });
      result = await database.from('product_reels').insert({
        provider_id: profile.id, caption: payload.caption,
        video_storage_path: payload.videoUrl, thumbnail_storage_path: payload.thumbnailUrl || '',
        is_active: true, moderation_status: 'published',
      });
      break;
    default:
      return NextResponse.json({ error: 'Unsupported service action.' }, { status: 400 });
  }
  if (result.error) return NextResponse.json({ error: 'Unable to save changes.' }, { status: 400 });
  return NextResponse.json({ success: true, message: 'Changes saved.' });
}
