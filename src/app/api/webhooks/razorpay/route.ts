import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { verifyRazorpayWebhookSignature } from '@/lib/razorpay';

export const dynamic = 'force-dynamic';

/**
 * POST /api/webhooks/razorpay
 * Official Razorpay Webhook Processor:
 * - Validates X-Razorpay-Signature against raw request body using RAZORPAY_WEBHOOK_SECRET
 * - Prevents duplicate deliveries via payment_webhook_events.razorpay_event_id
 * - Handles all Payment (payment.captured, payment.failed, order.paid) and
 *   Subscription (authenticated, activated, charged, pending, halted, cancelled, completed, paused, resumed) events
 */
export async function POST(req: NextRequest) {
  const webhookSecret = (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();
  const signature = req.headers.get('x-razorpay-signature') || '';
  const rawBody = await req.text();

  if (!webhookSecret) {
    return NextResponse.json({ error: 'RAZORPAY_WEBHOOK_SECRET is not configured.' }, { status: 500 });
  }

  if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: 'Invalid X-Razorpay-Signature' }, { status: 401 });
  }

  let payload: Record<string, any>;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON webhook body' }, { status: 400 });
  }

  const eventId =
    req.headers.get('x-razorpay-event-id') ||
    crypto.createHash('sha256').update(rawBody).digest('hex');
  const eventType = String(payload.event || 'unknown');

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Database unavailable for webhook processing.' }, { status: 503 });
  }

  // Idempotency guard via unique razorpay_event_id
  const { data: existing } = await supabase
    .from('payment_webhook_events')
    .select('id, processing_status')
    .eq('razorpay_event_id', eventId)
    .maybeSingle();

  if (existing && existing.processing_status === 'processed') {
    return NextResponse.json({ ok: true, duplicate: true, eventId, eventType });
  }

  if (!existing) {
    const { error: insertErr } = await supabase.from('payment_webhook_events').insert({
      razorpay_event_id: eventId,
      event_type: eventType,
      payload,
      signature_verified: true,
      processing_status: 'received',
    });
    // Handle concurrent duplicate webhook races cleanly via unique constraint
    if (insertErr && insertErr.code === '23505') {
      return NextResponse.json({ ok: true, duplicate: true, eventId, eventType });
    }
  }

  try {
    const paymentEntity = payload?.payload?.payment?.entity;
    const orderEntity = payload?.payload?.order?.entity;
    const subEntity = payload?.payload?.subscription?.entity;

    // 1. Payment & Order Events
    if (eventType === 'payment.captured' && paymentEntity?.id) {
      await supabase
        .from('payments')
        .update({
          razorpay_payment_id: paymentEntity.id,
          gateway_payment_id: paymentEntity.id,
          payment_method: paymentEntity.method || 'upi',
          status: 'captured',
          failure_reason: null,
        })
        .eq('razorpay_order_id', paymentEntity.order_id);

      if (paymentEntity.order_id) {
        const { data: payRow } = await supabase
          .from('payments')
          .select('order_id')
          .eq('razorpay_order_id', paymentEntity.order_id)
          .maybeSingle();

        if (payRow?.order_id) {
          await supabase
            .from('orders')
            .update({ payment_status: 'paid', order_status: 'confirmed' })
            .eq('id', payRow.order_id);
        }
      }
    } else if (eventType === 'payment.failed' && paymentEntity?.order_id) {
      await supabase
        .from('payments')
        .update({
          razorpay_payment_id: paymentEntity.id || null,
          payment_method: paymentEntity.method || null,
          status: 'failed',
          failure_reason: paymentEntity.error_description || paymentEntity.error_reason || 'Payment failed',
        })
        .eq('razorpay_order_id', paymentEntity.order_id);

      const { data: payRow } = await supabase
        .from('payments')
        .select('order_id')
        .eq('razorpay_order_id', paymentEntity.order_id)
        .maybeSingle();

      if (payRow?.order_id) {
        await supabase
          .from('orders')
          .update({ payment_status: 'failed' })
          .eq('id', payRow.order_id);
      }
    } else if (eventType === 'order.paid' && orderEntity?.id) {
      const { data: payRow } = await supabase
        .from('payments')
        .update({ status: 'captured' })
        .eq('razorpay_order_id', orderEntity.id)
        .select('order_id')
        .maybeSingle();

      if (payRow?.order_id) {
        await supabase
          .from('orders')
          .update({ payment_status: 'paid', order_status: 'confirmed' })
          .eq('id', payRow.order_id);
      }
    }

    // 2. Complete Subscription Lifecycle Events
    const SUBSCRIPTION_STATUS_BY_EVENT: Record<string, string> = {
      'subscription.authenticated': 'authenticated',
      'subscription.activated': 'active',
      'subscription.charged': 'active',
      'subscription.resumed': 'active',
      'subscription.pending': 'pending',
      'subscription.halted': 'halted',
      'subscription.paused': 'paused',
      'subscription.cancelled': 'cancelled',
      'subscription.completed': 'completed',
    };

    const nextSubStatus = SUBSCRIPTION_STATUS_BY_EVENT[eventType];
    if (subEntity?.id && nextSubStatus) {
      const subPatch: Record<string, unknown> = {
        status: nextSubStatus,
      };
      if (subEntity.current_start) {
        subPatch.current_period_start = new Date(Number(subEntity.current_start) * 1000).toISOString();
      }
      if (subEntity.current_end) {
        subPatch.current_period_end = new Date(Number(subEntity.current_end) * 1000).toISOString();
      }
      if (subEntity.charge_at) {
        subPatch.next_billing_at = new Date(Number(subEntity.charge_at) * 1000).toISOString();
      }
      if (eventType === 'subscription.paused') subPatch.paused_at = new Date().toISOString();
      if (eventType === 'subscription.resumed') subPatch.paused_at = null;
      if (eventType === 'subscription.cancelled') subPatch.cancelled_at = new Date().toISOString();
      if (eventType === 'subscription.completed' && subEntity.ended_at) {
        subPatch.ended_at = new Date(Number(subEntity.ended_at) * 1000).toISOString();
      }

      await supabase
        .from('subscriptions')
        .update(subPatch)
        .eq('razorpay_subscription_id', subEntity.id);
    }

    await supabase
      .from('payment_webhook_events')
      .update({
        processing_status: 'processed',
        processing_error: null,
        processed_at: new Date().toISOString(),
      })
      .eq('razorpay_event_id', eventId);

    return NextResponse.json({ ok: true, eventType, eventId });
  } catch (err: any) {
    const safeMsg = err?.message || 'Webhook processing error';
    console.error('POST /api/webhooks/razorpay error:', safeMsg);

    await supabase
      .from('payment_webhook_events')
      .update({
        processing_status: 'failed',
        processing_error: safeMsg.slice(0, 500),
      })
      .eq('razorpay_event_id', eventId);

    return NextResponse.json({ error: 'Webhook processing error' }, { status: 500 });
  }
}
