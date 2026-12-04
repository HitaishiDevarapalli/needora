import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServiceClient } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const signature = req.headers.get('x-razorpay-signature') || '';
  const rawBody = await req.text();

  if (!webhookSecret) {
    return NextResponse.json({ error: 'RAZORPAY_WEBHOOK_SECRET not configured.' }, { status: 500 });
  }

  const expectedSignature = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBody)
    .digest('hex');

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSignature);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return NextResponse.json({ error: 'Invalid X-Razorpay-Signature' }, { status: 401 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const eventId = req.headers.get('x-razorpay-event-id') || crypto.createHash('sha256').update(rawBody).digest('hex');
  const eventType = String(payload.event || 'unknown');

  const supabase = getSupabaseServiceClient();
  if (supabase) {
    // Idempotency guard via unique razorpay_event_id
    const { data: existing } = await supabase
      .from('payment_webhook_events')
      .select('id')
      .eq('razorpay_event_id', eventId)
      .maybeSingle();

    if (existing) {
      return NextResponse.json({ ok: true, duplicate: true });
    }

    await supabase.from('payment_webhook_events').insert({
      razorpay_event_id: eventId,
      event_type: eventType,
      payload,
      signature_verified: true,
    });

    const entity = (payload.payload as { subscription?: { entity?: { id?: string; status?: string } } })?.subscription?.entity;
    if (entity?.id && (eventType === 'subscription.activated' || eventType === 'subscription.charged')) {
      await supabase
        .from('subscriptions')
        .update({ status: 'active' })
        .eq('razorpay_subscription_id', entity.id);
    } else if (entity?.id && (eventType === 'subscription.cancelled' || eventType === 'subscription.halted')) {
      await supabase
        .from('subscriptions')
        .update({ status: eventType === 'subscription.cancelled' ? 'cancelled' : 'past_due' })
        .eq('razorpay_subscription_id', entity.id);
    }
  }

  return NextResponse.json({ ok: true, eventType, eventId });
}
