import { loadGold } from '@/lib/supabase/goldBadge';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { mapProduct, publicAssetUrl } from '@/lib/supabase/catalog';
import { loadPublicListing } from '@/lib/supabase/publicCatalog';
import { LOCAL_CATEGORIES, LOCAL_POSTS, LOCAL_PRODUCTS, LOCAL_RETAILERS } from '@/lib/catalog/localCatalog';
import { directoryUnavailable, previewCatalogAllowed } from '@/lib/catalog/previewGate';

export const dynamic = 'force-dynamic';

/** A service provider has the same kind of page as a shop, with services in place of products. */
async function serviceBusiness(database: NonNullable<ReturnType<typeof getSupabaseServiceClient>>, column: 'id' | 'slug', value: string) {
  const provider = await loadPublicListing('provider', value);
  if (!provider || provider[column] !== value) return NextResponse.json({ error: 'Business not found.' }, { status: 404 });
  const services = await database.from('services').select('*').eq('provider_id', provider.id).eq('is_active', true)
    .in('moderation_status', ['approved', 'published']).order('created_at', { ascending: false });
  if (services.error) return NextResponse.json({ error: 'Unable to load business records.' }, { status: 503 });
  return NextResponse.json({ business: {
    id: provider.id, slug: provider.slug, kind: 'service', name: provider.provider_name, followersCount: 0, description: provider.description,
    verified: true, goldBadge: (await loadGold(database, provider.id)).has(provider.id), logo: publicAssetUrl('user-avatars', provider.profile_image_url), coverImage: null, category: provider.primary_category ? { name: provider.primary_category } : null,
    workingHours: provider.working_hours, areas: provider.service_localities || [], businessHours: null, temporarilyClosed: false,
    branches: [{ id: provider.id, address: '', city: provider.city, phone: provider.contact_phone, hours: [] }],
    products: [],
    services: services.data.map(row => ({ id: row.id, slug: row.slug, name: row.service_name, price: Number(row.price_inr) || null, image: publicAssetUrl('product-images', row.image_paths?.[0]) })),
    offers: [], reviews: [], posts: [],
  } });
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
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
  if (!profile.data) return serviceBusiness(database, isUuid ? 'id' : 'slug', id);
  const businessId = profile.data.id;
  const [products, branches, categories, followers] = await Promise.all([
    database.from('products').select('*').eq('retailer_id', businessId).eq('is_active', true).in('moderation_status', ['approved', 'published']),
    database.from('retailer_branches').select('*').eq('retailer_id', businessId).eq('is_active', true),
    database.from('categories').select('id, name, slug').eq('name', profile.data.primary_category).maybeSingle(),
    database.from('shop_follows').select('retailer_id', { count: 'exact', head: true }).eq('retailer_id', businessId),
  ]);
  if (products.error || branches.error || categories.error || followers.error) return NextResponse.json({ error: 'Unable to load business records.' }, { status: 503 });
  const row = profile.data;
  return NextResponse.json({ business: {
    id: row.id, slug: row.slug, name: row.business_name, followersCount: followers.count || 0, description: row.description, verified: true, goldBadge: Boolean(row.is_gold),
    logo: row.logo_url, coverImage: row.cover_image_url, category: categories.data,
    businessHours: row.business_hours || null,
    temporarilyClosed: Boolean(row.temporarily_closed),
    branches: [{ id: row.id, address: row.address_line, city: row.city, phone: row.contact_phone,
      pincode: row.pincode, latitude: row.latitude, longitude: row.longitude, hours: [] },
      ...branches.data.map(branch => ({ id: branch.id, name: branch.branch_name, address: branch.address_line,
        city: branch.city, phone: branch.contact_phone, latitude: branch.latitude, longitude: branch.longitude, hours: [] }))],
    products: products.data.map(mapProduct), services: [], offers: [], reviews: [], posts: [],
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
