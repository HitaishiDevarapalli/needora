export const RETAILER_TABS = ['overview', 'orders', 'offline-customers', 'shop-profile', 'shop-location', 'products', 'reels', 'enquiries', 'kyc', 'branches', 'subscription', 'upload'] as const;
export const SERVICE_TABS = ['overview', 'profile', 'locations', 'requests', 'agreements', 'reels', 'reviews', 'services', 'appointments', 'availability', 'enquiries', 'live-leads', 'subscription', 'upload'] as const;

export type PartnerRole = 'retailer' | 'service-partner';
export type RetailerTab = typeof RETAILER_TABS[number];
export type ServiceTab = typeof SERVICE_TABS[number];
export type PartnerTab<R extends PartnerRole> = R extends 'retailer' ? RetailerTab : ServiceTab;

export function parsePartnerTab<R extends PartnerRole>(role: R, value: string | null): PartnerTab<R> {
  const tabs: readonly string[] = role === 'retailer' ? RETAILER_TABS : SERVICE_TABS;
  return (value && tabs.includes(value) ? value : 'overview') as PartnerTab<R>;
}

export function partnerTabHref<R extends PartnerRole>(role: R, tab: PartnerTab<R>): string {
  return `/${role}${tab === 'overview' ? '' : '?tab=' + encodeURIComponent(tab)}`;
}

// Match the order transition rules enforced by needora_update_order in Supabase.
export const RETAILER_ORDER_ACTIONS: Record<string, ReadonlyArray<{ status: string; label: string }>> = {
  placed: [{ status: 'accepted', label: 'Accept' }, { status: 'rejected', label: 'Reject' }],
  confirmed: [{ status: 'packed', label: 'Packed' }, { status: 'cancelled', label: 'Cancel' }],
  packed: [{ status: 'shipped', label: 'Shipped' }, { status: 'out_for_delivery', label: 'Out for delivery' }, { status: 'cancelled', label: 'Cancel' }],
  shipped: [{ status: 'out_for_delivery', label: 'Out for delivery' }, { status: 'delivered', label: 'Delivered' }],
  out_for_delivery: [{ status: 'delivered', label: 'Delivered' }],
};
