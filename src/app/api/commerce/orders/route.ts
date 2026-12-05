import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { revalidateServerUnifiedSession } from '@/lib/auth/unifiedSession';

const VALID_COUPONS: Record<string, { type: 'percentage' | 'flat'; value: number }> = {
  NEEDORA10: { type: 'percentage', value: 10 },
  LOCAL500: { type: 'flat', value: 500 },
  WELCOME250: { type: 'flat', value: 250 },
};

export async function POST(req: NextRequest) {
  const session = await revalidateServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required to create an order.' }, { status: 401 });
  }
  let body: {
    items?: Array<{ id: string; title: string; price: number; quantity: number; sellerName?: string }>;
    couponCode?: string;
    shippingAddress?: Record<string, string>;
    paymentMethod?: string;
    customerName?: string;
    customerEmail?: string;
    customerPhone?: string;
  } = {};

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid order payload' }, { status: 400 });
  }

  const items = Array.isArray(body.items) ? body.items : [];
  if (items.length === 0) {
    return NextResponse.json({ error: 'Cart is empty.' }, { status: 400 });
  }

  // Server-authoritative totals calculation
  const subtotal = items.reduce(
    (sum, item) => sum + Math.max(0, Number(item.price || 0)) * Math.max(1, Number(item.quantity || 1)),
    0
  );

  let discount = 0;
  const code = (body.couponCode || '').trim().toUpperCase();
  if (code && VALID_COUPONS[code]) {
    const c = VALID_COUPONS[code];
    discount = c.type === 'percentage' ? Math.round((subtotal * c.value) / 100) : Math.min(subtotal, c.value);
  }

  const deliveryFee = subtotal >= 1999 || body.paymentMethod === 'in_store_pickup' ? 0 : 49;
  const total = Math.max(0, subtotal - discount + deliveryFee);
  const orderNumber = `ORD-ND-${Math.floor(100000 + Math.random() * 899999)}`;
  // Online payments MUST be verified via /api/payments/create-order + /api/payments/verify (never mark paid here)
  const paymentStatus = 'pending';

  const orderRecord = {
    id: orderNumber,
    orderNumber,
    createdAt: new Date().toISOString(),
    customerName: body.customerName || 'Needora Customer',
    customerPhone: body.customerPhone || '',
    shippingAddress: body.shippingAddress || {},
    items,
    subtotalInr: subtotal,
    discountInr: discount,
    deliveryFeeInr: deliveryFee,
    totalInr: total,
    couponCode: code || null,
    paymentMethod: body.paymentMethod || 'upi',
    paymentStatus,
    orderStatus: 'placed',
    trackingSteps: [
      { key: 'placed', label: 'Order Placed', completed: true, time: new Date().toLocaleTimeString() },
      { key: 'confirmed', label: 'Store Confirmed', completed: true, time: 'Just now' },
      { key: 'packed', label: 'Packed at Local Store', completed: false, time: 'Pending' },
      { key: 'out_for_delivery', label: 'Out for Local Delivery / Pickup Ready', completed: false, time: 'Estimated Today' },
      { key: 'delivered', label: 'Delivered / Picked Up', completed: false, time: '—' },
    ],
  };

  const supabase = getSupabaseServiceClient();
  if (supabase) {
    try {
      await supabase.from('payments').insert({
        gateway: body.paymentMethod === 'upi' || body.paymentMethod === 'card' ? 'razorpay' : 'offline',
        amount_inr: total,
        status: 'created',
        metadata: { orderNumber, itemCount: items.length },
      });
    } catch {
      // Safe non-fatal fallback
    }
  }

  return NextResponse.json({ success: true, order: orderRecord });
}
