/** Every section of the business dashboard. Which ones show depends on what the business offers. */
export const BUSINESS_TABS = [
  'overview', 'stock', 'orders', 'appointments', 'products', 'services', 'enquiries', 'jobs', 'offer', 'offline-customers', 'availability', 'reviews',
  'shop-profile', 'shop-location', 'storefront-builder', 'kyc', 'profile', 'agreements', 'gold', 'photos', 'price-card', 'reels',
] as const;
export type BusinessTab = typeof BUSINESS_TABS[number];

/** Other words people use in a dashboard address, such as /business/settings. */
const OTHER_NAMES: Record<'retailer' | 'service-partner', Record<string, BusinessTab>> = {
  retailer: { leads: 'enquiries', settings: 'shop-profile', profile: 'shop-profile', location: 'shop-location', storefront: 'storefront-builder', inventory: 'stock', customers: 'offline-customers', order: 'orders', product: 'products', bookings: 'appointments' },
  'service-partner': { bookings: 'appointments', leads: 'appointments', settings: 'profile', location: 'shop-location', storefront: 'storefront-builder' },
};

export function parseBusinessTab(value: string | null | undefined): BusinessTab {
  return (BUSINESS_TABS as readonly string[]).includes(value || '') ? (value as BusinessTab) : 'overview';
}

export function businessTabHref(tab: BusinessTab): string {
  return `/business${tab === 'overview' ? '' : '?tab=' + encodeURIComponent(tab)}`;
}

/** Where /business/<section>, or an older /retailer or /service-partner address, goes. */
export function businessSectionHref(section: string | undefined, from: 'retailer' | 'service-partner' = 'retailer') {
  return businessTabHref(parseBusinessTab((section && OTHER_NAMES[from][section]) || section));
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
