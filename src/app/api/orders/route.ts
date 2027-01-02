import { ownHalf } from '@/lib/supabase/ownBusiness';
import { randomUUID } from 'crypto';
import { after, NextResponse } from 'next/server';
import { deliverPushes } from '@/lib/push';
import { z } from 'zod';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { mapOrder } from '@/lib/supabase/catalog';
import { createPreviewOrder, getPreviewOrders, updatePreviewOrderStatus } from '@/lib/catalog/previewStore';
import { afterOrderMove } from '@/lib/supabase/orderNews';
import { directoryUnavailable, previewCatalogAllowed } from '@/lib/catalog/previewGate';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const database = getSupabaseServiceClient();
  if (!database) {
    if (!previewCatalogAllowed()) return directoryUnavailable();
    let orders = getPreviewOrders();
    const orderNumber = params.get('orderNumber');
    const id = params.get('id');
    if (orderNumber) orders = orders.filter((o) => o.orderNumber === orderNumber);
    if (id) orders = orders.filter((o) => o.id === id);
    return NextResponse.json({ dbConnected: true, previewMode: true, orders });
  }
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in to view orders.' }, { status: 401 });
  const scope = params.get('scope');
  let query = database.from('orders').select('*, items:order_items(*), history:order_status_logs(*), retailer:retailer_profiles(id,business_name)');
  if (scope === 'admin') {
    if (!session.roles.some(role => role === 'admin' || role === 'super_admin')) return NextResponse.json({ error: 'Access denied.' }, { status: 403 });
  } else if (scope === 'retailer') {
    const profile = await ownHalf(database, 'products', session.userId);
    if (profile.error) return NextResponse.json({ error: 'Unable to verify retailer ownership.' }, { status: 503 });
    if (!profile.data) return NextResponse.json({ dbConnected: true, orders: [] });
    query = query.eq('retailer_id', profile.data.id);
  } else {
    query = query.eq('customer_id', session.userId);
  }
  if (params.get('orderNumber')) query = query.eq('order_number', params.get('orderNumber')!);
  if (params.get('id')) query = query.eq('id', params.get('id')!);
  const { data, error } = await query.order('created_at', { ascending: false }).limit(100);
  if (error) return NextResponse.json({ error: 'Unable to load orders.' }, { status: 503 });
  return NextResponse.json({ dbConnected: true, orders: data.map(mapOrder) });
}

const orderSchema = z.object({
  customerName: z.string().trim().min(2, 'Name must be at least 2 characters.').max(100).refine(v => /[a-zA-Z]/.test(v), 'Enter a valid name.'),
  customerPhone: z.string().trim().transform(v => v.replace(/[\s\-()]/g, '')).refine(v => /^(?:\+91)?[6-9]\d{9}$|^\+?[1-9]\d{9,14}$/.test(v), 'Enter a valid 10-digit phone number.'),
  deliveryAddress: z.string().trim().min(5, 'Address must be at least 5 characters.').max(300).refine(v => /[a-zA-Z]{2,}/.test(v), 'Enter a valid street/area address.'),
  city: z.string().trim().min(2).max(80).refine(v => /^[a-zA-Z\s.\-]{2,80}$/.test(v), 'Enter a valid city name.'),
  paymentMethod: z.enum(['cod', 'in_store_pickup','card']).default('in_store_pickup'),
  couponCode: z.string().trim().max(40).default(''),
  idempotencyKey: z.string().uuid().optional(),
  items: z.array(z.object({
    productId: z.string().uuid(), variantId: z.string().uuid().optional(),
    quantity: z.number().int().min(1).max(10),
  })).min(1).max(100),
});

export async function POST(request: Request) {
  after(deliverPushes);
  const parsed = orderSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Complete the delivery details and select valid items and payment method.', issues: parsed.error.issues }, { status: 400 });
  const body = parsed.data;
  const key = body.idempotencyKey || request.headers.get('Idempotency-Key') || randomUUID();
  if (!z.string().uuid().safeParse(key).success) return NextResponse.json({ error: 'Invalid checkout key.' }, { status: 400 });
  const database = getSupabaseServiceClient();
  if (!database) {
    if (!previewCatalogAllowed()) return directoryUnavailable();
    const order = createPreviewOrder({
      customerName: body.customerName,
      customerPhone: body.customerPhone,
      deliveryAddress: body.deliveryAddress,
      city: body.city,
      paymentMethod: body.paymentMethod,
      items: body.items.map((item) => ({ productId: item.productId, quantity: item.quantity })),
    });
    return NextResponse.json({ success: true, previewMode: true, orders: [order], idempotencyKey: key });
  }
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in to place an order.' }, { status: 401 });
  if(body.paymentMethod==='card'&&(!process.env.RAZORPAY_KEY_ID||!process.env.RAZORPAY_KEY_SECRET||!process.env.RAZORPAY_WEBHOOK_SECRET))return NextResponse.json({error:'Online payments are not configured yet.'},{status:503});
  const { data, error } = await database.rpc('needora_create_orders', {
    p_customer_id: session.userId, p_items: body.items,
    p_shipping_address: { customerName: body.customerName, customerPhone: body.customerPhone,
      address: body.deliveryAddress, city: body.city },
    p_payment_method: body.paymentMethod, p_request_key: key, p_coupon_code: body.couponCode,
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ success: true, orders: data.map(mapOrder), idempotencyKey: key });
}

export async function PATCH(request: Request) {
  after(deliverPushes);
  const parsed = z.object({
    orderId: z.string().uuid(),
    status: z.enum(['accepted', 'rejected', 'confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled']),
    note: z.string().max(2000).default(''),
  }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid order update.' }, { status: 400 });
  const body = parsed.data;
  const status = body.status === 'accepted' ? 'confirmed' : body.status === 'rejected' ? 'cancelled' : body.status;
  const database = getSupabaseServiceClient();
  if (!database) {
    if (!previewCatalogAllowed()) return directoryUnavailable();
    const order = updatePreviewOrderStatus(body.orderId, status, body.note);
    if (!order) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    return NextResponse.json({ success: true, order, message: 'Order status updated.' });
  }
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const before = await database.from('orders').select('order_status').eq('id', body.orderId).maybeSingle();
  const { data, error } = await database.rpc('needora_update_order', {
    p_actor_id: session.userId, p_order_id: body.orderId, p_status: status, p_note: body.note,
  });
  if (error) {
    const reason = /Invalid order status transition/.test(error.message)
      ? 'This order has already moved on. Refresh to see its current step.'
      : /access denied/i.test(error.message)
        ? 'Only the shop that received this order can update it.'
        : /not found/i.test(error.message)
          ? 'This order no longer exists.'
          : /Customers can cancel/.test(error.message)
            ? error.message
            : 'The order could not be updated. Please try again.';
    if (reason.startsWith('The order could not')) console.error('Order update failed:', error);
    return NextResponse.json({ error: reason }, { status: /access denied/i.test(error.message) ? 403 : 409 });
  }
  // The same step sent twice changes nothing, so nobody is told twice.
  if (before.data?.order_status !== status) await afterOrderMove(database, data, session.userId).catch((reason) => console.error('Order news not sent:', reason));
  return NextResponse.json({ success: true, order: mapOrder(data), message: 'Order status updated.' });
}
