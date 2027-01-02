import { loadGold } from '@/lib/supabase/goldBadge';
import { ownHalf } from '@/lib/supabase/ownBusiness';
import {renameTogether} from '@/lib/supabase/businessName';
import {ownerNotifications} from '@/lib/supabase/ownerNotifications';
import { NextRequest, NextResponse } from 'next/server';
import { GET as loadRetailer, POST as mutateRetailer } from '@/app/api/sync/retailer/route';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { authorizeUserAction } from '@/lib/rbac';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import {mapEnquiry} from '@/lib/supabase/enquiries';
import { mapProduct, mapReel, mapOrder } from '@/lib/supabase/catalog';
import { LOCAL_PRODUCTS, LOCAL_REELS, LOCAL_RETAILERS } from '@/lib/catalog/localCatalog';
import { getPreviewEnquiries, getPreviewOrders } from '@/lib/catalog/previewStore';
import { directoryUnavailable, previewCatalogAllowed } from '@/lib/catalog/previewGate';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const database = getSupabaseServiceClient();
  if (!database) {
    if (!previewCatalogAllowed()) return directoryUnavailable();
    const shop = LOCAL_RETAILERS[0];
    const shopProducts = LOCAL_PRODUCTS.filter((p) => p.retailer_id === shop.id);
    const shopReels = LOCAL_REELS.filter((r) => r.retailer_id === shop.id);
    const orders = getPreviewOrders();
    const enquiries = getPreviewEnquiries();
    return NextResponse.json({
      dbConnected: true,
      previewMode: true,
      shop: {
        id: shop.id,
        name: shop.business_name,
        slug: shop.slug,
        description: shop.description,
        category: shop.primary_category,
        logo: shop.logo_url,
        coverImage: shop.cover_image_url,
        gstin: '37AABCN4821D1Z5',
        verified: true,
        status: 'active',
        kycStatus: 'approved',
        branch: {
          address: shop.address_line,
          locality: shop.city,
          city: shop.city,
          pincode: shop.pincode,
          latitude: shop.latitude,
          longitude: shop.longitude,
        },
        documents: [{ fileUrl: shop.cover_image_url, reviewStatus: 'approved' }],
      },
      products: shopProducts.map((p) => ({
        ...mapProduct(p),
        name: p.product_name,
        sellingPrice: p.base_price,
        originalPrice: p.mrp,
        stockQuantity: p.stock_qty,
      })),
      reels: shopReels.map(mapReel),
      orders,
      enquiries,
      notifications: [
        {
          id: 'ret-notif-1',
          title: 'Store verified & live',
          message: `${shop.business_name} is live on Needora discovery and Dora AI.`,
          isRead: false,
          createdAt: new Date().toISOString(),
        },
      ],
      stats: {
        productListings: shopProducts.length,
        customerEnquiries: enquiries.length,
        ordersCount: orders.length,
      },
    });
  }
  const response = await loadRetailer(request);
  const data = await response.json();
  if (!response.ok) return NextResponse.json(data, { status: response.status });
  const profile = data.profile;
  const [notifications, orders] = await Promise.all([
    profile ? ownerNotifications(profile.customer_id).catch(() => null) : [],
    profile
      ? database.from('orders').select('*, items:order_items(*), history:order_status_logs(*)').eq('retailer_id', profile.id).order('created_at', { ascending: false }).limit(50)
      : { data: [], error: null },
  ]);
  if (!notifications) return NextResponse.json({error:'Unable to load partner notifications.'},{status:503});
  if (orders.error) return NextResponse.json({ error: 'Unable to load orders.' }, { status: 503 });
  return NextResponse.json({
    dbConnected: data.dbConnected,
    shop: profile ? {
      id: profile.id, name: profile.business_name, slug: profile.id,
      description: profile.description, category: profile.primary_category,
      logo: profile.logo_url, coverImage: profile.cover_image_url, gstin: profile.gstin,
      websiteUrl: (profile as Record<string, any>).website_url || '',
      businessHours: (profile as Record<string, any>).business_hours || null,
      temporarilyClosed: Boolean((profile as Record<string, any>).temporarily_closed),
      verified: profile.kyc_status === 'approved', goldBadge: (await loadGold(database, profile.id)).get(profile.id) || false, status: profile.is_active ? 'active' : 'suspended',
      kycStatus: profile.kyc_status, reviewNote: profile.kyc_rejection_reason || null,
      branch: { address: profile.address_line, locality: profile.locality, city: profile.city, pincode: profile.pincode, latitude: profile.latitude, longitude: profile.longitude },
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
  const database = getSupabaseServiceClient();
  if (!database) {
    if (!previewCatalogAllowed()) return directoryUnavailable();
    return NextResponse.json({ success: true, previewMode: true, message: 'Changes saved in Retailer preview workspace.' });
  }
  const session = await getServerUnifiedSession();
  const authorization = authorizeUserAction(session, { requiredRoles: ['retailer_partner'], requireActivePartnerStatus: 'retailer' });
  if (!authorization.authorized) return NextResponse.json({ error: authorization.reason }, { status: authorization.status });
  const { data: profile, error: profileError } = await ownHalf(database, 'products', session!.userId);
  if (profileError || !profile) return NextResponse.json({ error: 'Retailer profile unavailable.' }, { status: 404 });
  const body = await request.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  const payload = body.payload || {};
  let result;
  if (body.action === 'update_shop_profile') {
    const baseUpdate = {
      business_name: payload.name || profile.business_name,
      description: payload.description ?? profile.description,
      logo_url: payload.logo ?? profile.logo_url,
      cover_image_url: payload.coverImage ?? profile.cover_image_url,
    };
    let combinedUpdate: Record<string, unknown> = { ...baseUpdate };
    if (payload.websiteUrl !== undefined) {
      combinedUpdate.website_url = payload.websiteUrl || null;
    }
    if (payload.businessHours && typeof payload.businessHours === 'object') {
      const hours = payload.businessHours as Record<string, { open?: string; close?: string; isClosed?: boolean }>;
      for (const value of Object.values(hours)) {
        if (!value.isClosed) {
          if (!/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/.test(String(value.open || '')) || !/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/.test(String(value.close || ''))) {
            return NextResponse.json({ error: 'Set valid opening and closing times for every open day.' }, { status: 400 });
          }
          if (String(value.close) <= String(value.open)) {
            return NextResponse.json({ error: 'Closing time must be later than opening time.' }, { status: 400 });
          }
        }
      }
      combinedUpdate = {
        ...combinedUpdate,
        business_hours: payload.businessHours,
        temporarily_closed: Boolean(payload.temporarilyClosed),
      };
    }
    // The website column arrives with a later migration. Never fail the whole save because of it.
    if (!('website_url' in profile)) {
      if (combinedUpdate.website_url) return NextResponse.json({ error: 'Website links are not available yet. Clear the website field and save again.' }, { status: 409 });
      delete combinedUpdate.website_url;
    }
    result = await database.from('retailer_profiles').update(combinedUpdate).eq('id', profile.id);
    if (!result.error) await renameTogether(database, profile.customer_id, 'products', profile.business_name, String(baseUpdate.business_name));
  } else if (body.action === 'update_shop_location') {
    const latitude = Number(payload.latitude ?? profile.latitude);
    const longitude = Number(payload.longitude ?? profile.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || (latitude === 0 && longitude === 0) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
      return NextResponse.json({ error: 'Valid non-zero shop coordinates are required.' }, { status: 400 });
    }
    result = await database.from('retailer_profiles').update({
      address_line: payload.address || profile.address_line, locality: payload.locality ?? profile.locality, city: payload.city || profile.city,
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
