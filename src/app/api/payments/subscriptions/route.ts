import { currentBusiness } from '@/lib/supabase/ownBusiness';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { matchesSignature, paymentConfiguration, razorpayRequest } from '@/lib/payments';

export const dynamic = 'force-dynamic';

const lifecycleSchema = z.object({
  action: z.enum(['pause', 'resume', 'cancel', 'refresh', 'verify_checkout']),
  subscriptionId: z.string().uuid(),
  razorpay_payment_id: z.string().optional(),
  razorpay_signature: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const session = await getServerUnifiedSession();
  const cfg = paymentConfiguration();
  const envStatus = {
    readyForCheckout: cfg.configured,
    readyForWebhook: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET),
    isTestMode: cfg.mode === 'test',
  };

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ dbConnected: false, envStatus, plans: [], subscriptions: [] });
  }

  const role = req.nextUrl.searchParams.get('merchantRole');
  const plansQuery = supabase.from('subscription_plans').select('*').eq('is_active', true).order('price_inr');
  const { data: plans } = await plansQuery;

  if (!session) {
    return NextResponse.json({ dbConnected: true, envStatus, plans: plans || [], subscriptions: [] });
  }

  const { current } = await currentBusiness(supabase, session.userId);
  const retailer = current?.products;
  const provider = current?.services;

  let subsQuery = supabase
    .from('subscriptions')
    .select('*, plan:subscription_plans(plan_code, name, price_inr, billing_interval)')
    .order('created_at', { ascending: false });

  if (role === 'retailer' && retailer?.id) {
    subsQuery = subsQuery.eq('retailer_id', retailer.id);
  } else if (role === 'service_provider' && provider?.id) {
    subsQuery = subsQuery.eq('provider_id', provider.id);
  } else {
    subsQuery = subsQuery.eq('customer_id', session.userId);
  }

  const { data: subscriptions } = await subsQuery;
  return NextResponse.json({
    dbConnected: true,
    envStatus,
    plans: plans || [],
    subscriptions: subscriptions || [],
  });
}

export async function POST(req: NextRequest) {
  const session = await getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const parsed = lifecycleSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid subscription action.' }, { status: 400 });
  }
  const body = parsed.data;

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  const { data: sub } = await supabase
    .from('subscriptions')
    .select('*, plan:subscription_plans(price_inr), retailer:retailer_profiles(customer_id), provider:service_provider_profiles(customer_id)')
    .eq('id', body.subscriptionId)
    .maybeSingle();

  if (!sub) {
    return NextResponse.json({ error: 'Subscription not found.' }, { status: 404 });
  }

  const ownerId =
    sub.customer_id ||
    (sub.retailer as { customer_id?: string } | null)?.customer_id ||
    (sub.provider as { customer_id?: string } | null)?.customer_id;

  if (ownerId !== session.userId) {
    return NextResponse.json({ error: 'Forbidden: Subscription belongs to another merchant.' }, { status: 403 });
  }

  if (body.action === 'verify_checkout') {
    const secret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
    if (
      !secret ||
      !sub.razorpay_subscription_id ||
      !body.razorpay_payment_id ||
      !body.razorpay_signature ||
      !matchesSignature(`${body.razorpay_payment_id}|${sub.razorpay_subscription_id}`, body.razorpay_signature, secret)
    ) {
      return NextResponse.json({ error: 'Invalid Razorpay subscription signature.' }, { status: 400 });
    }
    const rzpSub = await razorpayRequest(`subscriptions/${sub.razorpay_subscription_id}`);
    const nextStatus = rzpSub.status || 'active';
    const { data: updated } = await supabase
      .from('subscriptions')
      .update({ status: nextStatus })
      .eq('id', sub.id)
      .select()
      .single();
    return NextResponse.json({ ok: true, subscription: updated });
  }

  if (!sub.razorpay_subscription_id) {
    // A paid month is switched on and off by its payment, never by the owner.
    if (Number((sub.plan as { price_inr?: number } | null)?.price_inr) !== 0) return NextResponse.json({ error: 'This plan can’t be changed here.' }, { status: 403 });
    const nextStatus = body.action === 'cancel' ? 'cancelled' : body.action === 'pause' ? 'paused' : 'active';
    const { data: updated } = await supabase
      .from('subscriptions')
      .update({ status: nextStatus, ...(nextStatus === 'cancelled' ? { cancelled_at: new Date().toISOString() } : {}) })
      .eq('id', sub.id)
      .select()
      .single();
    return NextResponse.json({ ok: true, subscription: updated });
  }

  try {
    let rzpResult: Record<string, unknown>;
    if (body.action === 'pause') {
      rzpResult = await razorpayRequest(`subscriptions/${sub.razorpay_subscription_id}/pause`, 'POST', {
        pause_at: 'now',
      });
    } else if (body.action === 'resume') {
      rzpResult = await razorpayRequest(`subscriptions/${sub.razorpay_subscription_id}/resume`, 'POST', {
        resume_at: 'now',
      });
    } else if (body.action === 'cancel') {
      rzpResult = await razorpayRequest(`subscriptions/${sub.razorpay_subscription_id}/cancel`, 'POST', {
        cancel_at_cycle_end: 0,
      });
    } else {
      rzpResult = await razorpayRequest(`subscriptions/${sub.razorpay_subscription_id}`);
    }

    const nextStatus = String(rzpResult.status || sub.status);
    const { data: updated } = await supabase
      .from('subscriptions')
      .update({
        status: nextStatus,
        ...(nextStatus === 'cancelled' ? { cancelled_at: new Date().toISOString() } : {}),
        ...(rzpResult.current_end ? { current_period_end: new Date(Number(rzpResult.current_end) * 1000).toISOString() } : {}),
      })
      .eq('id', sub.id)
      .select()
      .single();

    return NextResponse.json({ ok: true, subscription: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to update subscription via Razorpay.' },
      { status: 500 }
    );
  }
}
