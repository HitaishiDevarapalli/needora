import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { paymentConfiguration, razorpayRequest } from '@/lib/payments';

export const dynamic = 'force-dynamic';

const createSubSchema = z.object({
  planCode: z.string().min(2),
  merchantRole: z.enum(['retailer', 'service_provider']).default('retailer'),
  totalCount: z.number().int().min(1).max(60).optional().default(12),
});

function resolvePlanId(planCode: string, dbPlanId?: string | null): string | null {
  if (dbPlanId && dbPlanId.trim().startsWith('plan_')) return dbPlanId.trim();
  const envKey = `RAZORPAY_PLAN_${planCode.toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`;
  const envVal = (process.env[envKey] || '').trim();
  return envVal.startsWith('plan_') ? envVal : null;
}

export async function POST(req: NextRequest) {
  const session = await getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ error: 'Please sign in as a merchant partner first.' }, { status: 401 });
  }

  const parsed = createSubSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid subscription request.' }, { status: 400 });
  }
  const body = parsed.data;

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Supabase database unavailable.' }, { status: 503 });
  }

  const profileTable =
    body.merchantRole === 'service_provider' ? 'service_provider_profiles' : 'retailer_profiles';
  const { data: merchantProfile } = await supabase
    .from(profileTable)
    .select('id, customer_id')
    .eq('customer_id', session.userId)
    .maybeSingle();

  if (!merchantProfile) {
    return NextResponse.json(
      { error: `No ${body.merchantRole === 'service_provider' ? 'Service Provider' : 'Retailer'} profile found for this account.` },
      { status: 403 }
    );
  }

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

  if (Number(planRow.price_inr) === 0) {
    const { data: freeSub, error: freeErr } = await supabase
      .from('subscriptions')
      .insert({
        retailer_id: body.merchantRole === 'retailer' ? merchantProfile.id : null,
        provider_id: body.merchantRole === 'service_provider' ? merchantProfile.id : null,
        customer_id: session.userId,
        merchant_role: body.merchantRole,
        plan_id: planRow.id,
        status: 'active',
        current_period_start: now.toISOString(),
        current_period_end: nextMonth.toISOString(),
      })
      .select()
      .single();
    if (freeErr) return NextResponse.json({ error: freeErr.message }, { status: 400 });
    return NextResponse.json({ ok: true, freePlanActivated: true, subscription: freeSub });
  }

  if (!paymentConfiguration().configured) {
    return NextResponse.json({ error: 'Razorpay credentials are not configured.' }, { status: 503 });
  }

  const razorpayPlanId = resolvePlanId(planRow.plan_code, planRow.razorpay_plan_id);
  if (!razorpayPlanId) {
    return NextResponse.json(
      {
        code: 'MISSING_RAZORPAY_PLAN_ID',
        error: `Razorpay Plan ID is not configured for "${planRow.name}". Save your Test Mode plan_... ID in subscription_plans.razorpay_plan_id or RAZORPAY_PLAN_${planRow.plan_code.toUpperCase()}.`,
      },
      { status: 422 }
    );
  }

  try {
    const rzpSub = await razorpayRequest('subscriptions', 'POST', {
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

    const { data: subRow, error: subErr } = await supabase
      .from('subscriptions')
      .insert({
        retailer_id: body.merchantRole === 'retailer' ? merchantProfile.id : null,
        provider_id: body.merchantRole === 'service_provider' ? merchantProfile.id : null,
        customer_id: session.userId,
        merchant_role: body.merchantRole,
        plan_id: planRow.id,
        razorpay_subscription_id: rzpSub.id,
        razorpay_plan_id: razorpayPlanId,
        short_url: rzpSub.short_url || null,
        status: 'created',
        current_period_start: now.toISOString(),
        current_period_end: nextMonth.toISOString(),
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
      shortUrl: rzpSub.short_url || null,
      planName: planRow.name,
      priceInr: Number(planRow.price_inr),
      currency: 'INR',
      prefill: {
        name: session.name,
        email: session.email,
        contact: session.phone,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create Razorpay subscription.' },
      { status: 500 }
    );
  }
}
