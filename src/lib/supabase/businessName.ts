import type { SupabaseClient } from '@supabase/supabase-js';
import { sameBusiness, type OfferKind } from '@/lib/businessOffers';

/** A business with products and services under one name keeps one name when either half is renamed. */
export async function renameTogether(database: SupabaseClient, userId: string, changed: OfferKind, before: string, after: string) {
  if (!after || before === after) return;
  const [table, column] = changed === 'products' ? ['service_provider_profiles', 'provider_name'] : ['retailer_profiles', 'business_name'];
  const other = await database.from(table).select('*').eq('customer_id', userId).maybeSingle();
  const current = (other.data as Record<string, string> | null)?.[column];
  if (current && sameBusiness(before, current)) await database.from(table).update({ [column]: after }).eq('customer_id', userId);
}
