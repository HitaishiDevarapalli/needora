import { after, NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { GoldError, goldOffer, goldStatus, settleGold, startGold } from '@/lib/gold';
import { matchesSignature } from '@/lib/payments';
import { deliverPushes } from '@/lib/push';
import { currentBusiness } from '@/lib/supabase/ownBusiness';
import { getSupabaseServiceClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/** The gold badge of the open business, what it costs, and the owner's other businesses. */
export async function GET() {
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in to see your gold badge.' }, { status: 401 });
  const database = getSupabaseServiceClient();
  if (!database) return NextResponse.json({ error: 'We couldn’t load this. Please try again.' }, { status: 503 });
  try {
    const [{ all, current, error }, offer] = await Promise.all([currentBusiness(database, session.userId), goldOffer(database)]);
    if (error) throw new Error(error.message);
    const businesses = await Promise.all(all.map(async (business) => ({ ...(await goldStatus(database, business)), open: business === current })));
    return NextResponse.json({
      businesses: businesses.map(({ name, given, until, open }) => ({ name, given, until, open })),
      price: offer.price, onSale: offer.onSale && offer.configured && offer.price >= 1, test: offer.test,
    }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Gold badge load failed:', error instanceof Error ? error.message : error);
    return NextResponse.json({ error: 'We couldn’t load this. Please try again.' }, { status: 503 });
  }
}

const schema = z.union([
  z.object({ action: z.literal('start') }),
  z.object({
    action: z.literal('confirm'), razorpay_order_id: z.string().regex(/^order_[A-Za-z0-9]+$/),
    razorpay_payment_id: z.string().regex(/^pay_[A-Za-z0-9]+$/), razorpay_signature: z.string(),
  }),
]);

export async function POST(request: Request) {
  after(deliverPushes);
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in to your business first.' }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'This payment could not be read.' }, { status: 400 });
  const body = parsed.data;
  if (body.action === 'confirm') {
    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret || !matchesSignature(`${body.razorpay_order_id}|${body.razorpay_payment_id}`, body.razorpay_signature, secret)) {
      return NextResponse.json({ error: 'This payment could not be confirmed.' }, { status: 400 });
    }
    try {
      const result = await settleGold(body.razorpay_payment_id, session.userId);
      return NextResponse.json(result, { status: result.paid ? 200 : 409 });
    } catch (error) {
      console.error('Gold payment check failed:', error instanceof Error ? error.message : error);
      return NextResponse.json({ error: 'Your payment is still being confirmed. Check this page again in a few minutes before paying again.' }, { status: 503 });
    }
  }
  const database = getSupabaseServiceClient();
  if (!database) return NextResponse.json({ error: 'We couldn’t start the payment. Please try again.' }, { status: 503 });
  try {
    const { current } = await currentBusiness(database, session.userId);
    if (!current) return NextResponse.json({ error: 'No business is linked to this account.' }, { status: 403 });
    const payment = await startGold(database, session.userId, current);
    return NextResponse.json({ ...payment, keyId: process.env.RAZORPAY_KEY_ID!.trim(), prefill: { name: session.name, email: session.email, contact: session.phone } });
  } catch (error) {
    if (error instanceof GoldError) return NextResponse.json({ error: error.message }, { status: 409 });
    console.error('Gold payment start failed:', error instanceof Error ? error.message : error);
    return NextResponse.json({ error: 'We couldn’t start the payment. Please try again.' }, { status: 503 });
  }
}
