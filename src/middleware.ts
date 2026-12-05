import { NextRequest, NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  MFA_COOKIE_NAME,
  USER_SESSION_COOKIE,
  verifyAdminTokenEdge,
  verifyMfaAal2CookieEdge,
  verifyUnifiedSessionTokenEdge,
} from '@/lib/auth/edgeSession';
import { isAdminRole, isServiceRole } from '@/lib/rbac';

function buildRedirect(req: NextRequest, targetPath: string, params?: Record<string, string>) {
  const url = req.nextUrl.clone();
  url.pathname = targetPath;
  url.search = '';
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      url.searchParams.set(k, v);
    }
  }
  return NextResponse.redirect(url);
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Never block Next internals, static assets, or public auth entry pages
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon') ||
    pathname.startsWith('/auth/') ||
    pathname === '/login' ||
    pathname === '/admin/mfa-challenge'
  ) {
    return NextResponse.next();
  }

  const userToken = req.cookies.get(USER_SESSION_COOKIE)?.value;
  const adminToken = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  const mfaToken = req.cookies.get(MFA_COOKIE_NAME)?.value;

  const [session, adminSession] = await Promise.all([
    verifyUnifiedSessionTokenEdge(userToken),
    verifyAdminTokenEdge(adminToken),
  ]);

  // 1. Protect Admin Portal Routes (/admin, /admin/dashboard, /admin/[module])
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    const hasUnifiedAdmin = Boolean(session && isAdminRole(session.roles));
    const unifiedMfaOk = Boolean(
      session &&
        (session.mfaVerified || (await verifyMfaAal2CookieEdge(mfaToken, session.userId)))
    );

    if (adminSession && adminSession.mfaVerified) {
      return NextResponse.next();
    }

    if (hasUnifiedAdmin && unifiedMfaOk) {
      return NextResponse.next();
    }

    if (hasUnifiedAdmin && !unifiedMfaOk) {
      return buildRedirect(req, '/admin/mfa-challenge', { next: pathname });
    }

    // Authenticated non-admin attempting direct Admin URL access -> deny back to their own portal
    if (session && !hasUnifiedAdmin) {
      return buildRedirect(req, '/customer', { denied: 'admin_required' });
    }

    return buildRedirect(req, '/admin/mfa-challenge', { next: pathname });
  }

  // 2. Protect Retailer Partner Portal Routes (/retailer, /retailer/*, /partner/retailer)
  if (
    pathname === '/retailer' ||
    pathname.startsWith('/retailer/') ||
    pathname === '/partner/retailer'
  ) {
    if (!session) {
      return buildRedirect(req, '/auth/login', { portal: 'retailer_partner', next: pathname });
    }
    const adminBypass = isAdminRole(session.roles) && Boolean(session.mfaVerified);
    if (!adminBypass) {
      const hasRetailerRole = session.roles.includes('retailer_partner');
      if (session.retailerStatus === 'pending' || session.retailerStatus === 'rejected' || session.retailerStatus === 'suspended') {
        return buildRedirect(req, '/profile/become-merchant', {
          type: 'retailer',
          status: session.retailerStatus,
        });
      }
      if (!hasRetailerRole || session.retailerStatus !== 'approved') {
        return buildRedirect(req, '/customer', { denied: 'retailer_approval_required' });
      }
    }
    return NextResponse.next();
  }

  // 3. Protect Service Provider Portal Routes (/provider/*, /service-partner*)
  if (
    pathname === '/provider' ||
    pathname.startsWith('/provider/') ||
    pathname === '/service-partner' ||
    pathname.startsWith('/service-partner/')
  ) {
    if (!session) {
      return buildRedirect(req, '/auth/login', { portal: 'service_provider', next: pathname });
    }
    const adminBypass = isAdminRole(session.roles) && Boolean(session.mfaVerified);
    if (!adminBypass) {
      const hasProviderRole = session.roles.some((r) => isServiceRole(r));
      if (session.serviceStatus === 'pending' || session.serviceStatus === 'rejected' || session.serviceStatus === 'suspended') {
        return buildRedirect(req, '/profile/become-merchant', {
          type: 'service',
          status: session.serviceStatus,
        });
      }
      if (!hasProviderRole || session.serviceStatus !== 'approved') {
        return buildRedirect(req, '/customer', { denied: 'provider_approval_required' });
      }
    }
    return NextResponse.next();
  }

  // 4. Protect Customer Portal & Profile Routes (/customer, /customer/*, /dashboard/customer, /profile/*)
  if (
    pathname === '/customer' ||
    pathname.startsWith('/customer/') ||
    pathname === '/dashboard/customer' ||
    pathname === '/profile' ||
    pathname.startsWith('/profile/')
  ) {
    if (!session) {
      return buildRedirect(req, '/auth/login', { portal: 'customer', next: pathname });
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/retailer/:path*',
    '/partner/:path*',
    '/provider/:path*',
    '/service-partner/:path*',
    '/customer/:path*',
    '/dashboard/customer',
    '/profile/:path*',
  ],
};
