import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';
import { prisma, checkDatabaseConnection } from '@/lib/db';
import {
  PlatformRole,
  canSwitchToRole,
  getApprovedSwitchableRoles,
  getDefaultDashboardForRole,
  isAdminRole,
  normalizePlatformRole,
} from '@/lib/rbac';
import {
  ADMIN_COOKIE_NAME,
  MFA_COOKIE_NAME,
  USER_SESSION_COOKIE,
  getServerUnifiedSession,
  revalidateServerUnifiedSession,
  signUnifiedSession,
} from '@/lib/auth/unifiedSession';
import {
  isSupabaseAuthConfigured,
  loginWithSupabase,
  resolveSupabaseUnifiedSession,
  signupCustomerWithSupabase,
  verifySupabaseAccessTokenAndResolveSession,
} from '@/lib/auth/supabaseFallbackAuth';
import { signAdminToken } from '@/lib/admin/session';
import type { AdminRoleKey } from '@/lib/admin/rbac';

export const dynamic = 'force-dynamic';

function setUnifiedCookieOnStore(signed: string, maxAgeSeconds = 60 * 60 * 24 * 7) {
  cookies().set(USER_SESSION_COOKIE, signed, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: maxAgeSeconds,
  });
}

function clearAllAuthCookies() {
  const store = cookies();
  for (const name of [USER_SESSION_COOKIE, ADMIN_COOKIE_NAME, MFA_COOKIE_NAME]) {
    store.set(name, '', {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 0,
    });
  }
}

export async function GET() {
  const rawSession = getServerUnifiedSession();
  const session = await revalidateServerUnifiedSession();
  if (!session) {
    if (rawSession) {
      // Session existed in cookie but account was suspended/deleted/revoked in DB
      clearAllAuthCookies();
    }
    return NextResponse.json({
      authenticated: false,
      session: null,
      approvedRoles: [],
      accountBlocked: Boolean(rawSession),
    });
  }

  return NextResponse.json({
    authenticated: true,
    session,
    approvedRoles: getApprovedSwitchableRoles(session),
    redirectTo: getDefaultDashboardForRole(session.activeRole || session.roles[0]),
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      mode,
      name,
      email,
      phone,
      password,
      accessToken,
      requestedRole,
    } = body as {
      mode?: 'login' | 'signup' | 'supabase_sync' | 'switch_role' | 'verify_mobile_status';
      name?: string;
      email?: string;
      phone?: string;
      password?: string;
      accessToken?: string;
      requestedRole?: string;
    };

    // 1. Authorized Role Switcher (Server-enforced, only DB-approved roles allowed)
    if (mode === 'switch_role') {
      const session = await revalidateServerUnifiedSession();
      if (!session) {
        return NextResponse.json({ error: 'Authentication required to switch portal role.' }, { status: 401 });
      }

      const targetRole = normalizePlatformRole(requestedRole);
      if (!canSwitchToRole(session, targetRole)) {
        return NextResponse.json(
          {
            error: `Access denied: Your account does not have an active/approved "${targetRole}" role.`,
            approvedRoles: getApprovedSwitchableRoles(session),
          },
          { status: 403 }
        );
      }

      if (isAdminRole([targetRole]) && !session.mfaVerified) {
        return NextResponse.json(
          {
            authenticated: true,
            requiresMfa: true,
            redirectTo: '/admin/mfa-challenge',
            error: 'Google Authenticator TOTP verification required before entering Admin CMS.',
          },
          { status: 403 }
        );
      }

      const updatedSession = {
        ...session,
        activeRole: targetRole,
        exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
      };
      const signed = signUnifiedSession(updatedSession);
      setUnifiedCookieOnStore(signed);

      if (isAdminRole([targetRole]) && session.mfaVerified) {
        const adminToken = signAdminToken({
          userId: updatedSession.userId,
          name: updatedSession.name,
          email: updatedSession.email,
          role: (targetRole === 'super_admin' ? 'super_admin' : 'admin') as AdminRoleKey,
          mfaVerified: true,
          exp: Date.now() + 1000 * 60 * 60 * 8,
        });
        cookies().set(ADMIN_COOKIE_NAME, adminToken, {
          httpOnly: true,
          sameSite: 'lax',
          secure: process.env.NODE_ENV === 'production',
          path: '/',
          maxAge: 60 * 60 * 8,
        });
      }

      return NextResponse.json({
        authenticated: true,
        session: updatedSession,
        approvedRoles: getApprovedSwitchableRoles(updatedSession),
        redirectTo: getDefaultDashboardForRole(targetRole),
      });
    }

    // 2. Centralized Supabase Auth Token Sync (Mobile OTP or Google OAuth callback)
    if (mode === 'supabase_sync') {
      if (!accessToken || typeof accessToken !== 'string') {
        return NextResponse.json({ error: 'Supabase access token is required.' }, { status: 400 });
      }

      const existing = getServerUnifiedSession();
      const preferredRole = requestedRole ? normalizePlatformRole(requestedRole) : undefined;
      const syncRes = await verifySupabaseAccessTokenAndResolveSession(accessToken, {
        preferredRole,
        preserveMfaVerified: Boolean(existing?.mfaVerified),
      });

      if (syncRes.error || !syncRes.session) {
        return NextResponse.json(
          { error: syncRes.error || 'Unable to verify Supabase session.' },
          { status: syncRes.status || 401 }
        );
      }

      const sess = syncRes.session;
      const wantsAdmin = preferredRole && isAdminRole([preferredRole]);
      if (wantsAdmin && !isAdminRole(sess.roles)) {
        return NextResponse.json(
          { error: 'This Google account is not authorized as a Needora Administrator.' },
          { status: 403 }
        );
      }

      const signed = signUnifiedSession(sess);
      setUnifiedCookieOnStore(signed);

      let redirectTo = getDefaultDashboardForRole(sess.activeRole);
      let requiresMfa = false;
      if (wantsAdmin || (isAdminRole(sess.roles) && sess.activeRole && isAdminRole([sess.activeRole]))) {
        if (!sess.mfaVerified) {
          requiresMfa = true;
          redirectTo = '/admin/mfa-challenge';
        }
      }

      return NextResponse.json({
        authenticated: true,
        session: sess,
        approvedRoles: getApprovedSwitchableRoles(sess),
        requiresMfa,
        requiresPhoneVerification: !sess.mobileVerified,
        redirectTo,
      });
    }

    // 3. Password Login / Customer Registration (Never trusts client role field!)
    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
    }

    const dbHealth = await checkDatabaseConnection();
    const supabaseAuthReady = isSupabaseAuthConfigured();

    if (!dbHealth.connected && !supabaseAuthReady) {
      return NextResponse.json(
        {
          error:
            'Authentication service is temporarily unavailable because the database is not connected.',
          needsDatabaseConfig: true,
        },
        { status: 503 }
      );
    }

    const cleanEmail = String(email).toLowerCase().trim();

    if (mode === 'signup') {
      if (!name || String(name).trim().length < 2) {
        return NextResponse.json({ error: 'Please enter your full name.' }, { status: 400 });
      }

      if (supabaseAuthReady) {
        const sbRes = await signupCustomerWithSupabase({
          name: String(name).trim(),
          email: cleanEmail,
          phone: phone ? String(phone) : undefined,
          password: String(password),
        });
        if (sbRes.error || !sbRes.session) {
          return NextResponse.json(
            { error: sbRes.error || 'Registration failed.' },
            { status: sbRes.status || 400 }
          );
        }

        const signed = signUnifiedSession(sbRes.session);
        setUnifiedCookieOnStore(signed);
        return NextResponse.json(
          {
            authenticated: true,
            session: sbRes.session,
            approvedRoles: getApprovedSwitchableRoles(sbRes.session),
            redirectTo: '/customer',
          },
          { status: 201 }
        );
      }

      const existing = await prisma.user.findFirst({
        where: {
          OR: [{ email: cleanEmail }, ...(phone ? [{ phone: String(phone).trim() }] : [])],
        },
      });
      if (existing) {
        return NextResponse.json(
          { error: 'An account with this email or mobile number already exists. Please log in.' },
          { status: 409 }
        );
      }

      const passwordHash = await bcrypt.hash(String(password), 10);
      const username =
        cleanEmail.split('@')[0].replace(/[^a-z0-9_]/g, '') + '_' + Math.floor(100 + Math.random() * 900);

      const user = await prisma.$transaction(async (tx) => {
        let roleRecord = await tx.role.findUnique({ where: { name: 'customer' } });
        if (!roleRecord) {
          roleRecord = await tx.role.create({
            data: { name: 'customer', description: 'Verified Needora customer account' },
          });
        }
        return tx.user.create({
          data: {
            name: String(name).trim(),
            email: cleanEmail,
            phone: phone ? String(phone).trim() : null,
            passwordHash,
            authProvider: 'credentials',
            status: 'active',
            profile: { create: { username, preferredLanguage: 'English' } },
            roles: { create: { roleId: roleRecord.id } },
          },
        });
      });

      const sessionPayload = {
        userId: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone || '',
        roles: ['customer' as PlatformRole],
        activeRole: 'customer' as PlatformRole,
        accountStatus: 'active' as const,
        mobileVerified: false,
        authMethod: 'email_password' as const,
        retailerStatus: 'none' as const,
        serviceStatus: 'none' as const,
        exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
      };

      setUnifiedCookieOnStore(signUnifiedSession(sessionPayload));
      return NextResponse.json(
        {
          authenticated: true,
          session: sessionPayload,
          approvedRoles: ['customer'],
          redirectTo: '/customer',
        },
        { status: 201 }
      );
    }

    // Standard Login
    if (supabaseAuthReady && !dbHealth.connected) {
      const sbLogin = await loginWithSupabase({ email: cleanEmail, password: String(password) });
      if (sbLogin.error || !sbLogin.session) {
        return NextResponse.json(
          { error: sbLogin.error || 'Invalid credentials.' },
          { status: sbLogin.status || 401 }
        );
      }
      setUnifiedCookieOnStore(signUnifiedSession(sbLogin.session));
      return NextResponse.json({
        authenticated: true,
        session: sbLogin.session,
        approvedRoles: getApprovedSwitchableRoles(sbLogin.session),
        redirectTo: getDefaultDashboardForRole(sbLogin.session.activeRole),
      });
    }

    const cleanDigits = cleanEmail.replace(/\D/g, '');
    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: cleanEmail }, ...(cleanDigits.length >= 10 ? [{ phone: cleanDigits }] : [])],
      },
      include: {
        roles: { include: { role: true } },
        businesses: { where: { deletedAt: null }, select: { businessType: true, verified: true, status: true } },
      },
    });

    if (!user || !user.passwordHash) {
      if (supabaseAuthReady) {
        const sbLogin = await loginWithSupabase({ email: cleanEmail, password: String(password) });
        if (sbLogin.session) {
          setUnifiedCookieOnStore(signUnifiedSession(sbLogin.session));
          return NextResponse.json({
            authenticated: true,
            session: sbLogin.session,
            approvedRoles: getApprovedSwitchableRoles(sbLogin.session),
            redirectTo: getDefaultDashboardForRole(sbLogin.session.activeRole),
          });
        }
      }
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    if (user.status !== 'active') {
      return NextResponse.json({ error: 'Your account is suspended or inactive.' }, { status: 403 });
    }

    const ok = await bcrypt.compare(String(password), user.passwordHash);
    if (!ok) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const sbSession = supabaseAuthReady
      ? await resolveSupabaseUnifiedSession(user.id, user.email, user.name, user.phone || '')
      : null;

    const roles: PlatformRole[] = sbSession
      ? sbSession.roles
      : Array.from(new Set(['customer' as PlatformRole, ...user.roles.map((r) => normalizePlatformRole(r.role.name))]));

    const retailerBiz = user.businesses.find((b) => b.businessType === 'retailer' || b.businessType === 'both');
    const serviceBiz = user.businesses.find((b) => b.businessType === 'service' || b.businessType === 'both');

    const retailerStatus = sbSession
      ? sbSession.retailerStatus
      : !retailerBiz
        ? 'none'
        : retailerBiz.status === 'suspended'
          ? 'suspended'
          : retailerBiz.verified
            ? 'approved'
            : 'pending';

    const serviceStatus = sbSession
      ? sbSession.serviceStatus
      : !serviceBiz
        ? 'none'
        : serviceBiz.status === 'suspended'
          ? 'suspended'
          : serviceBiz.verified
            ? 'approved'
            : 'pending';

    const defaultActive: PlatformRole = isAdminRole(roles)
      ? 'customer'
      : retailerStatus === 'approved'
        ? 'retailer_partner'
        : serviceStatus === 'approved'
          ? 'service_provider'
          : 'customer';

    const sessionPayload = {
      userId: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      roles,
      activeRole: defaultActive,
      accountStatus: 'active' as const,
      mobileVerified: Boolean(sbSession?.mobileVerified || user.phone),
      mfaEnabled: Boolean(sbSession?.mfaEnabled),
      mfaVerified: false,
      authMethod: 'email_password' as const,
      retailerStatus,
      serviceStatus,
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    };

    setUnifiedCookieOnStore(signUnifiedSession(sessionPayload));
    return NextResponse.json({
      authenticated: true,
      session: sessionPayload,
      approvedRoles: getApprovedSwitchableRoles(sessionPayload),
      redirectTo: getDefaultDashboardForRole(sessionPayload.activeRole),
    });
  } catch (err: any) {
    console.error('Unified session error:', err);
    return NextResponse.json({ error: 'Authentication service error.' }, { status: 500 });
  }
}

export async function DELETE() {
  clearAllAuthCookies();
  return NextResponse.json({ authenticated: false, loggedOut: true });
}
