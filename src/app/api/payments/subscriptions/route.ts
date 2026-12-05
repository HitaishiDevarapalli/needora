import { NextRequest, NextResponse } from 'next/server';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import {
  getRazorpayClient,
  getRazorpayEnvStatus,
  resolveConfiguredRazorpayPlanId,
  verifyRazorpaySubscriptionSignature,
} from '@/lib/razorpay';

export const dynamic = 'force-dynamic';

/**
 * GET /api/payments/subscriptions?role=retailer|service_provider
 * Lists available DB plans + authenticated merchant's subscriptions.
 */
export async function GET(req: NextRequest) {
  const role = req.nextUrl.searchParams.get('role') === 'service_provider' ? 'service_provider' : 'retailer';
  const session = getServerUnifiedSession();
  const supabase = getSupabaseServiceClient();
  const envStatus = getRazorpayEnvStatus();

  if (!supabase) {
    return NextResponse.json({
      dbConnected: false,
      envStatus: {
        readyForCheckout: envStatus.readyForCheckout,
        readyForWebhook: envStatus.readyForWebhook,
        isTestMode: envStatus.isTestMode,
        missing: envStatus.missing,
      },
      plans: [],
      subscriptions: [],
    });
  }

  const { data: rawPlans } = await supabase
    .from('subscription_plans')
    .select('*')
    .eq('is_active', true)
    .in('merchant_role', ['all', role])
    .order('price_inr', { ascending: true });

  const plans = (rawPlans || []).map((p: any) => ({
    ...p,
    configuredRazorpayPlanId: resolveConfiguredRazorpayPlanId(p.plan_code, p.razorpay_plan_id),
  }));

  if (!session) {
    return NextResponse.json({
      dbConnected: true,
      authenticated: false,
      envStatus: {
        readyForCheckout: envStatus.readyForCheckout,
        readyForWebhook: envStatus.readyForWebhook,
        isTestMode: envStatus.isTestMode,
        missing: envStatus.missing,
      },
      plans,
      subscriptions: [],
    });
  }

  const { data: subs } = await supabase
    .from('subscriptions')
    .select('*, subscription_plans(plan_code, name, price_inr, billing_interval)')
    .eq('customer_id', session.userId)
    .eq('merchant_role', role)
    .order('created_at', { ascending: false })
    .limit(10);

  return NextResponse.json({
    dbConnected: true,
    authenticated: true,
    envStatus: {
      readyForCheckout: envStatus.readyForCheckout,
      readyForWebhook: envStatus.readyForWebhook,
      isTestMode: envStatus.isTestMode,
      missing: envStatus.missing,
    },
    plans,
    subscriptions: subs || [],
  });
}

/**
 * POST /api/payments/subscriptions
 * Verifies subscription checkout callback or executes cancel / pause / resume via Razorpay API.
 */
export async function POST(req: NextRequest) {
  const session = getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  let body: Record<string, unknown> = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request.' }, { status: 400 });
  }

  const action = String(body.action || '');
  const razorpaySubscriptionId = String(body.razorpay_subscription_id || body.razorpaySubscriptionId || '').trim();
  const internalSubId = String(body.subscriptionId || '').trim();

  const subQuery = razorpaySubscriptionId
    ? supabase.from('subscriptions').select('*').eq('razorpay_subscription_id', razorpaySubscriptionId).maybeSingle()
    : supabase.from('subscriptions').select('*').eq('id', internalSubId).maybeSingle();

  const { data: subRow } = await subQuery;
  if (!subRow) {
    return NextResponse.json({ error: 'Subscription not found.' }, { status: 404 });
  }

  if (subRow.customer_id !== session.userId) {
    return NextResponse.json({ error: 'Unauthorized: You do not own this subscription.' }, { status: 403 });
  }

  const { client: razorpay, error: rzpError } = getRazorpayClient();
  if (!razorpay) {
    return NextResponse.json({ error: rzpError || 'Razorpay credentials missing.' }, { status: 503 });
  }

  try {
    if (action === 'verify_callback') {
      const paymentId = String(body.razorpay_payment_id || '');
      const signature = String(body.razorpay_signature || '');
      if (!verifyRazorpaySubscriptionSignature({ subscriptionId: razorpaySubscriptionId, paymentId, signature })) {
        return NextResponse.json({ verified: false, error: 'Invalid subscription payment signature.' }, { status: 400 });
      }

      // Fetch live status directly from Razorpay API — do NOT activate blindly from frontend!
      const liveRzpSub: any = await razorpay.subscriptions.fetch(razorpaySubscriptionId);
      const statusMap: Record<string, string> = {
        active: 'active',
        authenticated: 'authenticated',
        pending: 'pending',
        halted: 'halted',
        paused: 'paused',
        cancelled: 'cancelled',
        completed: 'completed',
        expired: 'expired',
        created: 'created',
      };
      const resolvedStatus = statusMap[String(liveRzpSub.status || 'authenticated')] || 'pending';

      const { data: updated, error: updErr } = await supabase
        .from('subscriptions')
        .update({
          status: resolvedStatus,
          current_period_start: liveRzpSub.current_start
            ? new Date(liveRzpSub.current_start * 1000).toISOString()
            : subRow.current_period_start,
          current_period_end: liveRzpSub.current_end
            ? new Date(liveRzpSub.current_end * 1000).toISOString()
            : subRow.current_period_end,
          next_billing_at: liveRzpSub.charge_at
            ? new Date(liveRzpSub.charge_at * 1000).toISOString()
            : subRow.next_billing_at,
        })
        .eq('id', subRow.id)
        .select()
        .single();

      if (updErr) return NextResponse.json({ error: updErr.message }, { status: 400 });

      await supabase.from('payments').upsert(
        {
          customer_id: session.userId,
          subscription_id: subRow.id,
          gateway: 'razorpay',
          razorpay_payment_id: paymentId,
          gateway_payment_id: paymentId,
          razorpay_signature: signature,
          amount_inr: Number((body.amountInr as number) || 0),
          currency: 'INR',
          status: resolvedStatus === 'active' ? 'captured' : 'pending',
          metadata: { razorpaySubscriptionId, subscriptionStatus: resolvedStatus },
        },
        { onConflict: 'razorpay_payment_id' }
      );

      return NextResponse.json({
        verified: true,
        status: resolvedStatus,
        subscription: updated,
      });
    }

    if (!subRow.razorpay_subscription_id) {
      if (action === 'cancel') {
        await supabase
          .from('subscriptions')
          .update({ status: 'cancelled', cancelled_at: new Date().toISOString() })
          .eq('id', subRow.id);
        return NextResponse.json({ ok: true, status: 'cancelled' });
      }
      return NextResponse.json({ error: 'This free subscription has no Razorpay mandate to modify.' }, { status: 400 });
    }

    if (action === 'cancel') {
      await razorpay.subscriptions.cancel(subRow.razorpay_subscription_id, false);
      await supabase
        .from('subscriptions')
        .update({ status: 'cancelled', cancelled_at: new Date().toISOString() })
        .eq('id', subRow.id);
      return NextResponse.json({ ok: true, status: 'cancelled' });
    }

    if (action === 'pause') {
      await razorpay.subscriptions.pause(subRow.razorpay_subscription_id, { pause_at: 'now' });
      await supabase
        .from('subscriptions')
        .update({ status: 'paused', paused_at: new Date().toISOString() })
        .eq('id', subRow.id);
      return NextResponse.json({ ok: true, status: 'paused' });
    }

    if (action === 'resume') {
      await razorpay.subscriptions.resume(subRow.razorpay_subscription_id, { resume_at: 'now' });
      await supabase
        .from('subscriptions')
        .update({ status: 'active', paused_at: null })
        .eq('id', subRow.id);
      return NextResponse.json({ ok: true, status: 'active' });
    }

    return NextResponse.json({ error: 'Unsupported subscription action.' }, { status: 400 });
  } catch (err: any) {
    console.error('POST /api/payments/subscriptions error:', err?.message || err);
    return NextResponse.json(
      { error: err?.error?.description || err?.message || 'Subscription operation failed.' },
      { status: 500 }
    );
  }
}
