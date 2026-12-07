import {ownerNotifications} from '@/lib/supabase/ownerNotifications';
import { NextRequest, NextResponse } from 'next/server';
import { GET as loadRetailer, POST as mutateRetailer } from '@/app/api/sync/retailer/route';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { authorizeUserAction } from '@/lib/rbac';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import {mapEnquiry} from '@/lib/supabase/enquiries';
import { mapProduct, mapReel, mapOrder } from '@/lib/supabase/catalog';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const response = await loadRetailer(request);
  const data = await response.json();
  if (!response.ok) return NextResponse.json(data, { status: response.status });
  const database = getSupabaseServiceClient();
  const profile = data.profile;
  let notifications;try{notifications=profile?await ownerNotifications(profile.customer_id):[];}catch{return NextResponse.json({error:'Unable to load partner notifications.'},{status:503});}
  const orders = database && profile
    ? await database.from('orders').select('*, items:order_items(*), history:order_status_logs(*)').eq('retailer_id', profile.id).order('created_at', { ascending: false }).limit(50)
    : { data: [], error: null };
  if (orders.error) return NextResponse.json({ error: 'Unable to load orders.' }, { status: 503 });
  return NextResponse.json({
    dbConnected: data.dbConnected,
    shop: profile ? {
      id: profile.id, name: profile.business_name, slug: profile.id,
      description: profile.description, category: profile.primary_category,
      logo: profile.logo_url, coverImage: profile.cover_image_url, gstin: profile.gstin,
      verified: profile.kyc_status === 'approved', status: profile.is_active ? 'active' : 'suspended',
      kycStatus: profile.kyc_status,
      branch: { address: profile.address_line, city: profile.city, pincode: profile.pincode, latitude: profile.latitude, longitude: profile.longitude },
      documents: profile.kyc_document_path ? [{ fileUrl: profile.kyc_document_path, reviewStatus: profile.kyc_status }] : [],
    } : null,
    products: (data.products || []).map(mapProduct),
    reels: (data.reels || []).map(mapReel),
    orders: (orders.data || []).map(mapOrder),
    enquiries: (data.enquiries || []).map((row:Record<string,any>)=>mapEnquiry(row,profile)),
    notifications,
    stats: {
      productListings: data.products?.length || 0, customerEnquiries: data.enquiries?.length || 0,
      ordersCount: orders.data?.length || 0,
    },
  });
}

export async function POST(request: NextRequest) {
  const session = await getServerUnifiedSession();
  const authorization = authorizeUserAction(session, { requiredRoles: ['retailer_partner'], requireActivePartnerStatus: 'retailer' });
  if (!authorization.authorized) return NextResponse.json({ error: authorization.reason }, { status: authorization.status });
  const database = getSupabaseServiceClient();
  if (!database) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  const { data: profile, error: profileError } = await database.from('retailer_profiles').select('*').eq('customer_id', session!.userId).single();
  if (profileError || !profile) return NextResponse.json({ error: 'Retailer profile unavailable.' }, { status: 404 });
  const body = await request.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  const payload = body.payload || {};
  let result;
  if (body.action === 'update_shop_profile') {
    result = await database.from('retailer_profiles').update({
      business_name: payload.name || profile.business_name,
      description: payload.description ?? profile.description,
      logo_url: payload.logo ?? profile.logo_url, cover_image_url: payload.coverImage ?? profile.cover_image_url,
    }).eq('id', profile.id);
  } else if (body.action === 'update_shop_location') {
    const latitude = Number(payload.latitude ?? profile.latitude);
    const longitude = Number(payload.longitude ?? profile.longitude);
    result = await database.from('retailer_profiles').update({
      address_line: payload.address || profile.address_line, city: payload.city || profile.city,
      latitude, longitude, location: `SRID=4326;POINT(${longitude} ${latitude})`,
    }).eq('id', profile.id);
  } else if (body.action === 'delete_product') {
    if (!body.targetId) return NextResponse.json({ error: 'Select a product.' }, { status: 400 });
    result = await database.from('products').update({ is_active: false, moderation_status: 'archived' })
      .eq('id', body.targetId).eq('retailer_id', profile.id);
  } else {
    const translated = {
      ...payload,
      id: body.targetId,
      product_name: payload.name,
      category: payload.categorySlug,
      base_price: payload.sellingPrice,
      mrp: payload.originalPrice ?? payload.sellingPrice,
      stock_qty: payload.stockQuantity,
      is_available: payload.stockQuantity == null ? undefined : Number(payload.stockQuantity) > 0,
      video_storage_path: payload.videoUrl,
      thumbnail_storage_path: payload.thumbnailUrl,
    };
    const response = await mutateRetailer(new NextRequest(request.url, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: body.action, payload: translated }),
    }));
    const data = await response.json();
    return NextResponse.json({ ...data, success: response.ok, message: response.ok ? 'Changes saved.' : data.error }, { status: response.status });
  }
  if (result.error) return NextResponse.json({ error: 'Unable to save changes.' }, { status: 400 });
  return NextResponse.json({ success: true, message: 'Changes saved.' });
}
