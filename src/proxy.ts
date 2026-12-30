import { NextRequest, NextResponse } from 'next/server';
import { enforceApiGuard } from '@/lib/security/api-guard';
import { CHECK_COOKIE, hasPass } from '@/lib/security/turnstile';

import { PORTAL_HEADER, portalCookie, portalOf, portalOfApi, type Portal } from '@/lib/auth/portal';

const ACCESS_COOKIE = 'needora_supabase_access';
const REFRESH_COOKIE = 'needora_supabase_refresh';

interface EdgeAuthEntry {
  userId: string;
  blocked: boolean;
  isAdmin: boolean;
  hasRetailer: boolean;
  hasProvider: boolean;
  expiresAt: number;
}

// Where bots do harm: new accounts, text messages and partner applications.
const CHECKED_PAGES = ['/signup', '/partner/retailer', '/partner/service'];
const CHECKED_APIS = ['/api/auth/register', '/api/auth/otp', '/api/partners/apply'];

const EDGE_CACHE_TTL_MS = 20_000;
const edgeAuthCache = new Map<string, EdgeAuthEntry>();

function redirectTo(req: NextRequest, path: string, params?: Record<string, string>) {
  const url = req.nextUrl.clone();
  url.pathname = path;
  url.search = '';
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      url.searchParams.set(k, v);
    }
  }
  return NextResponse.redirect(url);
}

function decodeJwtPayload(token: string): { sub?: string; exp?: number; aal?: string } | null {
  try {
    const part = token.split('.')[1];
    if (!part) return null;
    const padded = part.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((part.length + 3) % 4);
    return JSON.parse(atob(padded)) as { sub?: string; exp?: number; aal?: string };
  } catch {
    return null;
  }
}

interface RenewedSession {
  access_token: string;
  refresh_token: string;
  expires_in: number;
}

/** Access lasts an hour. Renew it here so an open portal does not fall back to the sign-in page. */
async function renewSession(req: NextRequest, supabaseUrl: string, publicKey: string, portal: Portal): Promise<RenewedSession | null> {
  const refreshToken = req.cookies.get(portalCookie(REFRESH_COOKIE, portal))?.value;
  if (!refreshToken) return null;
  try {
    const response = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST',
      headers: { apikey: publicKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken }),
      cache: 'no-store',
    });
    if (!response.ok) return null;
    const session = (await response.json()) as Partial<RenewedSession>;
    return session.access_token && session.refresh_token ? (session as RenewedSession) : null;
  } catch {
    return null;
  }
}

export async function proxy(req: NextRequest) {
  const { pathname, search, searchParams } = req.nextUrl;
  // Replaces whatever the browser sent, so only this file decides which sign-in is used.
  const portal = pathname.startsWith('/api/') ? portalOfApi(pathname, searchParams, req.headers.get('referer')) : portalOf(pathname + search);
  req.headers.set(PORTAL_HEADER, portal);

  if (pathname.startsWith('/api/')) {
    const guarded = await enforceApiGuard(req);
    if (guarded) return guarded;
    if (req.method === 'POST' && CHECKED_APIS.includes(pathname) && !hasPass(req.cookies.get(CHECK_COOKIE)?.value)) {
      return NextResponse.json({ error: 'Reload this page and complete the security check first.', checkRequired: true }, { status: 403 });
    }
    return NextResponse.next({ request: req });
  }
  if (CHECKED_PAGES.includes(pathname) && !hasPass(req.cookies.get(CHECK_COOKIE)?.value)) {
    return redirectTo(req, '/security-check', { next: pathname + req.nextUrl.search });
  }

  const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
  const publicKey = (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ''
  ).trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/auth/') ||
    pathname === '/login' ||
    pathname === '/signup' ||
    pathname === '/customer' ||
    pathname === '/customer/home' ||
    pathname === '/profile/help' ||
    pathname === '/profile/policy' ||
    pathname === '/sell' ||
    pathname === '/partner'
  ) {
    return NextResponse.next({ request: req });
  }

  // Fail closed on /admin routes when Supabase credentials are unconfigured.
  if (!supabaseUrl || !publicKey || !serviceKey || supabaseUrl.includes('your-project.supabase.co')) {
    if (pathname === '/admin' || pathname.startsWith('/admin/')) {
      return redirectTo(req, '/login', { next: pathname, reason: 'database_unconfigured' });
    }
    return NextResponse.next({ request: req });
  }

  let token = req.cookies.get(portalCookie(ACCESS_COOKIE, portal))?.value;
  const expiry = token ? decodeJwtPayload(token)?.exp : undefined;
  let renewed: RenewedSession | null = null;
  if (!token || (expiry && expiry * 1000 < Date.now())) {
    renewed = await renewSession(req, supabaseUrl, publicKey, portal);
    if (renewed) {
      token = renewed.access_token;
      // The page being opened reads the new tokens straight away.
      req.cookies.set(portalCookie(ACCESS_COOKIE, portal), renewed.access_token);
      req.cookies.set(portalCookie(REFRESH_COOKIE, portal), renewed.refresh_token);
    }
  }
  const response = await guardPage(req, token, { supabaseUrl, publicKey, serviceKey });
  if (renewed) {
    const persistent = req.cookies.get(portalCookie('needora_auth_persistence', portal))?.value !== 'session';
    const options = { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/' };
    response.cookies.set(portalCookie(ACCESS_COOKIE, portal), renewed.access_token, { ...options, ...(persistent ? { maxAge: renewed.expires_in } : {}) });
    response.cookies.set(portalCookie(REFRESH_COOKIE, portal), renewed.refresh_token, { ...options, ...(persistent ? { maxAge: 60 * 60 * 24 * 30 } : {}) });
  }
  return response;
}

async function guardPage(
  req: NextRequest,
  token: string | undefined,
  { supabaseUrl, publicKey, serviceKey }: { supabaseUrl: string; publicKey: string; serviceKey: string }
) {
  const { pathname, search } = req.nextUrl;
  // The whole address, so /retailer?tab=orders still opens the orders after signing in.
  const next = pathname + search;
  if (!token) {
    // The partner forms are for people joining. Their first step creates the account.
    if (pathname === '/partner/retailer' || pathname === '/partner/service') return NextResponse.next({ request: req });
    return redirectTo(req, '/login', { next });
  }

  const claims = decodeJwtPayload(token);
  if (!claims?.sub || (claims.exp && claims.exp * 1000 < Date.now())) {
    return redirectTo(req, '/login', { next });
  }

  // Cryptographically verify user JWT & partner roles with a 20s Edge TTL cache per token
  const cacheKey = `${token.slice(-32)}:${claims.sub}`;
  const cachedEntry = edgeAuthCache.get(cacheKey);
  if (cachedEntry && cachedEntry.expiresAt > Date.now()) {
    if (cachedEntry.blocked) {
      return redirectTo(req, '/login', { blocked: '1' });
    }
    if ((pathname === '/admin' || pathname.startsWith('/admin/')) && !cachedEntry.isAdmin) {
      // Say why, and offer the admin sign-in. Sending people to the shop front looked like a broken link.
      return redirectTo(req, '/login', { next, denied: 'admin' });
    }
    return NextResponse.next({ request: req });
  }

  let verifiedUser: { id: string; factors?: Array<{ status?: string }> } | null = null;
  try {
    const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: publicKey,
      },
      cache: 'no-store',
    });
    if (!userRes.ok) {
      edgeAuthCache.delete(cacheKey);
      return redirectTo(req, '/login', { next });
    }
    verifiedUser = (await userRes.json()) as { id: string; factors?: Array<{ status?: string }> };
  } catch {
    return redirectTo(req, '/login', { next });
  }

  if (!verifiedUser?.id) {
    return redirectTo(req, '/login', { next });
  }

  if (!serviceKey) {
    return NextResponse.next({ request: req });
  }

  const restHeaders = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
  };

  try {
    const [custRes, admRes, retRes, srvRes] = await Promise.all([
      fetch(
        `${supabaseUrl}/rest/v1/customers?id=eq.${encodeURIComponent(verifiedUser.id)}&select=is_active,is_deleted&limit=1`,
        { headers: restHeaders, cache: 'no-store' }
      ),
      fetch(
        `${supabaseUrl}/rest/v1/admin_users?user_id=eq.${encodeURIComponent(verifiedUser.id)}&is_active=eq.true&select=role_key&limit=1`,
        { headers: restHeaders, cache: 'no-store' }
      ),
      fetch(
        `${supabaseUrl}/rest/v1/retailer_profiles?customer_id=eq.${encodeURIComponent(verifiedUser.id)}&select=id&limit=1`,
        { headers: restHeaders, cache: 'no-store' }
      ),
      fetch(
        `${supabaseUrl}/rest/v1/service_provider_profiles?customer_id=eq.${encodeURIComponent(verifiedUser.id)}&select=id&limit=1`,
        { headers: restHeaders, cache: 'no-store' }
      ),
    ]);
    const [custRows, admRows, retRows, srvRows] = (await Promise.all([
      custRes.json().catch(() => []),
      admRes.json().catch(() => []),
      retRes.json().catch(() => []),
      srvRes.json().catch(() => []),
    ])) as [
      Array<{ is_active?: boolean; is_deleted?: boolean }>,
      Array<{ role_key?: string }>,
      Array<{ id?: string }>,
      Array<{ id?: string }>,
    ];

    const entry: EdgeAuthEntry = {
      userId: verifiedUser.id,
      blocked: Boolean(custRows?.[0] && (custRows[0].is_active === false || custRows[0].is_deleted === true)),
      isAdmin: Array.isArray(admRows) && admRows.length > 0,
      hasRetailer: Array.isArray(retRows) && retRows.length > 0,
      hasProvider: Array.isArray(srvRows) && srvRows.length > 0,
      expiresAt: Date.now() + EDGE_CACHE_TTL_MS,
    };
    if (edgeAuthCache.size > 400) edgeAuthCache.clear();
    edgeAuthCache.set(cacheKey, entry);

    if (entry.blocked) {
      return redirectTo(req, '/login', { blocked: '1' });
    }
    if ((pathname === '/admin' || pathname.startsWith('/admin/')) && !entry.isAdmin) {
      // Say why, and offer the admin sign-in. Sending people to the shop front looked like a broken link.
      return redirectTo(req, '/login', { next, denied: 'admin' });
    }
  } catch {
    return redirectTo(req, '/login', { next });
  }

  return NextResponse.next({ request: req });
}

export const config = {
  matcher: [
    '/api/:path*',
    '/admin',
    '/admin/:path*',
    '/customer',
    '/customer/:path*',
    '/dashboard/customer',
    '/profile',
    '/profile/:path*',
    '/retailer',
    '/retailer/:path*',
    '/partner/:path*',
    '/signup',
    '/provider',
    '/provider/dashboard',
    '/provider/:path*',
    '/service-partner',
    '/service-partner/:path*',
    '/business',
    '/business/:path*',
    '/merchant',
    '/merchant/:path*',
    '/orders/:path*',
    '/appointments/:path*',
    '/enquiries',
    '/notifications',
  ],
};
