import { after, NextResponse } from 'next/server';
import { deliverPushes } from '@/lib/push';
import { z } from 'zod';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { matchesSignature } from '@/lib/payments';
import { settleEventPayment } from '@/lib/eventRegistration';

const schema = z.object({
  razorpay_order_id: z.string().regex(/^order_[A-Za-z0-9]+$/),
  razorpay_payment_id: z.string().regex(/^pay_[A-Za-z0-9]+$/),
  razorpay_signature: z.string(),
});

export async function POST(request: Request) {
  after(deliverPushes);
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in to confirm your payment.' }, { status: 401 });
  const body = schema.safeParse(await request.json().catch(() => null));
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!body.success || !secret || !matchesSignature(body.data.razorpay_order_id + '|' + body.data.razorpay_payment_id, body.data.razorpay_signature, secret)) {
    return NextResponse.json({ error: 'This payment could not be confirmed.' }, { status: 400 });
  }
  try {
    const result = await settleEventPayment(body.data.razorpay_payment_id, session.userId);
    return NextResponse.json(result, { status: result.paid ? 200 : 409 });
  } catch (error) {
    console.error('Event payment check failed:', error instanceof Error ? error.message : error);
    return NextResponse.json({ error: 'Your payment is still being confirmed. Check this page again in a few minutes before paying again.' }, { status: 503 });
  }
}
