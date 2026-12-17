import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';

const createSchema = z.object({
  action: z.literal('create'),
  amountInr: z.number().positive().max(50000),
  movieTitle: z.string().trim().min(1).max(160),
  theatre: z.string().trim().min(1).max(160),
  showTime: z.string().trim().min(1).max(60),
  seats: z.array(z.string().trim().min(1).max(10)).min(1).max(20),
});

const verifySchema = z.object({
  action: z.literal('verify'),
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

export async function POST(request: Request) {
  const keyId = process.env.RAZORPAY_KEY_ID || '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
  if (!keyId || !keySecret) {
    return NextResponse.json(
      { error: 'Razorpay is not configured on this server.' },
      { status: 503 }
    );
  }

  const raw = await request.json().catch(() => null);
  if (!raw || typeof raw !== 'object') {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  if (raw.action === 'create') {
    const parsed = createSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid movie booking details.' }, { status: 400 });
    }
    const amountPaise = Math.round(parsed.data.amountInr * 100);
    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt: `ndm_${Date.now()}`,
        notes: {
          movie: parsed.data.movieTitle,
          theatre: parsed.data.theatre,
          showTime: parsed.data.showTime,
          seats: parsed.data.seats.join(','),
        },
      }),
    });
    const order = await rzpRes.json().catch(() => null);
    if (!rzpRes.ok || !order?.id) {
      return NextResponse.json(
        { error: order?.error?.description || 'Unable to create Razorpay order.' },
        { status: 502 }
      );
    }
    return NextResponse.json({
      keyId,
      gatewayOrderId: order.id,
      amount: order.amount,
      currency: order.currency || 'INR',
      mode: keyId.startsWith('rzp_test_') ? 'test' : 'live',
    });
  }

  if (raw.action === 'verify') {
    const parsed = verifySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Missing Razorpay verification fields.' }, { status: 400 });
    }
    const expected = crypto
      .createHmac('sha256', keySecret)
      .update(`${parsed.data.razorpay_order_id}|${parsed.data.razorpay_payment_id}`)
      .digest('hex');

    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(parsed.data.razorpay_signature, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return NextResponse.json({ error: 'Invalid payment signature.', paid: false }, { status: 400 });
    }
    return NextResponse.json({
      paid: true,
      paymentId: parsed.data.razorpay_payment_id,
      orderId: parsed.data.razorpay_order_id,
    });
  }

  return NextResponse.json({ error: 'Unsupported action.' }, { status: 400 });
}
