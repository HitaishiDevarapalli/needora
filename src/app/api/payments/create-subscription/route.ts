import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { getRazorpayClient, resolveConfiguredRazorpayPlanId } from '@/lib/razorpay';

export const dynamic = 'force-dynamic';

const createSubSchema = z.object({
  planCode: z.string().min(2),
  merchantRole: z.enum(['retailer', 'service_provider']).default('retailer'),
  totalCount: z.number().int().min(1).max(60).optional().default(12),
});

/**
 * POST /api/payments/create-subscription
 * Creates a real Razorpay Subscription for Retailer Partners or Service Providers
 * using configured Razorpay Plan IDs (never invents Plan IDs).
 */
export async function POST(req: NextRequest) {
  const session = getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ error: 'Please sign in as a merchant partner first.' }, { status: 401 });
  }

  let body: z.infer<typeof createSubSchema>;
  try {
    const parsed = createSubSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid subscription request.', issues: parsed.error.issues }, { status: 400 });
    }
    body = parsed.data;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request.' }, { status: 400 });
  }

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase database connection required.' }, { status: 503 });
  }

  // 1. Verify merchant ownership of Retailer or Service Provider profile
  const profileTable =
    body.merchantRole === 'service_provider' ? 'service_provider_profiles' : 'retailer_profiles';
  const { data: merchantProfile } = await supabase
    .from(profileTable)
    .select('id, customer_id')
    .eq('customer_id', session.userId)
    .maybeSingle();

  if (!merchantProfile) {
    return NextResponse.json(
      {
        error:
          body.merchantRole === 'service_provider'
            ? 'No registered Service Provider profile found for your account.'
            : 'No registered Retailer Store profile found for your account.',
      },
      { status: 403 }
    );
  }

  // 2. Load requested plan strictly from DB
  const { data: planRow } = await supabase
    .from('subscription_plans')
    .select('*')
    .eq('plan_code', body.planCode)
    .eq('is_active', true)
    .maybeSingle();

  if (!planRow) {
    return NextResponse.json({ error: 'Selected subscription plan does not exist.' }, { status: 404 });
  }

  const now = new Date();
  const nextMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  // Free starter tier (INR 0) activates directly without Razorpay charge
  if (Number(planRow.price_inr) === 0) {
    const { data: freeSub, error: freeErr } = await supabase
      .from('subscriptions')
      .insert({
        retailer_id: body.merchantRole === 'retailer' ? merchantProfile.id : null,
        provider_id: body.merchantRole === 'service_provider' ? merchantProfile.id : null,
        customer_id: session.userId,
        merchant_id: merchantProfile.id,
        merchant_role: body.merchantRole,
        plan_id: planRow.id,
        status: 'active',
        current_period_start: now.toISOString(),
        current_period_end: nextMonth.toISOString(),
        next_billing_at: nextMonth.toISOString(),
      })
      .select()
      .single();

    if (freeErr) return NextResponse.json({ error: freeErr.message }, { status: 400 });
    return NextResponse.json({ ok: true, freePlanActivated: true, subscription: freeSub });
  }

  // 3. Paid plan requires configured Razorpay Plan ID + Razorpay Test Mode SDK
  const razorpayPlanId = resolveConfiguredRazorpayPlanId(planRow.plan_code, planRow.razorpay_plan_id);
  if (!razorpayPlanId) {
    return NextResponse.json(
      {
        code: 'MISSING_RAZORPAY_PLAN_ID',
        error: `Razorpay Plan ID is not configured for "${planRow.name}". Create a Plan in Razorpay Dashboard (Test Mode) and save its plan_... ID in subscription_plans.razorpay_plan_id or RAZORPAY_PLAN_${planRow.plan_code.toUpperCase()}.`,
      },
      { status: 422 }
    );
  }

  const { client: razorpay, error: rzpError } = getRazorpayClient();
  if (!razorpay) {
    return NextResponse.json({ error: rzpError || 'Razorpay Test Mode credentials missing.' }, { status: 503 });
  }

  try {
    const rzpSub = await razorpay.subscriptions.create({
      plan_id: razorpayPlanId,
      customer_notify: 1,
      total_count: body.totalCount,
      notes: {
        merchantId: merchantProfile.id,
        customerId: session.userId,
        merchantRole: body.merchantRole,
        planCode: planRow.plan_code,
      },
    });

    // Store in 'created' state — benefits do NOT activate until verified activation event/fetch
    const { data: subRow, error: subErr } = await supabase
      .from('subscriptions')
      .insert({
        retailer_id: body.merchantRole === 'retailer' ? merchantProfile.id : null,
        provider_id: body.merchantRole === 'service_provider' ? merchantProfile.id : null,
        customer_id: session.userId,
        merchant_id: merchantProfile.id,
        merchant_role: body.merchantRole,
        plan_id: planRow.id,
        razorpay_subscription_id: rzpSub.id,
        razorpay_plan_id: razorpayPlanId,
        short_url: (rzpSub as any).short_url || null,
        status: 'created',
        current_period_start: now.toISOString(),
        current_period_end: nextMonth.toISOString(),
        next_billing_at: (rzpSub as any).charge_at
          ? new Date(Number((rzpSub as any).charge_at) * 1000).toISOString()
          : nextMonth.toISOString(),
      })
      .select()
      .single();

    if (subErr || !subRow) {
      return NextResponse.json({ error: subErr?.message || 'Unable to store subscription.' }, { status: 400 });
    }

    return NextResponse.json({
      ok: true,
      keyId: process.env.RAZORPAY_KEY_ID!.trim(),
      subscriptionId: subRow.id,
      razorpaySubscriptionId: rzpSub.id,
      shortUrl: (rzpSub as any).short_url || null,
      planName: planRow.name,
      priceInr: Number(planRow.price_inr),
      currency: 'INR',
      prefill: {
        name: session.name,
        email: session.email,
        contact: session.phone,
      },
    });
  } catch (err: any) {
    console.error('POST /api/payments/create-subscription error:', err?.message || err);
    return NextResponse.json(
      { error: err?.error?.description || err?.message || 'Failed to create Razorpay subscription.' },
      { status: 500 }
    );
  }
}
