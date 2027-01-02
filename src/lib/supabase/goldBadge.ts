import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';

export type BadgeLevel = 'silver' | 'gold' | 'diamond';
/** Silver and diamond are given by an admin, and kept as one setting for each business. Only admins can change settings. */
export const BADGE_SETTING = 'badge:';

/** The badge of every business that has one. Gold is given by an admin, or paid for and not over yet. Diamond wins over gold, and gold over silver. */
export async function loadGold(database: SupabaseClient, id?: string): Promise<Map<string, BadgeLevel>> {
  const given = (table: string) => {
    const query = database.from(table).select('id').eq('is_gold', true);
    return id ? query.eq('id', id) : query.limit(1000);
  };
  const now = new Date().toISOString();
  let paid = database.from('subscriptions').select('retailer_id,provider_id,plan:subscription_plans!inner(plan_code)')
    .eq('plan.plan_code', 'gold').eq('status', 'active').lte('current_period_start', now).gt('current_period_end', now);
  if (id) paid = paid.or(`retailer_id.eq.${id},provider_id.eq.${id}`);
  const settings = database.from('platform_settings').select('setting_name,setting_value');
  const [shops, providers, bought, chosen] = await Promise.all([
    given('retailer_profiles'), given('service_provider_profiles'), paid.limit(1000),
    id ? settings.eq('setting_name', BADGE_SETTING + id) : settings.like('setting_name', `${BADGE_SETTING}%`).limit(1000),
  ]);
  const badges = new Map<string, BadgeLevel>();
  const extra = Object.entries(chosenBadges(chosen.data));
  for (const [business, level] of extra) if (level === 'silver') badges.set(business, 'silver');
  for (const gold of [
    ...[...(shops.data || []), ...(providers.data || [])].map((row) => String(row.id)),
    ...(bought.data || []).flatMap((row) => [row.retailer_id, row.provider_id]).filter(Boolean).map(String),
  ]) badges.set(gold, 'gold');
  for (const [business, level] of extra) if (level === 'diamond') badges.set(business, 'diamond');
  return badges;
}

/** Which business was given silver or diamond, read from the settings. */
export const chosenBadges = (rows: { setting_name: string; setting_value: any }[] | null) =>
  Object.fromEntries((rows || []).filter((row) => row.setting_name.startsWith(BADGE_SETTING) && ['silver', 'diamond'].includes(row.setting_value?.level))
    .map((row) => [row.setting_name.slice(BADGE_SETTING.length), row.setting_value.level as BadgeLevel]));

/** The subcategory each service chose. Empty until 20261230030000_gold_badge.sql has run. */
export async function loadServiceTypes(database: SupabaseClient) {
  const { data } = await database.from('services').select('id,sub_category').not('sub_category', 'is', null).limit(1000);
  return new Map((data || []).map((row) => [String(row.id), String(row.sub_category)]));
}
