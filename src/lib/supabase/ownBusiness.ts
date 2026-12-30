import { cookies } from 'next/headers';
import type { SupabaseClient } from '@supabase/supabase-js';
import { BUSINESS_COOKIE, PROFILE_TABLE, type OfferKind } from '@/lib/businessOffers';

type Row = Record<string, any>;
/** One business of an owner: its shop record, its service record, or both. */
export interface OwnBusiness { id: string; products: Row | null; services: Row | null }
type Failure = { code?: string; message: string };

export const MOST_BUSINESSES = 10;

/** Everything an account owns, oldest first. A shop and a service with the same business_id are one business. */
export async function ownBusinesses(database: SupabaseClient, userId: string): Promise<{ data: OwnBusiness[]; error: Failure | null }> {
  const kinds = ['products', 'services'] as const;
  const results = await Promise.all(kinds.map((kind) => database.from(PROFILE_TABLE[kind]).select('*').eq('customer_id', userId).order('created_at', { ascending: true })));
  const error = results.find((result) => result.error)?.error;
  if (error) return { data: [], error };
  const found = new Map<string, OwnBusiness>();
  const rows = results.flatMap((result, index) => ((result.data || []) as Row[]).map((row) => ({ kind: kinds[index] as OfferKind, row })))
    .sort((a, b) => String(a.row.created_at || '').localeCompare(String(b.row.created_at || '')));
  for (const { kind, row } of rows) {
    // Before the business_id column arrives, an account has one of each at most.
    const id = String(row.business_id || 'only');
    const business = found.get(id) || { id, products: null, services: null };
    business[kind] ??= row;
    found.set(id, business);
  }
  return { data: [...found.values()], error: null };
}

/** Matches a business by its own id, or by the id of its shop or service record. */
export const findBusiness = (all: OwnBusiness[], id: string | undefined) =>
  id ? all.find((business) => [business.id, business.products?.id, business.services?.id].includes(id)) : undefined;

export async function chosenId() {
  return (await cookies()).get(BUSINESS_COOKIE)?.value || '';
}

/** The business whose dashboard is open: the one the owner chose, otherwise their first. Never someone else's. */
export async function currentBusiness(database: SupabaseClient, userId: string) {
  const [{ data: all, error }, chosen] = await Promise.all([ownBusinesses(database, userId), chosenId()]);
  return { all, error, current: findBusiness(all, chosen) || all[0] || null };
}

/** The shop or service record of the open business. */
export async function ownHalf(database: SupabaseClient, kind: OfferKind, userId: string): Promise<{ data: Row | null; error: Failure | null }> {
  const { current, error } = await currentBusiness(database, userId);
  return { data: current?.[kind] || null, error };
}

export async function chooseBusiness(id: string) {
  // The dashboard reads this to notice that another tab switched. It grants nothing: ownership is checked on every request.
  (await cookies()).set(BUSINESS_COOKIE, id, { httpOnly: false, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 365 });
}

/** True when an email address already belongs to somebody else's business. */
export async function emailTaken(database: SupabaseClient, userId: string, email: string) {
  const found = await Promise.all(Object.values(PROFILE_TABLE).map((table) => database.from(table).select('id').eq('contact_email', email).neq('customer_id', userId).limit(1)));
  return found.some((result) => (result.data || []).length > 0);
}
