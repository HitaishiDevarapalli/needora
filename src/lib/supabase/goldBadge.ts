import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';

/** Ids of businesses with the gold badge. Empty until 20261230030000_gold_badge.sql has run. */
export async function loadGold(database: SupabaseClient, id?: string) {
  const find = (table: string) => {
    const query = database.from(table).select('id').eq('is_gold', true);
    return id ? query.eq('id', id) : query.limit(1000);
  };
  const [shops, providers] = await Promise.all([find('retailer_profiles'), find('service_provider_profiles')]);
  return new Set([...(shops.data || []), ...(providers.data || [])].map((row) => String(row.id)));
}

/** The subcategory each service chose. Empty until 20261230030000_gold_badge.sql has run. */
export async function loadServiceTypes(database: SupabaseClient) {
  const { data } = await database.from('services').select('id,sub_category').not('sub_category', 'is', null).limit(1000);
  return new Map((data || []).map((row) => [String(row.id), String(row.sub_category)]));
}
