import { loadGold, loadServiceTypes, type BadgeLevel } from '@/lib/supabase/goldBadge';
import { NextRequest, NextResponse } from 'next/server';
import { GET as synchronizedDiscovery } from '@/app/api/sync/discovery/route';
import { publicAssetUrl } from '@/lib/supabase/catalog';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { loadListingSignals } from '@/lib/supabase/listingSignals';
import { LOCAL_EVENTS } from '@/lib/catalog/localCatalog';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const response = await synchronizedDiscovery(request);
  const catalog = await response.json();
  if (!response.ok) return NextResponse.json(catalog, { status: response.status });
  const database = getSupabaseServiceClient();
  const [events, signals, gold, types] = await Promise.all([
    database
      ? database.from('events').select('*').eq('is_published', true).order('starts_at', { ascending: false }).limit(40)
      : { data: LOCAL_EVENTS, error: null },
    database ? loadListingSignals(database) : null,
    database ? loadGold(database) : new Map<string, BadgeLevel>(),
    database ? loadServiceTypes(database) : new Map<string, string>(),
  ]);
  // Preview listings are invented, so they are never marked as verified.
  const sample = Boolean(catalog.previewMode);
  if (events.error) return NextResponse.json({ error: 'Unable to load events.' }, { status: 503 });
  const shops = (catalog.retailers || []).map((row: Record<string, any>) => {
    const isVerified = !sample && row.verified !== false && row.verification_status !== 'pending' && row.verification_status !== 'rejected';
    return {
      id: row.id, slug: row.slug, name: row.business_name, businessType: 'retailer',
      category: row.primary_category, verified: isVerified, goldBadge: gold.get(row.id) || false, city: row.city,
      address: row.address_line, latitude: row.latitude, longitude: row.longitude,
      phone: row.contact_phone || '', pincode: row.pincode, description: row.description || '',
      coverImage: row.cover_image_url || row.logo_url, sample,
      rating: signals?.ratings.get(row.id)?.rating ?? null, reviewsCount: signals?.ratings.get(row.id)?.count ?? 0,
      openState: signals?.openStates.get(row.id) ?? null, sponsored: signals?.sponsored.has(row.id) ?? false,
      productsCount: catalog.products.filter((product: Record<string, any>) => product.retailer_id === row.id).length,
    };
  });
  return NextResponse.json({
    dbConnected: catalog.dbConnected,
    previewMode: Boolean(catalog.previewMode),
    shops,
    products: (catalog.products || []).map((row: Record<string, any>) => {
      const shop = shops.find((item: Record<string, any>) => item.id === row.retailer_id);
      const isVerified = Boolean(shop?.verified);
      return {
        id: row.id, slug: row.slug, name: row.product_name, brand: row.brand, category: row.category, subcategory: row.sub_category || '',
        description: row.description, price: Number(row.base_price), originalPrice: row.mrp,
        availabilityStatus: row.in_stock && row.is_available ? 'available' : 'out_of_stock',
        image: publicAssetUrl('product-images', row.image_paths?.[0]) || null, variants: [],
        shopId: shop?.id, shopSlug: shop?.slug || shop?.id, shopName: shop?.name,
        shopCity: shop?.city, shopAddress: shop?.address,
        verified: isVerified, goldBadge: Boolean(shop?.goldBadge), sample, shopPhone: shop?.phone || '',
        rating: signals?.products.get(row.id)?.rating ?? null, reviewsCount: signals?.products.get(row.id)?.count ?? 0,
        latitude: shop?.latitude, longitude: shop?.longitude,
      };
    }),
    services: (catalog.services || []).map((row: Record<string, any>) => {
      const provider = catalog.providers.find((item: Record<string, any>) => item.id === row.provider_id);
      const isVerified = !sample && Boolean(provider) && provider.verified !== false && provider.verification_status !== 'pending' && provider.verification_status !== 'rejected';
      const review = signals?.ratings.get(row.provider_id);
      return {
        id: row.id, slug: row.slug, name: row.service_name, description: row.description || row.additional_charges_note, category: row.category, subcategory: types.get(row.id) || '', image: publicAssetUrl('product-images', row.image_paths?.[0]),
        skills: provider?.skills || [], priceRange: String(row.price_inr), originalPrice: row.original_price_inr ?? null,
        businessId: row.provider_id, providerSlug: provider?.slug, providerName: provider?.provider_name,
        businessName: provider?.provider_name, city: provider?.city, address: provider?.workshop_address,
        phone: provider?.contact_phone || '', sample, rating: review?.rating ?? null, reviewsCount: review?.count ?? 0,
        verified: isVerified, goldBadge: gold.get(row.provider_id) || false,
        latitude: provider?.latitude, longitude: provider?.longitude, serviceAreas: provider?.service_localities || [],
      };
    }),
    reels: (catalog.reels || []).map((row: Record<string, any>) => {
      const shop = shops.find((item: Record<string, any>) => item.id === row.retailer_id);
      return {
        ...row,
        businessName: shop?.name || catalog.providers?.find((p: Record<string, any>) => p.id === row.provider_id)?.provider_name,
        businessSlug: shop?.slug || row.retailer_id || row.provider_id,
      };
    }),
    // Newest are read first, so old events never push out the coming ones.
    events: [...(events.data || [])].reverse(),
  });
}
