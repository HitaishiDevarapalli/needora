export const RETAILER_TABS = ['overview', 'storefront-builder', 'orders', 'offline-customers', 'shop-profile', 'shop-location', 'products', 'reels', 'enquiries', 'jobs', 'kyc'] as const;
export const SERVICE_TABS = ['overview', 'profile', 'agreements', 'reels', 'reviews', 'services', 'appointments', 'availability', 'enquiries', 'jobs'] as const;

/** Other words people use in a dashboard address, such as /retailer/settings. */
const OTHER_NAMES: Record<'retailer' | 'service-partner', Record<string, string>> = {
  retailer: { leads: 'enquiries', settings: 'shop-profile', profile: 'shop-profile', location: 'shop-location', storefront: 'storefront-builder', customers: 'offline-customers', order: 'orders', product: 'products' },
  'service-partner': { bookings: 'appointments', leads: 'appointments', settings: 'profile', kyc: 'profile' },
};

export type PartnerRole = 'retailer' | 'service-partner';
export type RetailerTab = typeof RETAILER_TABS[number];
export type ServiceTab = typeof SERVICE_TABS[number];
export type PartnerTab<R extends PartnerRole> = R extends 'retailer' ? RetailerTab : ServiceTab;

export function parsePartnerTab<R extends PartnerRole>(role: R, value: string | null): PartnerTab<R> {
  const tabs: readonly string[] = role === 'retailer' ? RETAILER_TABS : SERVICE_TABS;
  return (value && tabs.includes(value) ? value : 'overview') as PartnerTab<R>;
}

/** Where /retailer/<section> goes: the dashboard, open on that section. */
export function partnerSectionHref(role: PartnerRole, section: string) {
  return partnerTabHref(role, parsePartnerTab(role, OTHER_NAMES[role][section] || section));
}

export function partnerTabHref<R extends PartnerRole>(role: R, tab: PartnerTab<R>): string {
  return `/${role}${tab === 'overview' ? '' : '?tab=' + encodeURIComponent(tab)}`;
}

// Match the order transition rules enforced by needora_update_order in Supabase.
export const RETAILER_ORDER_ACTIONS: Record<string, ReadonlyArray<{ status: string; label: string }>> = {
  placed: [{ status: 'accepted', label: 'Accept order' }, { status: 'rejected', label: 'Reject' }],
  confirmed: [{ status: 'packed', label: 'Mark as packed' }, { status: 'cancelled', label: 'Cancel order' }],
  packed: [{ status: 'out_for_delivery', label: 'Send out for delivery' }, { status: 'cancelled', label: 'Cancel order' }],
  shipped: [{ status: 'out_for_delivery', label: 'Send out for delivery' }, { status: 'delivered', label: 'Mark as delivered' }],
  out_for_delivery: [{ status: 'delivered', label: 'Mark as delivered' }],
};

/** What an order can do next, worded for collection when the customer pays at the store. */
export function orderActions(status: string, paymentMethod?: string) {
  const actions = RETAILER_ORDER_ACTIONS[status] || [];
  if (paymentMethod !== 'in_store_pickup') return actions;
  return actions.map((action) => ({
    ...action,
    label: action.status === 'out_for_delivery' ? 'Ready to collect' : action.status === 'delivered' ? 'Mark as collected' : action.label,
  }));
}
