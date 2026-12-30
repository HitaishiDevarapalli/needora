import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';

/** Ids of businesses with the gold badge: given by an admin, or paid for and not over yet. */
export async function loadGold(database: SupabaseClient, id?: string) {
  const given = (table: string) => {
    const query = database.from(table).select('id').eq('is_gold', true);
    return id ? query.eq('id', id) : query.limit(1000);
  };
  const now = new Date().toISOString();
  let paid = database.from('subscriptions').select('retailer_id,provider_id,plan:subscription_plans!inner(plan_code)')
    .eq('plan.plan_code', 'gold').eq('status', 'active').lte('current_period_start', now).gt('current_period_end', now);
  if (id) paid = paid.or(`retailer_id.eq.${id},provider_id.eq.${id}`);
  const [shops, providers, bought] = await Promise.all([given('retailer_profiles'), given('service_provider_profiles'), paid.limit(1000)]);
  return new Set([
    ...[...(shops.data || []), ...(providers.data || [])].map((row) => String(row.id)),
    ...(bought.data || []).flatMap((row) => [row.retailer_id, row.provider_id]).filter(Boolean).map(String),
  ]);
}

/** The subcategory each service chose. Empty until 20261230030000_gold_badge.sql has run. */
export async function loadServiceTypes(database: SupabaseClient) {
  const { data } = await database.from('services').select('id,sub_category').not('sub_category', 'is', null).limit(1000);
  return new Map((data || []).map((row) => [String(row.id), String(row.sub_category)]));
}
