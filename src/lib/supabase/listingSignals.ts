import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getOpenState, type OpenState } from '@/lib/businessHours';

export interface RatingSummary { rating: number; count: number }
export interface ListingSignals {
  ratings: Map<string, RatingSummary>;
  /** Reviews left for one product, by its id. */
  products: Map<string, RatingSummary>;
  openStates: Map<string, OpenState>;
  /** Retailers on a paid plan with priority placement. Always disclosed as sponsored. */
  sponsored: Set<string>;
}

/** Approved customer reviews only, averaged per business. */
export async function loadRatings(database: SupabaseClient) {
  const [retailer, service, provider] = await Promise.all([
    database.from('retailer_reviews').select('retailer_id,rating').eq('is_approved', true).limit(5000),
    database.from('service_reviews').select('provider_id,rating').eq('is_approved', true).limit(5000),
    database.from('provider_reviews').select('provider_id,rating').eq('is_approved', true).limit(5000),
  ]);
  const totals = new Map<string, { sum: number; count: number }>();
  const add = (id: unknown, rating: unknown) => {
    const value = Number(rating);
    if (!id || !(value > 0)) return;
    const total = totals.get(String(id)) || { sum: 0, count: 0 };
    total.sum += value;
    total.count += 1;
    totals.set(String(id), total);
  };
  for (const [name, result] of Object.entries({ retailer, service, provider })) {
    if (result.error) console.warn(`Listing ratings: ${name} reviews unavailable`, result.error.message);
  }
  (retailer.data || []).forEach((row) => add(row.retailer_id, row.rating));
  [...(service.data || []), ...(provider.data || [])].forEach((row) => add(row.provider_id, row.rating));
  return new Map(
    [...totals].map(([id, t]) => [id, { rating: Math.round((t.sum / t.count) * 10) / 10, count: t.count }] as const)
  );
}

/**
 * Extra facts for listing cards. Each source is optional: when one cannot be
 * read the card simply omits that fact rather than showing a made-up value.
 */
export async function loadListingSignals(database: SupabaseClient): Promise<ListingSignals> {
  const [ratings, reviewed, hours, subscriptions] = await Promise.all([
    loadRatings(database),
    database.from('retailer_reviews').select('product_id,rating').eq('is_approved', true).not('product_id', 'is', null).limit(5000),
    database.from('retailer_profiles').select('id,business_hours,temporarily_closed').eq('is_active', true).limit(1000),
    database
      .from('subscriptions')
      .select('retailer_id,plan:subscription_plans!inner(has_priority_listing)')
      .eq('status', 'active')
      .eq('plan.has_priority_listing', true)
      .gt('current_period_end', new Date().toISOString())
      .limit(1000),
  ]);
  if (hours.error) console.warn('Listing hours unavailable', hours.error.message);
  if (subscriptions.error) console.warn('Sponsored placements unavailable', subscriptions.error.message);
  const openStates = new Map<string, OpenState>();
  for (const row of hours.data || []) {
    const state = getOpenState(row.business_hours, Boolean(row.temporarily_closed));
    if (state) openStates.set(String(row.id), state);
  }
  const products = new Map<string, RatingSummary>();
  for (const row of reviewed.data || []) {
    const old = products.get(String(row.product_id)) || { rating: 0, count: 0 };
    products.set(String(row.product_id), { rating: (old.rating * old.count + Number(row.rating)) / (old.count + 1), count: old.count + 1 });
  }
  return { ratings, products, openStates, sponsored: new Set((subscriptions.data || []).map((row) => String(row.retailer_id))) };
}
