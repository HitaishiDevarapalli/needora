import { after, NextResponse } from 'next/server';
import { deliverPushes } from '@/lib/push';
import { z } from 'zod';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { mapEnquiry, ownedMerchantIds, canManageEnquiries } from '@/lib/supabase/enquiries';
import { createPreviewEnquiry, getPreviewEnquiries } from '@/lib/catalog/previewStore';
import { isValidContactName } from '@/lib/trValidation';
import { directoryUnavailable, previewCatalogAllowed } from '@/lib/catalog/previewGate';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const database = getSupabaseServiceClient();
  const params = new URL(request.url).searchParams;
  const businessId = params.get('businessId');
  if (!database) {
    if (!previewCatalogAllowed()) return directoryUnavailable();
    const list = getPreviewEnquiries();
    const filtered = businessId ? list.filter((e) => e.businessId === businessId) : list;
    return NextResponse.json({ data: filtered, previewMode: true });
  }
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in to view enquiries.' }, { status: 401 });
  let query = database.from('customer_enquiries').select('*, customer:customers(full_name,mobile_number)');
  if (businessId) {
    if (!canManageEnquiries(session) && !(await ownedMerchantIds(session.userId)).includes(businessId)) {
      return NextResponse.json({ error: 'Enquiry access denied.' }, { status: 403 });
    }
    query = query.eq('target_merchant_id', businessId);
  } else {
    query = query.eq('customer_id', session.userId);
  }
  const { data, error } = await query.order('created_at', { ascending: false }).limit(100);
  if (error) return NextResponse.json({ error: 'Unable to load enquiries.' }, { status: 503 });
  const ids = [...new Set(data.map(row => row.target_merchant_id))];
  const merchants = ids.length ? await Promise.all([
    database.from('retailer_profiles').select('id,business_name,contact_phone,address_line,primary_category').in('id', ids),
    database.from('service_provider_profiles').select('id,provider_name,contact_phone,workshop_address,primary_category').in('id', ids),
  ]) : [];
  if (merchants.some(result => result.error)) return NextResponse.json({ error: 'Unable to load enquiry recipients.' }, { status: 503 });
  const profiles = merchants.flatMap<Record<string, any>>(result => result.data || []);
  return NextResponse.json({ data: data.map(row => mapEnquiry(row, profiles.find(profile => profile.id === row.target_merchant_id))) });
}

export async function POST(request: Request) {
  after(deliverPushes);
  const parsed = z.object({
    businessId: z.string().uuid(), requirement: z.string().trim().min(3).max(5000),
    customerName: z.string().trim().min(2).max(100).refine(isValidContactName, 'Enter a contact name using letters.'), customerPhone: z.string().min(8),
    location: z.string().max(500).default(''), preferredTime: z.string().max(200).optional(),
  }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Select a listed merchant and complete the enquiry details.' }, { status: 400 });
  const body = parsed.data;
  const database = getSupabaseServiceClient();
  if (!database) {
    if (!previewCatalogAllowed()) return directoryUnavailable();
    const enquiry = createPreviewEnquiry({
      businessId: body.businessId,
      requirement: body.requirement,
      customerName: body.customerName,
      customerPhone: body.customerPhone,
      location: body.location,
      preferredTime: body.preferredTime,
    });
    return NextResponse.json({ success: true, previewMode: true, enquiry, notificationSaved: true }, { status: 201 });
  }
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in before sending an enquiry.' }, { status: 401 });
  const [retailer, provider] = await Promise.all([
    database.from('retailer_profiles').select('id,customer_id,business_name,contact_phone,address_line,primary_category').eq('id', body.businessId).eq('is_active', true).eq('kyc_status', 'approved').maybeSingle(),
    database.from('service_provider_profiles').select('id,customer_id,provider_name,contact_phone,workshop_address,primary_category').eq('id', body.businessId).eq('is_active', true).eq('approval_status', 'active').maybeSingle(),
  ]);
  if (retailer.error || provider.error) return NextResponse.json({ error: 'Unable to verify merchant availability.' }, { status: 503 });
  const merchant = retailer.data || provider.data;
  if (!merchant) return NextResponse.json({ error: 'Merchant is unavailable.' }, { status: 404 });
  const { data, error } = await database.from('customer_enquiries').insert({
    customer_id: session.userId, target_merchant_id: merchant.id,
    enquiry_type: provider.data ? 'service_request' : 'product_quote',
    enquiry_message: `${body.requirement}\nContact: ${body.customerName}, ${body.customerPhone}\nLocation: ${body.location}`,
    preferred_time: body.preferredTime || null,
  }).select('*, customer:customers(full_name,mobile_number)').single();
  if (error) return NextResponse.json({ error: 'Unable to save the enquiry.' }, { status: 400 });
  const notification = await database.from('notifications').insert({
    user_id: merchant.customer_id, title: 'New enquiry', message: body.requirement, action_url: `/business?tab=enquiries&business=${merchant.id}`,
  });
  return NextResponse.json({ success: true, enquiry: mapEnquiry(data, merchant), notificationSaved: !notification.error }, { status: 201 });
}
