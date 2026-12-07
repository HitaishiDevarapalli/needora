import { NextRequest, NextResponse } from 'next/server';

const ACCESS_COOKIE = 'needora_supabase_access';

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
    pathname === '/admin/mfa-challenge'
  ) {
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

  if (!supabaseUrl || !publicKey) {
    return redirectTo(req, '/login', { next: pathname });
  }

  // Cryptographically verify user JWT with Supabase Auth in Edge runtime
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
      return redirectTo(req, '/login', { next: pathname });
    }
    verifiedUser = (await userRes.json()) as { id: string; factors?: Array<{ status?: string }> };
  } catch {
    return redirectTo(req, '/login', { next: pathname });
  }

  if (!verifiedUser?.id) {
    return redirectTo(req, '/login', { next: pathname });
  }

  // Enforce MFA AAL2 when verified TOTP factor exists
  const hasVerifiedMfa = Boolean(verifiedUser.factors?.some((f) => f.status === 'verified'));
  if (hasVerifiedMfa && claims.aal !== 'aal2') {
    return redirectTo(req, '/auth/mfa-verify', { next: pathname });
  }

  if (!serviceKey) {
    return NextResponse.next();
  }

  const restHeaders = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
  };

  try {
    const custRes = await fetch(
      `${supabaseUrl}/rest/v1/customers?id=eq.${encodeURIComponent(verifiedUser.id)}&select=is_active,is_deleted&limit=1`,
      { headers: restHeaders, cache: 'no-store' }
    );
    const custRows = (await custRes.json()) as Array<{ is_active?: boolean; is_deleted?: boolean }>;
    if (custRows?.[0] && (custRows[0].is_active === false || custRows[0].is_deleted === true)) {
      return redirectTo(req, '/login', { blocked: '1' });
    }

    if (pathname === '/admin' || pathname.startsWith('/admin/')) {
      const admRes = await fetch(
        `${supabaseUrl}/rest/v1/admin_users?user_id=eq.${encodeURIComponent(verifiedUser.id)}&is_active=eq.true&select=role_key&limit=1`,
        { headers: restHeaders, cache: 'no-store' }
      );
      const admRows = (await admRes.json()) as Array<{ role_key?: string }>;
      if (!Array.isArray(admRows) || admRows.length === 0) {
        return redirectTo(req, '/customer', { denied: 'admin' });
      }
      return NextResponse.next();
    }

    if (pathname === '/retailer' || pathname.startsWith('/retailer/')) {
      const [retRes, admRes] = await Promise.all([
        fetch(
          `${supabaseUrl}/rest/v1/retailer_profiles?customer_id=eq.${encodeURIComponent(verifiedUser.id)}&select=kyc_status,is_active&limit=1`,
          { headers: restHeaders, cache: 'no-store' }
        ),
        fetch(
          `${supabaseUrl}/rest/v1/admin_users?user_id=eq.${encodeURIComponent(verifiedUser.id)}&is_active=eq.true&select=id&limit=1`,
          { headers: restHeaders, cache: 'no-store' }
        ),
      ]);
      const retRows = (await retRes.json()) as Array<{ kyc_status?: string; is_active?: boolean }>;
      const admRows = (await admRes.json()) as Array<{ id?: string }>;
      const isApprovedRetailer = Boolean(retRows?.[0]?.is_active && retRows[0].kyc_status === 'approved');
      const isAdmin = Array.isArray(admRows) && admRows.length > 0;
      if (!isApprovedRetailer && !isAdmin) {
        if (retRows?.[0]) {
          return redirectTo(req, '/merchant/pending-kyc');
        }
        return redirectTo(req, '/profile/become-merchant');
      }
      return NextResponse.next();
    }

    if (
      pathname === '/provider' ||
      pathname.startsWith('/provider/') ||
      pathname === '/service-partner' ||
      pathname.startsWith('/service-partner/')
    ) {
      const [provRes, admRes] = await Promise.all([
        fetch(
          `${supabaseUrl}/rest/v1/service_provider_profiles?customer_id=eq.${encodeURIComponent(verifiedUser.id)}&select=approval_status,is_active&limit=1`,
          { headers: restHeaders, cache: 'no-store' }
        ),
        fetch(
          `${supabaseUrl}/rest/v1/admin_users?user_id=eq.${encodeURIComponent(verifiedUser.id)}&is_active=eq.true&select=id&limit=1`,
          { headers: restHeaders, cache: 'no-store' }
        ),
      ]);
      const provRows = (await provRes.json()) as Array<{ approval_status?: string; is_active?: boolean }>;
      const admRows = (await admRes.json()) as Array<{ id?: string }>;
      const isApprovedProvider = Boolean(provRows?.[0]?.is_active && provRows[0].approval_status === 'active');
      const isAdmin = Array.isArray(admRows) && admRows.length > 0;
      if (!isApprovedProvider && !isAdmin) {
        if (provRows?.[0]) {
          return redirectTo(req, '/merchant/pending-kyc');
        }
        return redirectTo(req, '/profile/become-merchant');
      }
      return NextResponse.next();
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
    '/admin/:path*',
  ],
};
