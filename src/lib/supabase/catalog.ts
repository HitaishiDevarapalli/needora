// Response adapters preserve the site's camelCase API contract over Supabase rows.
export function publicAssetUrl(bucket: string, value?: string | null) {
  if (!value) return null;
  if (/^https?:\/\//.test(value) || value.startsWith('/')) return value;
  const root = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!root) return null;
  return `${root}/storage/v1/object/public/${bucket}/${value.split('/').map(encodeURIComponent).join('/')}`;
}

export function mapProduct(row: Record<string, any>) {
  return {
    id: row.id,
    slug: row.slug,
    businessId: row.retailer_id,
    name: row.product_name,
    brand: row.brand,
    categorySlug: row.category,
    description: row.description,
    indicativePrice: Number(row.base_price),
    originalPrice: row.mrp == null ? null : Number(row.mrp),
    stockQuantity: row.stock_qty,
    availabilityStatus: row.in_stock && row.is_available ? 'available' : 'out_of_stock',
    listingStatus: row.moderation_status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    images: (row.image_paths || []).map((url: string) => ({ media: { url: publicAssetUrl('product-images', url) } })),
  };
}

export function mapReel(row: Record<string, any>) {
  return {
    id: row.id,
    caption: row.caption,
    businessId: row.retailer_id || row.provider_id,
    reelType: row.provider_id ? 'service' : row.product_id ? 'product' : 'shop',
    publicationStatus: row.moderation_status,
    createdAt: row.created_at,
    media: [{ media: { url: publicAssetUrl('reels-videos', row.video_storage_path), videoMetadata: {
      playbackUrl: publicAssetUrl('reels-videos', row.video_storage_path), thumbnailUrl: publicAssetUrl('product-images', row.thumbnail_storage_path),
      duration: row.video_duration_seconds,
    } } }],
    _count: { likes: row.likes_count },
  };
}

export function mapOrder(row: Record<string, any>) {
  const shipping = row.shipping_address || {};
  return {
    id: row.id,
    orderNumber: row.order_number,
    customerId: row.customer_id,
    businessId: row.retailer_id,
    business: row.retailer ? { id: row.retailer.id, name: row.retailer.business_name } : null,
    customerName: shipping.customerName,
    customerPhone: shipping.customerPhone,
    deliveryAddress: shipping.address,
    city: shipping.city,
    subtotal: Number(row.subtotal_inr),
    totalAmount: Number(row.total_inr),
    totalInr: Number(row.total_inr),
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    status: row.order_status === 'placed' ? 'pending' : row.order_status === 'confirmed' ? 'accepted' : row.order_status,
    orderStatus: row.order_status,
    createdAt: row.created_at,
    items: (row.items || []).map((item: Record<string, any>) => ({
      id: item.id, productId: item.product_id, productName: item.product_name, title: item.product_name,
      variantId: item.variant_id, variantName: item.variant_name,
      unitPrice: Number(item.unit_price_inr), quantity: item.quantity,
    })),
    history: (row.history || []).map((entry: Record<string, any>) => ({
      id: entry.id, previousStatus: entry.previous_status, newStatus: entry.new_status,
      note: entry.note, createdAt: entry.created_at,
    })),
  };
}
