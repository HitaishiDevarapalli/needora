import { BUSINESS_COOKIE } from '@/lib/businessOffers';

/** Which business this browser has open. */
export const openBusinessId = () => document.cookie.split('; ').find((part) => part.startsWith(BUSINESS_COOKIE + '='))?.split('=')[1] || '';

export async function openBusiness(id: string) {
  const response = await fetch('/api/business/choose', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
  return response.ok;
}

/** A notification links to one business with ?business=…. It is opened before the page loads its records. */
export async function openBusinessFromAddress() {
  const url = new URL(window.location.href);
  const id = url.searchParams.get('business');
  if (!id) return;
  await openBusiness(id).catch(() => false);
  url.searchParams.delete('business');
  window.history.replaceState(null, '', url.pathname + url.search);
}
