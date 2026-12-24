import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';

const createSchema = z.object({
  action: z.literal('create'),
  movieTitle: z.string().trim().min(1).max(160),
  theatre: z.string().trim().min(1).max(160),
  showTime: z.string().trim().min(1).max(60),
  seats: z.array(z.string().trim().regex(/^[A-Z]{1,2}\d{1,2}$/i, 'Invalid seat label')).min(1).max(20),
});

function computeSeatPriceInr(seatCode: string): number {
  const rowChar = seatCode.trim().toUpperCase().charCodeAt(0);
  if (rowChar >= 74) return 320; // Premium Recliner / Row J+
  if (rowChar >= 68) return 220; // Executive / Row D-I
  return 150; // Standard / Row A-C
}

const verifySchema = z.object({
  action: z.literal('verify'),
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

export async function POST(request: Request) {
  const session = await getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ error: 'Sign in required to book movie tickets.' }, { status: 401 });
  }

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

  // No theatre honours these tickets yet, so no new payment may be taken. Set this only once a booking partner is connected.
  if (raw.action === 'create' && process.env.NEEDORA_MOVIE_BOOKING !== '1') {
    return NextResponse.json({ error: 'Movie booking isn’t open yet.' }, { status: 503 });
  }

  if (raw.action === 'create') {
    const parsed = createSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid movie booking details.' }, { status: 400 });
    }
    const uniqueSeats = Array.from(new Set(parsed.data.seats.map((s) => s.toUpperCase())));
    const computedInr = uniqueSeats.reduce((sum, s) => sum + computeSeatPriceInr(s), 0);
    const amountPaise = Math.round(computedInr * 100);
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
          userId: session.userId,
          movie: parsed.data.movieTitle,
          theatre: parsed.data.theatre,
          showTime: parsed.data.showTime,
          seats: uniqueSeats.join(','),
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
