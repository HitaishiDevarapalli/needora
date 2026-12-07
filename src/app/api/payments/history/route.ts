import { NextResponse } from 'next/server';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  }

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ payments: [], subscriptions: [] });
  }

  const [{ data: payments }, { data: subscriptions }] = await Promise.all([
    supabase
      .from('payments')
      .select('id, order_id, gateway, gateway_order_id, gateway_payment_id, amount_inr, status, created_at, metadata')
      .eq('customer_id', session.userId)
      .order('created_at', { ascending: false })
      .limit(50),
    supabase
      .from('subscriptions')
      .select('id, merchant_role, razorpay_subscription_id, status, current_period_start, current_period_end, created_at, plan:subscription_plans(name, price_inr, billing_interval)')
      .eq('customer_id', session.userId)
      .order('created_at', { ascending: false })
      .limit(30),
  ]);

  return NextResponse.json({
    payments: payments || [],
    subscriptions: subscriptions || [],
  });
}
