import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { filterLocalCatalog } from '@/lib/catalog/localCatalog';
import { DEFAULT_CMS_STATE } from '@/lib/cmsDefaults';
import { directoryUnavailable, previewCatalogAllowed } from '@/lib/catalog/previewGate';

export const dynamic = 'force-dynamic';

/**
 * Single Public Discovery Endpoint backed by Supabase PostgreSQL (with local Nidamanuru/Vijayawada preview catalog fallback when Supabase env vars are not set).
 */
export async function GET(req: NextRequest) {
  const city = (req.nextUrl.searchParams.get('city') || '').trim();
  const q = (req.nextUrl.searchParams.get('q') || '').trim();
  const category = (req.nextUrl.searchParams.get('category') || '').trim();

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    if (!previewCatalogAllowed()) return directoryUnavailable();
    const local = filterLocalCatalog({ city, q, category });
    return NextResponse.json({
      dbConnected: false,
      previewMode: true,
      categories: local.categories,
      retailers: local.retailers,
      products: local.products,
      providers: local.providers,
      services: local.services,
      reels: local.reels,
      reviews: local.reviews,
      cms: DEFAULT_CMS_STATE,
    });
  }

  try {
    let retQ = supabase
      .from('retailer_profiles')
      .select('id, slug, business_name, primary_category, address_line, city, state, pincode, latitude, longitude, kyc_status, is_active, description, contact_phone, logo_url, cover_image_url')
      .eq('kyc_status', 'approved')
      .eq('is_active', true)
      .limit(1000);
    if (city) retQ = retQ.ilike('city', `%${city.split(',')[0].trim()}%`);

    let prodQ = supabase
      .from('products')
      .select('id, slug, retailer_id, product_name, brand, category, sub_category, description, base_price, mrp, is_available, in_stock, is_active, moderation_status, image_paths, stock_qty, updated_at')
      .eq('is_active', true)
      .in('moderation_status', ['approved', 'published'])
      .order('updated_at', { ascending: false })
      .limit(1000);
    if (q) prodQ = prodQ.ilike('product_name', `%${q}%`);
    if (category) prodQ = prodQ.ilike('category', `%${category}%`);

    let provQ = supabase
      .from('service_provider_profiles')
      .select('id, slug, provider_name, primary_category, skills, workshop_address, city, state, latitude, longitude, is_online, approval_status, is_active, operating_radius_km, description, contact_phone, working_hours')
      .eq('approval_status', 'active')
      .eq('is_active', true)
      .limit(1000);
    if (city) provQ = provQ.ilike('city', `%${city.split(',')[0].trim()}%`);

    let srvQ = supabase
      .from('services')
      .select('id, slug, provider_id, service_name, category, description, image_paths, price_inr, additional_charges_note, is_active, moderation_status')
      .eq('is_active', true)
      .in('moderation_status', ['approved', 'published'])
      .limit(1000);
    if (q) srvQ = srvQ.ilike('service_name', `%${q}%`);
    if (category) srvQ = srvQ.ilike('category', `%${category}%`);

    const [catRes, retRes, prodRes, provRes, srvRes, reelRes, revRes, cmsRes] = await Promise.all([
      supabase.from('categories').select('*').eq('is_active', true).order('display_order', { ascending: true }),
      retQ,
      prodQ,
      provQ,
      srvQ,
      supabase
        .from('product_reels')
        .select('*')
        .eq('is_active', true)
        .in('moderation_status', ['approved', 'published'])
        .order('created_at', { ascending: false })
        .limit(1000),
      supabase
        .from('service_reviews')
        .select('*')
        .eq('is_approved', true)
        .order('created_at', { ascending: false })
        .limit(1000),
      supabase
        .from('cms_settings')
        .select('published_value')
        .eq('config_key', 'platform_cms_v4')
        .maybeSingle(),
    ]);

    for (const result of [catRes, retRes, prodRes, provRes, srvRes, reelRes, revRes, cmsRes]) {
      if (result.error) throw result.error;
    }
    const approvedRetailerIds = new Set((retRes.data || []).map((r) => r.id));
    const approvedProviderIds = new Set((provRes.data || []).map((r) => r.id));
    const filteredProducts = (prodRes.data || []).filter((p) => approvedRetailerIds.has(p.retailer_id));
    const filteredReels = (reelRes.data || []).filter((rl) => approvedRetailerIds.has(rl.retailer_id) || approvedProviderIds.has(rl.provider_id));

    return NextResponse.json({
      dbConnected: true,
      categories: catRes.data || [],
      retailers: retRes.data || [],
      products: filteredProducts,
      providers: provRes.data || [],
      services: (srvRes.data || []).filter(service => approvedProviderIds.has(service.provider_id)),
      reels: filteredReels,
      reviews: revRes.data || [],
      cms: cmsRes.data?.published_value || null,
    });
  } catch (err) {
    console.error('GET /api/sync/discovery error:', err);
    return NextResponse.json({ error: 'Unable to query synchronized discovery data.' }, { status: 500 });
  }
}
