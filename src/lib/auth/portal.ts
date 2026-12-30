/**
 * Four separate sign-ins on one browser: the customer site and each dashboard keep their own,
 * so the email used in one never opens another. The page being used decides which one applies.
 */
export type Portal = 'customer' | 'retailer' | 'service' | 'admin';
export const PORTAL_HEADER = 'x-needora-portal';

const HOMES: [RegExp, Portal][] = [
  [/^\/admin(\/|$)/, 'admin'],
  [/^\/(partner\/)?retailer(\/|$)|^\/merchant(\/|$)/, 'retailer'],
  [/^\/service-partner(\/|$)|^\/provider(\/|$)|^\/partner\/service(\/|$)/, 'service'],
];
/** Pages that belong to whichever portal they lead back to. */
const SHARED = /^\/(login|signup|security-check|auth\/[a-z-]+)$/;
const APIS: [RegExp, Portal][] = [
  [/^\/api\/admin\//, 'admin'],
  [/^\/api\/(sync\/)?retailer(\/|$)/, 'retailer'],
  [/^\/api\/(service-partner|sync\/provider)(\/|$)/, 'service'],
];
const match = (rules: [RegExp, Portal][], path: string) => rules.find(([rule]) => rule.test(path))?.[1];

export const asPortal = (value: unknown): Portal => (value === 'retailer' || value === 'service' || value === 'admin' ? value : 'customer');

/** `address` is a path with its query, such as /login?next=/retailer. */
export function portalOf(address: string): Portal {
  let url: URL;
  try { url = new URL(address, 'https://needora.invalid'); } catch { return 'customer'; }
  if (SHARED.test(url.pathname)) {
    const next = url.searchParams.get('next') || '';
    return next.startsWith('/') && !SHARED.test(next.split(/[?#]/)[0]) ? portalOf(next) : 'customer';
  }
  return match(HOMES, url.pathname) || 'customer';
}

/** For an API call: the page that made it, or the API's own portal when the browser didn't name the page. */
export function portalOfApi(path: string, query: URLSearchParams, referer: string | null): Portal {
  if (query.has('portal')) return asPortal(query.get('portal'));
  if (referer) {
    try { const page = new URL(referer); return portalOf(page.pathname + page.search); } catch { /* Not an address. */ }
  }
  return match(APIS, path) || 'customer';
}

/** Customers keep the original names, so nobody shopping is signed out by this. */
export const portalCookie = (name: string, portal: Portal) => (portal === 'customer' ? name : `${name}_${portal}`);

/** Where a portal opens after signing in. */
export const portalHome = (portal: Portal) => ({ customer: '/', retailer: '/retailer', service: '/service-partner', admin: '/admin' })[portal];
