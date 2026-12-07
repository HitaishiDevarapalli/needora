import { NextRequest, NextResponse } from 'next/server';
import { GET as synchronizedDiscovery } from '@/app/api/sync/discovery/route';
import { publicAssetUrl } from '@/lib/supabase/catalog';
import { getSupabaseServiceClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const response = await synchronizedDiscovery(request);
  const catalog = await response.json();
  if (!response.ok) return NextResponse.json(catalog, { status: response.status });
  const database = getSupabaseServiceClient();
  const events = database
    ? await database.from('events').select('*').eq('is_published', true).order('starts_at').limit(20)
    : { data: [], error: null };
  if (events.error) return NextResponse.json({ error: 'Unable to load events.' }, { status: 503 });
  const shops = (catalog.retailers || []).map((row: Record<string, any>) => ({
    id: row.id, slug: row.slug, name: row.business_name, businessType: 'retailer',
    category: row.primary_category, verified: true, city: row.city,
    address: row.address_line, latitude: row.latitude, longitude: row.longitude,
    phone: row.contact_phone || '', pincode: row.pincode, description: row.description || '',
    coverImage: row.cover_image_url || row.logo_url, hours: [], reviewsCount: 0,
    productsCount: catalog.products.filter((product: Record<string, any>) => product.retailer_id === row.id).length,
  }));
  return NextResponse.json({
    dbConnected: catalog.dbConnected,
    shops,
    products: (catalog.products || []).map((row: Record<string, any>) => {
      const shop = shops.find((item: Record<string, any>) => item.id === row.retailer_id);
      return {
        id: row.id, slug: row.slug, name: row.product_name, brand: row.brand, category: row.category,
        description: row.description, price: Number(row.base_price), originalPrice: row.mrp,
        availabilityStatus: row.in_stock && row.is_available ? 'available' : 'out_of_stock',
        image: publicAssetUrl('product-images', row.image_paths?.[0]) || null, variants: [],
        shopId: shop?.id, shopSlug: shop?.id, shopName: shop?.name,
        shopCity: shop?.city, shopAddress: shop?.address,
        latitude: shop?.latitude, longitude: shop?.longitude,
      };
    }),
    services: (catalog.services || []).map((row: Record<string, any>) => {
      const provider = catalog.providers.find((item: Record<string, any>) => item.id === row.provider_id);
      return {
        id: row.id, slug: row.slug, name: row.service_name, description: row.description || row.additional_charges_note, category: row.category, image: publicAssetUrl('product-images', row.image_paths?.[0]),
        skills: provider?.skills || [], priceRange: String(row.price_inr),
        businessId: row.provider_id, providerSlug: provider?.slug, providerName: provider?.provider_name,
        businessName: provider?.provider_name, city: provider?.city,
        latitude: provider?.latitude, longitude: provider?.longitude, serviceAreas: [],
      };
    }),
    reels: (catalog.reels || []).map((row: Record<string, any>) => ({
      ...row, businessName: shops.find((shop: Record<string, any>) => shop.id === row.retailer_id)?.name,
      businessSlug: row.retailer_id,
    })),
    events: events.data,
  });
}
