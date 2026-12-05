import { NextResponse } from 'next/server';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { getRazorpayEnvStatus } from '@/lib/razorpay';

export const dynamic = 'force-dynamic';

/**
 * GET /api/payments/history
 * Returns authenticated customer's real payments, orders, and ledger records.
 */
export async function GET() {
  const session = getServerUnifiedSession();
  const env = getRazorpayEnvStatus();

  if (!session) {
    return NextResponse.json({
      authenticated: false,
      payments: [],
      orders: [],
      envConfigured: env.readyForCheckout,
    });
  }

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({
      authenticated: true,
      dbConnected: false,
      payments: [],
      orders: [],
      envConfigured: env.readyForCheckout,
    });
  }

  const [payRes, orderRes, txnRes] = await Promise.all([
    supabase
      .from('payments')
      .select('id, order_id, subscription_id, gateway, razorpay_order_id, razorpay_payment_id, amount_inr, currency, status, payment_method, failure_reason, metadata, created_at, updated_at')
      .eq('customer_id', session.userId)
      .order('created_at', { ascending: false })
      .limit(50),
    supabase
      .from('orders')
      .select('id, order_number, total_inr, payment_method, payment_status, order_status, created_at')
      .eq('customer_id', session.userId)
      .order('created_at', { ascending: false })
      .limit(30),
    supabase
      .from('customer_transactions')
      .select('*')
      .eq('customer_id', session.userId)
      .order('created_at', { ascending: false })
      .limit(30),
  ]);

  return NextResponse.json({
    authenticated: true,
    dbConnected: true,
    envConfigured: env.readyForCheckout,
    payments: payRes.data || [],
    orders: orderRes.data || [],
    transactions: txnRes.data || [],
  });
}
