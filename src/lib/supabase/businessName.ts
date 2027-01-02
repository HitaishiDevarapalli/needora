import type { SupabaseClient } from '@supabase/supabase-js';
import { PROFILE_TABLE, sameBusiness, type OfferKind } from '@/lib/businessOffers';
import { currentBusiness } from './ownBusiness';

/** The other half of the open business, when both carry one name. */
async function otherHalf(database: SupabaseClient, userId: string, changed: OfferKind, name: string) {
  const { current, error } = await currentBusiness(database, userId);
  const kind: OfferKind = changed === 'products' ? 'services' : 'products';
  const column = kind === 'products' ? 'business_name' : 'provider_name';
  const row = current?.[kind];
  return { error, column, table: PROFILE_TABLE[kind], id: row && sameBusiness(name, row[column]) ? (row.id as string) : null };
}

/** A business with products and services under one name keeps one name when either half is renamed. */
export async function renameTogether(database: SupabaseClient, userId: string, changed: OfferKind, before: string, after: string) {
  if (!after || before === after) return;
  const other = await otherHalf(database, userId, changed, before);
  if (other.id) await database.from(other.table).update({ [other.column]: after }).eq('id', other.id);
}

/** One business has one address, phone and email: changing them changes its products and its services. False when the second part could not be saved. */
export async function moveTogether(database: SupabaseClient, userId: string, changed: OfferKind, name: string, place: Record<string, unknown>) {
  const other = await otherHalf(database, userId, changed, name);
  if (other.error) return false;
  return !other.id || !(await database.from(other.table).update(place).eq('id', other.id)).error;
}
