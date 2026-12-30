import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { OwnBusiness } from '@/lib/supabase/ownBusiness';
import { paymentConfiguration, razorpayRequest } from '@/lib/payments';
import { getSupabaseServiceClient } from '@/lib/supabase/server';

/** A problem worth showing to the person exactly as written. */
export class GoldError extends Error {}

const SETTING = 'gold_badge';
const PLAN = 'gold';
const sure = <T>(result: { data: T; error: { message: string } | null }) => {
  if (result.error) throw new Error(result.error.message);
  return result.data;
};

/** The price for one month, and whether an admin has put the badge on sale. */
export async function goldOffer(database: SupabaseClient) {
  const [plan, setting] = await Promise.all([
    database.from('subscription_plans').select('id,price_inr').eq('plan_code', PLAN).eq('is_active', true).maybeSingle(),
    database.from('platform_settings').select('setting_value').eq('setting_name', SETTING).maybeSingle(),
  ]);
  const price = Number(sure(plan)?.price_inr) || 0;
  const { configured, mode } = paymentConfiguration();
  return { planId: String(plan.data?.id || ''), price, onSale: sure(setting)?.setting_value?.onSale === true, configured, test: mode === 'test' };
}

export async function setGoldOffer(database: SupabaseClient, price: number, onSale: boolean) {
  const plan = await database.from('subscription_plans').update({ price_inr: price }).eq('plan_code', PLAN).select('id').maybeSingle();
  if (!sure(plan)) throw new Error('The gold plan is missing.');
  const saved = await database.from('platform_settings')
    .upsert({ setting_name: SETTING, setting_value: { onSale }, change_reason: 'Gold badge sale changed in the admin console' }, { onConflict: 'setting_name' }).select('id').single();
  return String(sure(saved)?.id);
}

const idsOf = (business: OwnBusiness) => [business.products?.id, business.services?.id].filter(Boolean) as string[];

/** The last day of every paid month still to come, for a business's shop and service record. */
export async function paidUntil(database: SupabaseClient, business: OwnBusiness) {
  const [shop, service] = [business.products?.id, business.services?.id];
  const find = (column: string, id: string) => database.from('subscriptions')
    .select('current_period_end,plan:subscription_plans!inner(plan_code)').eq(column, id).eq('plan.plan_code', PLAN).eq('status', 'active').gt('current_period_end', new Date().toISOString());
  const found = await Promise.all([...(shop ? [find('retailer_id', shop)] : []), ...(service ? [find('provider_id', service)] : [])]);
  const ends = found.flatMap((result) => (sure(result) || []).map((row) => String(row.current_period_end))).sort((a, b) => Date.parse(a) - Date.parse(b));
  return ends.at(-1) || null;
}

/** Opens a Razorpay payment for one month. The price comes from the plan, never from the browser. */
export async function startGold(database: SupabaseClient, userId: string, business: OwnBusiness) {
  const shop = business.products?.kyc_status === 'approved' ? business.products.id : null;
  const service = business.services?.approval_status === 'active' ? business.services.id : null;
  if (!shop && !service) throw new GoldError('Your business must be approved before it can have the gold badge.');
  const offer = await goldOffer(database);
  if (!offer.onSale || offer.price < 1) throw new GoldError('The gold badge is not on sale right now.');
  if (!offer.configured) throw new GoldError('Online payment is not available right now. Please try again later.');
  const amount = Math.round(offer.price * 100);
  const order = await razorpayRequest('orders', 'POST', { amount, currency: 'INR', receipt: 'gold_' + crypto.randomUUID().slice(0, 30), notes: { gold_badge: business.id } });
  sure(await database.from('payments').insert({
    customer_id: userId, gateway: 'razorpay', gateway_order_id: String(order.id), amount_inr: offer.price, status: 'created',
    metadata: { kind: 'gold', retailerId: shop, providerId: service, planId: offer.planId, expectedAmountPaise: amount, currency: 'INR' },
  }).select('id').single());
  return { orderId: String(order.id), amount };
}

const nextMonth = (from: Date) => {
  const end = new Date(from);
  end.setUTCMonth(end.getUTCMonth() + 1);
  // 31 January plus a month is the last day of February, not 3 March.
  if (end.getUTCDate() !== from.getUTCDate()) end.setUTCDate(0);
  return end;
};

/**
 * Asks Razorpay what really happened to a payment, and gives or takes back the month it paid for.
 * The browser and the webhook both call this, so the month carries the payment's own id: it can exist only once.
 */
export async function settleGold(paymentId: string, expectedUserId?: string): Promise<{ paid: boolean; status: string; until?: string }> {
  if (!/^pay_[A-Za-z0-9]+$/.test(paymentId)) throw new Error('Invalid payment reference.');
  const database = getSupabaseServiceClient();
  if (!database) throw new Error('Payment records unavailable.');
  let payment = await razorpayRequest('payments/' + paymentId);
  if (!payment.order_id) return { paid: false, status: 'ignored' };
  const row = sure(await database.from('payments').select('id,customer_id,amount_inr,status,metadata,gateway_payment_id').eq('gateway_order_id', payment.order_id).maybeSingle()) as Record<string, any> | null;
  if (row?.metadata?.kind !== 'gold') return { paid: false, status: 'ignored' };
  if (expectedUserId && row.customer_id !== expectedUserId) throw new Error('Payment does not belong to this account.');
  if (payment.currency !== 'INR' || payment.amount !== Math.round(Number(row.amount_inr) * 100)) throw new Error('Payment amount does not match.');
  if (payment.status === 'authorized') payment = await razorpayRequest(`payments/${paymentId}/capture`, 'POST', { amount: payment.amount, currency: 'INR' });

  if (payment.status === 'refunded' || (payment.amount_refunded || 0) >= payment.amount) {
    sure(await database.from('subscriptions').update({ status: 'cancelled', cancelled_at: new Date().toISOString() }).eq('id', row.id).select('id'));
    sure(await database.from('payments').update({ status: 'refunded', gateway_payment_id: paymentId }).eq('id', row.id).select('id'));
    return { paid: false, status: 'refunded' };
  }
  if (payment.status !== 'captured') return { paid: false, status: String(payment.status) };

  const existing = sure(await database.from('subscriptions').select('current_period_end').eq('id', row.id).maybeSingle());
  let until = existing ? String(existing.current_period_end) : '';
  if (!existing) {
    const { retailerId, providerId, planId } = row.metadata;
    // Paying early adds the month after the one already paid for.
    const paid = await paidUntil(database, { id: '', products: retailerId ? { id: retailerId } : null, services: providerId ? { id: providerId } : null });
    const start = paid ? new Date(paid) : new Date();
    until = nextMonth(start).toISOString();
    const added = await database.from('subscriptions').insert({
      id: row.id, retailer_id: retailerId, provider_id: providerId, customer_id: row.customer_id, merchant_role: retailerId ? 'retailer' : 'service_provider', plan_id: planId,
      status: 'active', current_period_start: start.toISOString(), current_period_end: until,
    });
    // 23505: the other caller saved it a moment earlier.
    if (added.error && added.error.code !== '23505') throw new Error(added.error.message);
    if (!added.error) {
      await database.from('notifications').insert({
        user_id: row.customer_id, title: 'You have the Needora gold badge',
        message: `Customers see it next to your name until ${new Date(until).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' })}.`, action_url: '/business?tab=gold',
      });
    }
  }
  sure(await database.from('payments').update({ status: 'captured', gateway_payment_id: paymentId, subscription_id: row.id }).eq('id', row.id).select('id'));
  return { paid: true, status: 'paid', until };
}

/** The badge a business has now: given by Needora, paid for, or none. */
export async function goldStatus(database: SupabaseClient, business: OwnBusiness) {
  const until = await paidUntil(database, business);
  return { name: String(business.products?.business_name || business.services?.provider_name || ''), given: Boolean(business.products?.is_gold || business.services?.is_gold), until, ids: idsOf(business) };
}
