import { NextRequest, NextResponse } from 'next/server';

const ACCESS_COOKIE = 'needora_supabase_access';

interface EdgeAuthEntry {
  userId: string;
  blocked: boolean;
  isAdmin: boolean;
  hasRetailer: boolean;
  hasProvider: boolean;
  expiresAt: number;
}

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

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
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
    pathname === '/admin' ||
    pathname.startsWith('/admin/') ||
    pathname === '/customer' ||
    pathname === '/customer/home' ||
    pathname === '/profile/help' ||
    pathname === '/profile/policy' ||
    pathname === '/profile/become-merchant'
  ) {
    return NextResponse.next();
  }

  // In preview environments without live Supabase credentials configured,
  // allow direct access to portal and account pages so all workflows can be explored.
  if (!supabaseUrl || !publicKey || !serviceKey || supabaseUrl.includes('your-project.supabase.co')) {
    return NextResponse.next();
  }

  const token = req.cookies.get(ACCESS_COOKIE)?.value;
  if (!token) {
    return redirectTo(req, '/login', { next: pathname });
  }

  const claims = decodeJwtPayload(token);
  if (!claims?.sub || (claims.exp && claims.exp * 1000 < Date.now())) {
    return redirectTo(req, '/login', { next: pathname });
  }

  // Cryptographically verify user JWT & partner roles with a 20s Edge TTL cache per token
  const cacheKey = `${token.slice(-32)}:${claims.sub}`;
  const cachedEntry = edgeAuthCache.get(cacheKey);
  if (cachedEntry && cachedEntry.expiresAt > Date.now()) {
    if (cachedEntry.blocked) {
      return redirectTo(req, '/login', { blocked: '1' });
    }
    if ((pathname === '/admin' || pathname.startsWith('/admin/')) && !cachedEntry.isAdmin) {
      return redirectTo(req, '/customer', { denied: 'admin' });
    }
    if ((pathname === '/retailer' || pathname.startsWith('/retailer/')) && !cachedEntry.hasRetailer && !cachedEntry.isAdmin) {
      return redirectTo(req, '/partner/retailer');
    }
    if (
      (pathname === '/provider' ||
        pathname.startsWith('/provider/') ||
        pathname === '/service-partner' ||
        pathname.startsWith('/service-partner/')) &&
      !cachedEntry.hasProvider &&
      !cachedEntry.isAdmin
    ) {
      return redirectTo(req, '/partner/service');
    }
    return NextResponse.next();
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
      return redirectTo(req, '/login', { next: pathname });
    }
    verifiedUser = (await userRes.json()) as { id: string; factors?: Array<{ status?: string }> };
  } catch {
    return redirectTo(req, '/login', { next: pathname });
  }

  if (!verifiedUser?.id) {
    return redirectTo(req, '/login', { next: pathname });
  }

  if (!serviceKey) {
    return NextResponse.next();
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
      return redirectTo(req, '/customer', { denied: 'admin' });
    }
    if ((pathname === '/retailer' || pathname.startsWith('/retailer/')) && !entry.hasRetailer && !entry.isAdmin) {
      return redirectTo(req, '/partner/retailer');
    }
    if (
      (pathname === '/provider' ||
        pathname.startsWith('/provider/') ||
        pathname === '/service-partner' ||
        pathname.startsWith('/service-partner/')) &&
      !entry.hasProvider &&
      !entry.isAdmin
    ) {
      return redirectTo(req, '/partner/service');
    }
  } catch {
    return redirectTo(req, '/login', { next: pathname });
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/customer/:path*',
    '/dashboard/customer',
    '/profile/:path*',
    '/retailer/:path*',
    '/partner/:path*',
    '/provider/:path*',
    '/service-partner/:path*',
    '/merchant',
    '/merchant/:path*',
    '/orders/:path*',
    '/appointments/:path*',
    '/my-enquiries',
    '/notifications',
  ],
};
