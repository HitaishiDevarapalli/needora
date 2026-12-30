import crypto from 'crypto';
import { reconcilePayment } from '@/lib/payments';
import { settleGold } from '@/lib/gold';
import { settleEventPayment } from '@/lib/eventRegistration';
import { after, NextRequest, NextResponse } from 'next/server';
import { deliverPushes } from '@/lib/push';
import { getSupabaseServiceClient } from '@/lib/supabase/server';

const SUB_EVENT_STATUS_MAP: Record<string, string> = {
  'subscription.authenticated': 'authenticated',
  'subscription.activated': 'active',
  'subscription.charged': 'active',
  'subscription.pending': 'pending',
  'subscription.halted': 'halted',
  'subscription.paused': 'paused',
  'subscription.resumed': 'active',
  'subscription.cancelled': 'cancelled',
  'subscription.completed': 'completed',
  'subscription.expired': 'expired',
};

/** Gold badge months first; then shop orders; a payment that is for neither may be an event entry fee. */
async function settle(paymentId: string) {
  if ((await settleGold(paymentId)).status !== 'ignored') return;
  const result = await reconcilePayment(paymentId);
  if (result.status === 'ignored') await settleEventPayment(paymentId);
}

export async function POST(req: NextRequest) {
  after(deliverPushes);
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
  if (!supabase) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });

  const previous = await supabase.from('payment_webhook_events').select('id').eq('razorpay_event_id', eventId).maybeSingle();
  if (previous.error) return NextResponse.json({ error: 'Unable to check webhook delivery.' }, { status: 503 });
  if (previous.data) return NextResponse.json({ ok: true, duplicate: true, eventType, eventId });

  const eventPayload = payload.payload as {
    payment?: { entity?: { id?: string } };
    refund?: { entity?: { payment_id?: string } };
    subscription?: { entity?: { id?: string; current_start?: number; current_end?: number; ended_at?: number } };
  } | undefined;

  try {
    if (['payment.captured', 'payment.failed'].includes(eventType) && eventPayload?.payment?.entity?.id) {
      await settle(eventPayload.payment.entity.id);
    }
    if (eventType === 'refund.processed' && eventPayload?.refund?.entity?.payment_id) {
      await settle(eventPayload.refund.entity.payment_id);
    }
  } catch {
    return NextResponse.json({ error: 'Unable to verify or reconcile this payment. Retry delivery.' }, { status: 503 });
  }

  try {
    const { getSql } = await import('@/lib/supabase/transactions');
    const db = getSql();
    const duplicate = await db.$transaction(async (transaction) => {
      const inserted = await transaction.$queryRaw<Array<{ id: string }>>`
        INSERT INTO public.payment_webhook_events(razorpay_event_id,event_type,payload,signature_verified)
        VALUES(${eventId},${eventType},${JSON.stringify(payload)}::jsonb,true)
        ON CONFLICT(razorpay_event_id) DO NOTHING RETURNING id
      `;
      if (!inserted.length) return true;

      const entity = eventPayload?.subscription?.entity;
      const mappedStatus = SUB_EVENT_STATUS_MAP[eventType];
      if (entity?.id && mappedStatus) {
        const periodStart = entity.current_start ? new Date(entity.current_start * 1000) : null;
        const periodEnd = entity.current_end ? new Date(entity.current_end * 1000) : null;
        const endedAt = entity.ended_at ? new Date(entity.ended_at * 1000) : null;
        await transaction.$executeRaw`
          UPDATE public.subscriptions
          SET status=${mappedStatus},
              current_period_start=CASE
                WHEN ${periodStart}::timestamptz IS NOT NULL AND (current_period_start IS NULL OR ${periodStart}::timestamptz >= current_period_start)
                  THEN ${periodStart}::timestamptz
                ELSE current_period_start
              END,
              current_period_end=CASE
                WHEN ${periodEnd}::timestamptz IS NOT NULL AND (current_period_end IS NULL OR ${periodEnd}::timestamptz >= current_period_end)
                  THEN ${periodEnd}::timestamptz
                ELSE current_period_end
              END,
              cancelled_at=CASE WHEN ${mappedStatus}='cancelled' THEN COALESCE(cancelled_at, now()) ELSE cancelled_at END,
              ended_at=COALESCE(${endedAt}::timestamptz, ended_at),
              updated_at=now()
          WHERE razorpay_subscription_id=${entity.id}
        `;
      }
      return false;
    }, { maxWait: 15000, timeout: 30000 });
    return NextResponse.json({ ok: true, duplicate, eventType, eventId });
  } catch {
    return NextResponse.json({ error: 'Unable to persist the verified webhook.' }, { status: 503 });
  }
}
