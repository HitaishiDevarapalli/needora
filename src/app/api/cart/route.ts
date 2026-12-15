import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { mapProduct } from '@/lib/supabase/catalog';
import { getPreviewCartLines, mutatePreviewCart } from '@/lib/catalog/previewStore';

export const dynamic = 'force-dynamic';

export async function GET() {
  const database = getSupabaseServiceClient();
  if (!database) {
    return NextResponse.json({
      authenticated: true,
      dbConnected: true,
      previewMode: true,
      items: getPreviewCartLines(),
    });
  }
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ authenticated: false, items: [] });
  const { data, error } = await database.from('product_cart_items')
    .select('*, product:products(*, retailer:retailer_profiles(id,business_name,city,address_line,contact_phone)), variant:product_variants(*)')
    .eq('customer_id', session.userId).order('created_at', { ascending: false });
  if (error) return NextResponse.json({ error: 'Unable to load the basket.' }, { status: 503 });
  return NextResponse.json({ authenticated: true, dbConnected: true, items: data.map(row => ({
    id: row.id, productId: row.product_id, variantId: row.variant_id, quantity: row.quantity,
    product: { ...mapProduct(row.product), business: {
      id: row.product.retailer.id, name: row.product.retailer.business_name, slug: row.product.retailer.id,
      city: row.product.retailer.city, address: row.product.retailer.address_line, phone: row.product.retailer.contact_phone,
    } },
    variant: row.variant ? { id: row.variant.id, name: row.variant.variant_label,
      priceInr: Number(row.variant.price_inr), stockQuantity: row.variant.stock_qty } : null,
  })) });
}

export async function POST(request: Request) {
  const parsed = z.object({
    action: z.enum(['add', 'update_qty', 'remove', 'clear']),
    productId: z.string().uuid().optional(), variantId: z.string().uuid().optional(),
    itemId: z.string().uuid().optional(), quantity: z.number().int().min(1).max(10).default(1),
  }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid basket operation.' }, { status: 400 });
  const database = getSupabaseServiceClient();
  const body = parsed.data;
  if (!database) {
    mutatePreviewCart({
      action: body.action,
      productId: body.productId,
      itemId: body.itemId,
      quantity: body.quantity,
    });
    return NextResponse.json({ success: true, previewMode: true, message: 'Basket updated.', items: getPreviewCartLines() });
  }
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in to manage your basket.' }, { status: 401 });
  const { error } = await database.rpc('needora_mutate_cart', {
    p_customer_id: session.userId, p_action: body.action,
    p_product_id: body.productId || null, p_variant_id: body.variantId || null,
    p_item_id: body.itemId || null, p_quantity: body.quantity,
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ success: true, message: 'Basket updated.' });
}
