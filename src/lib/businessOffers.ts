/** What a business offers. Each half has its own record; a business may have one or both. */
export type OfferKind = 'products' | 'services';
export type OfferState = 'none' | 'waiting' | 'on' | 'off' | 'rejected' | 'suspended';
export interface Offer { state: OfferState; id?: string; name?: string; category?: string; note?: string | null }
export type Offers = Record<OfferKind, Offer>;

/** One line in the list of an owner's businesses. */
export interface BusinessSummary { id: string; name: string; city?: string; state?: 'open' | 'waiting' | 'rejected' | 'closed'; waiting?: number }

/** Marks a half the owner turned off, so it is never mistaken for one Needora suspended. */
export const TURNED_OFF = 'Turned off by the owner';

/** Remembers which business an owner has open. */
export const BUSINESS_COOKIE = 'needora_business';

export const PROFILE_TABLE = { products: 'retailer_profiles', services: 'service_provider_profiles' } as const;

type Row = Record<string, any> | null | undefined;

export function offerOf(kind: OfferKind, row: Row): Offer {
  if (!row) return { state: 'none' };
  const products = kind === 'products';
  const status = String((products ? row.kyc_status : row.approval_status) || 'pending');
  const note = products ? row.kyc_rejection_reason : row.review_notes;
  const approved = status === (products ? 'approved' : 'active');
  const state: OfferState = approved
    ? row.is_active ? 'on' : note === TURNED_OFF ? 'off' : 'suspended'
    : !row.is_active || ['suspended', 'archived'].includes(status) ? 'suspended'
      : ['rejected', 'requires_reupload'].includes(status) || (status === 'under_review' && note) ? 'rejected' : 'waiting';
  return { state, id: row.id, name: products ? row.business_name : row.provider_name, category: row.primary_category, note: note === TURNED_OFF ? null : note || null };
}

/** The same name on both halves means one business, so customers see one page for it. */
export const sameBusiness = (shopName?: string | null, serviceName?: string | null) => {
  const plain = (name?: string | null) => (name || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  return Boolean(plain(shopName)) && plain(shopName) === plain(serviceName);
};
