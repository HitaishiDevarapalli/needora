import { loadGold } from '@/lib/supabase/goldBadge';
import { ownHalf } from '@/lib/supabase/ownBusiness';
import {ownerNotifications} from '@/lib/supabase/ownerNotifications';
import { after, NextRequest, NextResponse } from 'next/server';
import { GET as loadProvider, POST as mutateProvider } from '@/app/api/sync/provider/route';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { authorizeUserAction } from '@/lib/rbac';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { agreementInput, asAgreement } from '@/lib/agreements';
import { deliverPushes } from '@/lib/push';
import { mapReel } from '@/lib/supabase/catalog';
import { mapEnquiry } from '@/lib/supabase/enquiries';
import { LOCAL_PROVIDERS, LOCAL_REELS, LOCAL_SERVICES } from '@/lib/catalog/localCatalog';
import { getPreviewAppointments, getPreviewEnquiries } from '@/lib/catalog/previewStore';
import { directoryUnavailable, previewCatalogAllowed } from '@/lib/catalog/previewGate';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const database = getSupabaseServiceClient();
  if (!database) {
    if (!previewCatalogAllowed()) return directoryUnavailable();
    const provider = LOCAL_PROVIDERS[0];
    const providerServices = LOCAL_SERVICES.filter((s) => s.provider_id === provider.id);
    const providerReels = LOCAL_REELS.filter((r) => r.provider_id === provider.id);
    const appointments = getPreviewAppointments();
    const enquiries = getPreviewEnquiries();
    return NextResponse.json({
      dbConnected: true,
      previewMode: true,
      profile: {
        id: provider.id,
        name: provider.provider_name,
        description: provider.description,
        status: 'active',
        verified: true,
        branch: {
          address: provider.workshop_address,
          city: provider.city,
          latitude: provider.latitude,
          longitude: provider.longitude,
        },
      },
      services: providerServices.map((s) => ({
        ...s,
        name: s.service_name,
        indicativePrice: Number(s.price_inr),
        skills: provider.skills,
        workingHours: provider.working_hours,
        serviceStatus: 'active',
        serviceAreas: provider.service_localities.map((locality) => ({ locality, city: provider.city })),
      })),
      matches: [
        {
          id: 'match-preview-1',
          customerName: 'Ramesh K.',
          locality: 'Nidamanuru',
          requirement: 'Split AC foam-jet servicing & cooling inspection',
          matchStatus: 'pending',
          createdAt: new Date().toISOString(),
        },
      ],
      agreements: [],
      appointments,
      enquiries,
      reels: providerReels.map(mapReel),
      reviews: [
        {
          id: 'rev-preview-1',
          customerName: 'Srinivas Rao',
          rating: 5,
          comment: 'Arrived on time in Nidamanuru and restored cooling within 45 minutes.',
          createdAt: new Date().toISOString(),
        },
      ],
      notifications: [
        {
          id: 'srv-notif-1',
          title: 'Service Partner Active',
          message: `${provider.provider_name} is accepting live slot bookings in Nidamanuru & Vijayawada.`,
          isRead: false,
          createdAt: new Date().toISOString(),
        },
      ],
      stats: {
        serviceEnquiries: enquiries.length,
        appointmentsCount: appointments.length,
        incomingRequirements: 1 + appointments.length + enquiries.length,
        successfulMatches: 12,
        activeAgreements: 0,
        ratingAverage: 4.9,
      },
    });
  }
  const response = await loadProvider(request);
  const data = await response.json();
  if (!response.ok) return NextResponse.json(data, { status: response.status });
  const profile = data.profile;
  const [notifications, agreements, reels, custEnquiries] = profile ? await Promise.all([
    ownerNotifications(profile.customer_id).catch(() => null),
    database.from('service_matching_agreements').select('*').eq('provider_id', profile.id).order('created_at', { ascending: false }).limit(200),
    database.from('product_reels').select('*').eq('provider_id', profile.id).order('created_at', { ascending: false }),
    database.from('customer_enquiries').select('*, customer:customers(full_name,mobile_number)').eq('target_merchant_id', profile.id).order('created_at', { ascending: false }).limit(50),
  ]) : [[], { data: [], error: null }, { data: [], error: null }, { data: [], error: null }];
  if (!notifications) return NextResponse.json({ error: 'Unable to load partner notifications.' }, { status: 503 });
  if (agreements.error || reels.error || custEnquiries.error) return NextResponse.json({ error: 'Unable to load service records.' }, { status: 503 });
  const reviews = data.reviews || [];
  const appointments = data.appointments || [];
  const mappedEnquiries = (custEnquiries.data || []).map((row: Record<string, any>) => mapEnquiry(row, profile));
  return NextResponse.json({
    dbConnected: data.dbConnected,
    profile: profile ? {
      id: profile.id, name: profile.provider_name, description: profile.description, hasCard: Boolean(profile.price_card),
      status: profile.approval_status, verified: profile.approval_status === 'active', goldBadge: (await loadGold(database, profile.id)).get(profile.id) || false,
      branch: { address: profile.workshop_address, locality: profile.locality, city: profile.city, latitude: profile.latitude, longitude: profile.longitude },
    } : null,
    services: (data.services || []).map((row: Record<string, any>) => ({
      ...row, name: row.service_name, indicativePrice: Number(row.price_inr),
      skills: profile.skills, workingHours: profile.working_hours,
      serviceStatus: row.is_active ? 'active' : 'suspended',
      serviceAreas: (profile.service_localities || []).map((locality: string) => ({ locality, city: profile.city })),
    })),
    matches: (data.leads || []).map((row: Record<string, any>) => ({ ...row, matchStatus: row.status, createdAt: row.created_at })),
    agreements: (agreements.data || []).map(asAgreement),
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
  const database = getSupabaseServiceClient();
  if (!database) {
    if (!previewCatalogAllowed()) return directoryUnavailable();
    return NextResponse.json({ success: true, previewMode: true, message: 'Saved in Service Partner preview workspace.' });
  }
  const session = await getServerUnifiedSession();
  const authorization = authorizeUserAction(session, { requiredRoles: ['service_partner'], requireActivePartnerStatus: 'service' });
  if (!authorization.authorized) return NextResponse.json({ error: authorization.reason }, { status: authorization.status });
  const { data: profile } = await ownHalf(database, 'services', session!.userId);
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
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || (latitude === 0 && longitude === 0) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
        return NextResponse.json({ error: 'Valid non-zero workshop coordinates are required.' }, { status: 400 });
      }
      result = await database.from('service_provider_profiles').update({
        workshop_address: payload.address || profile.workshop_address,
        locality: payload.locality ?? profile.locality,
        city: payload.city || profile.city, service_localities: payload.localities ?? profile.service_localities,
        latitude, longitude, workshop_location: `SRID=4326;POINT(${longitude} ${latitude})`,
      }).eq('id', profile.id);
      break;
    }
    case 'respond_match': {
      return mutateProvider(new NextRequest(request.url, { method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'respond_lead',payload:{lead_id:body.targetId,status:payload.matchStatus}}) }));
    }
    case 'save_agreement': {
      const parsed = agreementInput.safeParse(payload);
      if (!parsed.success) return NextResponse.json({ error: parsed.error.issues.find((issue) => issue.code === 'custom' || !issue.message.startsWith('Invalid'))?.message || 'Check the details and try again.' }, { status: 400 });
      const form = parsed.data;
      // The customer comes from the booking itself, never from what the page sends.
      let customerId: string | null = null;
      if (form.appointmentId) {
        const booking = await database.from('service_appointments').select('customer_id').eq('id', form.appointmentId).eq('provider_id', profile.id).maybeSingle();
        if (!booking.data) return NextResponse.json({ error: 'That booking wasn’t found.' }, { status: 404 });
        customerId = booking.data.customer_id;
      }
      const row = {
        appointment_id: form.appointmentId, title: form.title, customer_name: form.customerName, customer_phone: form.customerPhone, customer_address: form.customerAddress || null,
        scope: form.scope, not_included: form.notIncluded || null, start_date: form.startDate, end_date: form.endDate, agreed_inspection_fee_inr: form.visitFee, estimated_total_inr: form.total,
        advance_inr: form.advance, payment_terms: form.paymentTerms || null, warranty: form.warranty || null, terms: form.terms || null, updated_at: new Date().toISOString(),
      };
      // An agreement the customer has already accepted can't be rewritten. One they refused can be corrected and sent again.
      const saved = form.id
        ? await database.from('service_matching_agreements').update({ ...row, ...(customerId ? { customer_id: customerId } : {}), agreement_status: 'proposed', answer_note: null, answered_at: null })
          .eq('id', form.id).eq('provider_id', profile.id).in('agreement_status', ['proposed', 'declined']).select('*')
        : await database.from('service_matching_agreements').insert({ ...row, customer_id: customerId, provider_id: profile.id, agreement_status: 'proposed', terms_accepted: false }).select('*');
      if (saved.error) return NextResponse.json({ error: ['42703', 'PGRST204', '23502'].includes(saved.error.code) ? 'Agreements aren’t switched on yet. Please tell the Needora team.' : 'This wasn’t saved. Please try again.' }, { status: 400 });
      const agreement = saved.data?.[0];
      if (!agreement) return NextResponse.json({ error: 'The customer has already accepted this, so it can’t be changed. Write a new one.' }, { status: 409 });
      if (agreement.customer_id) {
        after(deliverPushes);
        await database.from('notifications').insert({ user_id: agreement.customer_id, title: 'An agreement to read', message: `${profile.provider_name} sent you “${form.title}”. Read it and say yes or no.`, action_url: `/agreements/${agreement.share_code}` });
      }
      return NextResponse.json({ success: true, agreement: asAgreement(agreement), message: 'Agreement saved.' });
    }
    case 'update_agreement_status': {
      // Only the customer can accept. The partner finishes the work, or calls it off.
      const from: Record<string, string[]> = { completed: ['accepted'], cancelled: ['proposed', 'accepted', 'declined'] };
      const status = String(payload.agreementStatus);
      if (!body.targetId || !from[status]) return NextResponse.json({ error: 'Choose finished or cancelled.' }, { status: 400 });
      const changed = await database.from('service_matching_agreements').update({ agreement_status: status, updated_at: new Date().toISOString() })
        .eq('id', body.targetId).eq('provider_id', profile.id).in('agreement_status', from[status]).select('customer_id,title,share_code');
      if (!changed.error && !changed.data?.length) return NextResponse.json({ error: 'This agreement has already changed. Refresh the page.' }, { status: 409 });
      if (changed.data?.[0]?.customer_id) {
        after(deliverPushes);
        await database.from('notifications').insert({ user_id: changed.data[0].customer_id, title: status === 'completed' ? 'Work finished' : 'Agreement cancelled', message: `${profile.provider_name} marked “${changed.data[0].title || 'your agreement'}” as ${status === 'completed' ? 'finished' : 'cancelled'}.`, action_url: `/agreements/${changed.data[0].share_code}` });
      }
      result = changed;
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
