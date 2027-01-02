import { loadGold } from '@/lib/supabase/goldBadge';
import { readCard, readPhotos } from '@/lib/priceCard';
import { sameBusiness } from '@/lib/businessOffers';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { mapProduct, publicAssetUrl } from '@/lib/supabase/catalog';
import { loadPublicListing } from '@/lib/supabase/publicCatalog';
import { LOCAL_CATEGORIES, LOCAL_POSTS, LOCAL_PRODUCTS, LOCAL_RETAILERS } from '@/lib/catalog/localCatalog';
import { directoryUnavailable, previewCatalogAllowed } from '@/lib/catalog/previewGate';

export const dynamic = 'force-dynamic';

type Database = NonNullable<ReturnType<typeof getSupabaseServiceClient>>;
const mapService = (row: Record<string, any>) => ({ id: row.id, slug: row.slug, name: row.service_name, price: Number(row.price_inr) || null, was: Number(row.original_price_inr) || 0, image: publicAssetUrl('product-images', row.image_paths?.[0]) });

/** Photos and price cards of a business; a shop and a service under one name share one page. */
const extrasOf = (...rows: (Record<string, any> | null | undefined)[]) => ({
  photos: [...new Set(rows.flatMap((row) => readPhotos(row?.photo_urls)))],
  cards: rows.map((row) => readCard(row?.price_card)).filter(Boolean),
});

/** The services of a shop that also offers them under the same name. */
async function servicesOf(database: Database, shop: Record<string, any>) {
  const found = await database.from('service_provider_profiles').select('*').eq('customer_id', shop.customer_id).eq('is_active', true).eq('approval_status', 'active');
  const provider = { data: (found.data || []).find((row) => row.business_id === shop.business_id && sameBusiness(shop.business_name, row.provider_name)) };
  if (!provider.data) return null;
  const rows = await database.from('services').select('*').eq('provider_id', provider.data.id).eq('is_active', true)
    .in('moderation_status', ['approved', 'published']).order('created_at', { ascending: false });
  return { providerId: provider.data.id as string, workingHours: provider.data.working_hours as string | null, services: (rows.data || []).map(mapService), row: provider.data };
}

/** The shop page a service provider shares, when both halves are one business. */
async function shopOf(database: Database, providerId: string) {
  const provider = await database.from('service_provider_profiles').select('*').eq('id', providerId).maybeSingle();
  if (!provider.data) return null;
  const shop = await database.from('retailer_profiles').select('*').eq('customer_id', provider.data.customer_id).eq('is_active', true).eq('kyc_status', 'approved');
  const match = (shop.data || []).find((row) => row.business_id === provider.data.business_id && sameBusiness(row.business_name, provider.data.provider_name));
  return match ? (match.id as string) : null;
}

/** A service provider has the same kind of page as a shop, with services in place of products. */
async function serviceBusiness(request: Request, database: Database, column: 'id' | 'slug', value: string): Promise<Response> {
  const provider = await loadPublicListing('provider', value);
  if (!provider || provider[column] !== value) return NextResponse.json({ error: 'Business not found.' }, { status: 404 });
  const shopId = await shopOf(database, provider.id);
  if (shopId) return GET(request, { params: Promise.resolve({ id: shopId }) });
  const [services, full] = await Promise.all([
    database.from('services').select('*').eq('provider_id', provider.id).eq('is_active', true)
      .in('moderation_status', ['approved', 'published']).order('created_at', { ascending: false }),
    database.from('service_provider_profiles').select('*').eq('id', provider.id).maybeSingle(),
  ]);
  if (services.error) return NextResponse.json({ error: 'Unable to load business records.' }, { status: 503 });
  return NextResponse.json({ business: {
    id: provider.id, slug: provider.slug, kind: 'service', name: provider.provider_name, followersCount: 0, description: provider.description,
    verified: true, goldBadge: (await loadGold(database, provider.id)).get(provider.id) || false, logo: publicAssetUrl('user-avatars', provider.profile_image_url), coverImage: full.data?.cover_image_url || null, category: provider.primary_category ? { name: provider.primary_category } : null,
    workingHours: provider.working_hours, areas: provider.service_localities || [], businessHours: null, temporarilyClosed: false,
    branches: [{ id: provider.id, address: '', city: provider.city, phone: provider.contact_phone, hours: [] }],
    products: [],
    services: services.data.map(mapService),
    ...extrasOf(full.data),
    offers: [], reviews: [], posts: [],
  } });
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await params;
  const isUuid = z.string().uuid().safeParse(id).success;
  const isSlug = !isUuid && id.length <= 180 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id);
  if (!isUuid && !isSlug) return NextResponse.json({ error: 'Business not found.' }, { status: 404 });

  const database = getSupabaseServiceClient();
  if (!database) {
    if (!previewCatalogAllowed()) return directoryUnavailable();
    const row = LOCAL_RETAILERS.find((r) => (isUuid ? r.id === id : r.slug === id));
    if (!row) return NextResponse.json({ error: 'Business not found.' }, { status: 404 });
    const cat = LOCAL_CATEGORIES.find((c) => c.name.toLowerCase() === row.primary_category.toLowerCase()) || null;
    const products = LOCAL_PRODUCTS.filter((p) => p.retailer_id === row.id).map(mapProduct);
    const posts = LOCAL_POSTS.filter((p) => p.businessId === row.id);
    return NextResponse.json({
      business: {
        id: row.id,
        slug: row.slug,
        name: row.business_name,
        followersCount: 148,
        description: row.description,
        verified: true,
        logo: row.logo_url,
        coverImage: row.cover_image_url,
        category: cat ? { id: cat.id, name: cat.name, slug: cat.slug } : null,
        branches: [
          {
            id: row.id,
            address: row.address_line,
            city: row.city,
            phone: row.contact_phone,
            pincode: row.pincode,
            latitude: row.latitude,
            longitude: row.longitude,
            hours: [],
          },
        ],
        products,
        services: [],
        offers: [],
        reviews: [],
        posts,
      },
    });
  }

  const profile = await database
    .from('retailer_profiles')
    .select('*')
    .eq(isUuid ? 'id' : 'slug', id)
    .eq('is_active', true)
    .eq('kyc_status', 'approved')
    .maybeSingle();
  if (profile.error) return NextResponse.json({ error: 'Unable to load business.' }, { status: 503 });
  if (!profile.data) return serviceBusiness(_request, database, isUuid ? 'id' : 'slug', id);
  const businessId = profile.data.id;
  const [gold, also, products, branches, categories, followers] = await Promise.all([
    loadGold(database, businessId),
    servicesOf(database, profile.data),
    database.from('products').select('*').eq('retailer_id', businessId).eq('is_active', true).in('moderation_status', ['approved', 'published']),
    database.from('retailer_branches').select('*').eq('retailer_id', businessId).eq('is_active', true),
    database.from('categories').select('id, name, slug').eq('name', profile.data.primary_category).maybeSingle(),
    database.from('shop_follows').select('retailer_id', { count: 'exact', head: true }).eq('retailer_id', businessId),
  ]);
  if (products.error || branches.error || categories.error || followers.error) return NextResponse.json({ error: 'Unable to load business records.' }, { status: 503 });
  const row = profile.data;
  return NextResponse.json({ business: {
    id: row.id, slug: row.slug, name: row.business_name, followersCount: followers.count || 0, description: row.description, verified: true, goldBadge: gold.get(row.id) || false,
    logo: row.logo_url, coverImage: row.cover_image_url, category: categories.data || (row.primary_category ? { name: row.primary_category } : null),
    businessHours: row.business_hours || null,
    temporarilyClosed: Boolean(row.temporarily_closed),
    branches: [{ id: row.id, address: row.address_line, city: row.city, phone: row.contact_phone,
      pincode: row.pincode, latitude: row.latitude, longitude: row.longitude, hours: [] },
      ...branches.data.map(branch => ({ id: branch.id, name: branch.branch_name, address: branch.address_line,
        city: branch.city, phone: branch.contact_phone, latitude: branch.latitude, longitude: branch.longitude, hours: [] }))],
    products: products.data.map(mapProduct), services: also?.services || [], providerId: also?.providerId, workingHours: also?.workingHours, ...extrasOf(row, also?.row), offers: [], reviews: [], posts: [],
  } });
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) return NextResponse.json({ error: 'Invalid business ID.' }, { status: 400 });
  const database = getSupabaseServiceClient();
  if (!database) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  const parsed = z.object({
    name: z.string().trim().min(2).optional(), description: z.string().optional(),
    gstin: z.string().optional(), logo: z.string().optional(), coverImage: z.string().optional(),
  }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid profile fields.' }, { status: 400 });
  const body = parsed.data;
  const patch = Object.fromEntries(Object.entries({
    business_name: body.name, description: body.description, gstin: body.gstin,
    logo_url: body.logo, cover_image_url: body.coverImage,
  }).filter(([, value]) => value !== undefined));
  let query = database.from('retailer_profiles').update(patch).eq('id', id);
  query = query.eq('customer_id', session.userId);
  const { data, error } = await query.select().single();
  if (error) return NextResponse.json({ error: 'Unable to update this business.' }, { status: 400 });
  return NextResponse.json({ success: true, business: data });
}
