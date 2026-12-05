import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { getRazorpayClient } from '@/lib/razorpay';

export const dynamic = 'force-dynamic';

const createOrderBodySchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .min(1),
  couponCode: z.string().optional(),
  paymentMethod: z.enum(['upi', 'card', 'netbanking']).default('upi'),
  shippingAddress: z
    .object({
      customerName: z.string().min(2),
      customerPhone: z.string().min(8),
      addressLine: z.string().min(4),
      city: z.string().optional().default('Vijayawada'),
      postalCode: z.string().optional().default('520010'),
    }),
});

/**
 * POST /api/payments/create-order
 * Authenticates customer, fetches authoritative product prices from Supabase PostgreSQL,
 * creates internal pending order + payment record, and creates a real Razorpay Test Mode Order.
 */
export async function POST(req: NextRequest) {
  const session = getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ error: 'Please sign in to place a paid order.' }, { status: 401 });
  }

  let body: z.infer<typeof createOrderBodySchema>;
  try {
    const parsed = createOrderBodySchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid order details.', issues: parsed.error.issues },
        { status: 400 }
      );
    }
    body = parsed.data;
  } catch {
    return NextResponse.json({ error: 'Malformed JSON body.' }, { status: 400 });
  }

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json(
      { error: 'Supabase database connection is required to verify product prices.' },
      { status: 503 }
    );
  }

  const { client: razorpay, error: rzpError } = getRazorpayClient();
  if (!razorpay) {
    return NextResponse.json(
      { error: rzpError || 'Razorpay Test Mode credentials are not configured.' },
      { status: 503 }
    );
  }

  try {
    // 1. Fetch authoritative prices strictly from DB (never trust frontend price!)
    const productIds = Array.from(new Set(body.items.map((i) => i.productId)));
    const { data: dbProducts, error: prodErr } = await supabase
      .from('products')
      .select('id, retailer_id, product_name, base_price, is_available, is_active, moderation_status')
      .in('id', productIds);

    if (prodErr) {
      return NextResponse.json({ error: prodErr.message }, { status: 400 });
    }

    const productMap = new Map((dbProducts || []).map((p) => [p.id, p]));
    const resolvedLines: Array<{
      productId: string;
      retailerId: string;
      productName: string;
      unitPriceInr: number;
      quantity: number;
      lineTotalInr: number;
    }> = [];

    for (const item of body.items) {
      const dbProd = productMap.get(item.productId);
      if (!dbProd) {
        return NextResponse.json(
          { error: `Product "${item.productId}" was not found in the Needora catalog.` },
          { status: 404 }
        );
      }
      if (!dbProd.is_active || !dbProd.is_available) {
        return NextResponse.json(
          { error: `"${dbProd.product_name}" is currently out of stock or unavailable.` },
          { status: 409 }
        );
      }
      const unitPriceInr = Number(dbProd.base_price);
      if (!Number.isFinite(unitPriceInr) || unitPriceInr <= 0) {
        return NextResponse.json(
          { error: `Invalid configured price for "${dbProd.product_name}".` },
          { status: 400 }
        );
      }
      resolvedLines.push({
        productId: dbProd.id,
        retailerId: dbProd.retailer_id,
        productName: dbProd.product_name,
        unitPriceInr,
        quantity: item.quantity,
        lineTotalInr: Number((unitPriceInr * item.quantity).toFixed(2)),
      });
    }

    const subtotalInr = Number(
      resolvedLines.reduce((sum, line) => sum + line.lineTotalInr, 0).toFixed(2)
    );

    // Server-side coupon verification against public.coupons_offers
    let discountInr = 0;
    const cleanCode = (body.couponCode || '').trim().toUpperCase();
    if (cleanCode) {
      const { data: coupon } = await supabase
        .from('coupons_offers')
        .select('*')
        .eq('code', cleanCode)
        .eq('is_active', true)
        .maybeSingle();

      if (coupon && subtotalInr >= Number(coupon.min_order_inr || 0)) {
        const notExpired = !coupon.valid_until || new Date(coupon.valid_until).getTime() > Date.now();
        if (notExpired) {
          discountInr =
            coupon.discount_type === 'percentage'
              ? Math.round((subtotalInr * Number(coupon.discount_value)) / 100)
              : Math.min(subtotalInr, Number(coupon.discount_value));
        }
      }
    }

    const totalInr = Number(Math.max(1, subtotalInr - discountInr).toFixed(2));
    const amountPaise = Math.round(totalInr * 100);
    const orderNumber = `ORD-ND-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 899)}`;

    // 2. Create real Razorpay Order via official Node SDK
    const rzpOrder = await razorpay.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: orderNumber,
      notes: {
        customerId: session.userId,
        orderNumber,
        itemCount: String(resolvedLines.length),
      },
    });

    // 3. Persist Order, Items & Pending Payment record in DB
    const { data: orderRow, error: orderErr } = await supabase
      .from('orders')
      .insert({
        order_number: orderNumber,
        customer_id: session.userId,
        retailer_id: resolvedLines[0].retailerId,
        shipping_address: body.shippingAddress,
        subtotal_inr: subtotalInr,
        discount_inr: discountInr,
        total_inr: totalInr,
        payment_method: body.paymentMethod,
        payment_status: 'pending',
        order_status: 'placed',
      })
      .select()
      .single();

    if (orderErr || !orderRow) {
      return NextResponse.json(
        { error: orderErr?.message || 'Unable to save order record.' },
        { status: 400 }
      );
    }

    await supabase.from('order_items').insert(
      resolvedLines.map((line) => ({
        order_id: orderRow.id,
        product_id: line.productId,
        product_name: line.productName,
        quantity: line.quantity,
        unit_price_inr: line.unitPriceInr,
        line_total_inr: line.lineTotalInr,
      }))
    );

    const { data: paymentRow, error: payErr } = await supabase
      .from('payments')
      .insert({
        customer_id: session.userId,
        order_id: orderRow.id,
        gateway: 'razorpay',
        razorpay_order_id: rzpOrder.id,
        amount_inr: totalInr,
        currency: 'INR',
        status: 'created',
        payment_method: body.paymentMethod,
        metadata: {
          orderNumber,
          couponCode: cleanCode || null,
          subtotalInr,
          discountInr,
        },
      })
      .select()
      .single();

    if (payErr || !paymentRow) {
      return NextResponse.json(
        { error: payErr?.message || 'Unable to save initial payment row.' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      keyId: process.env.RAZORPAY_KEY_ID!.trim(),
      orderId: orderRow.id,
      orderNumber,
      paymentId: paymentRow.id,
      razorpayOrderId: rzpOrder.id,
      amountPaise,
      amountInr: totalInr,
      subtotalInr,
      discountInr,
      currency: 'INR',
      prefill: {
        name: body.shippingAddress.customerName || session.name,
        email: session.email,
        contact: body.shippingAddress.customerPhone || session.phone,
      },
    });
  } catch (err: any) {
    console.error('POST /api/payments/create-order error:', err?.message || err);
    return NextResponse.json(
      { error: err?.error?.description || err?.message || 'Failed to create Razorpay order.' },
      { status: 500 }
    );
  }
}
