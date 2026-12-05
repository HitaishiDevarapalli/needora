import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';
import { prisma, checkDatabaseConnection } from '@/lib/db';
import { AdminRoleKey } from '@/lib/admin/rbac';
import {
  ADMIN_COOKIE_NAME,
  revalidateServerAdminSession,
  signAdminToken,
} from '@/lib/admin/session';
import {
  MFA_COOKIE_NAME,
  USER_SESSION_COOKIE,
  signMfaAal2Cookie,
  signUnifiedSession,
} from '@/lib/auth/unifiedSession';
import { verifyTotpCode } from '@/lib/totp';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { PlatformRole, isAdminRole } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

function isEmailAuthorizedForAdmin(email: string): boolean {
  const clean = email.toLowerCase().trim();
  const allowed = (process.env.ADMIN_ALLOWED_EMAILS || process.env.ADMIN_CORPORATE_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (allowed.length > 0) {
    return allowed.includes(clean);
  }
  return clean.endsWith('@needora.in');
}

export async function GET() {
  const session = await revalidateServerAdminSession();
  if (!session) {
    return NextResponse.json({ authenticated: false, admin: null, mfaVerified: false }, { status: 401 });
  }
  return NextResponse.json({ authenticated: true, admin: session, mfaVerified: true });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password, totpCode, action } = body as {
      email?: string;
      password?: string;
      totpCode?: string;
      action?: 'login' | 'verify_totp';
    };

    const supabase = getSupabaseServiceClient();
    const dbHealth = await checkDatabaseConnection();

    if (!dbHealth.connected && !supabase) {
      return NextResponse.json(
        { error: 'Admin authentication service unavailable without database connectivity.' },
        { status: 503 }
      );
    }

    const cleanEmail = String(email || '').toLowerCase().trim();
    if (!cleanEmail) {
      return NextResponse.json({ error: 'Corporate admin email is required.' }, { status: 400 });
    }

    let resolvedUserId = '';
    let resolvedName = 'Needora Administrator';
    let resolvedRole: AdminRoleKey = 'admin';

    // Check unified PostgreSQL / Supabase admin authorization
    if (supabase) {
      const { data: adminRow } = await supabase
        .from('admin_users')
        .select('user_id, corporate_email, full_name, role_key, is_active')
        .eq('corporate_email', cleanEmail)
        .maybeSingle();

      if (adminRow) {
        if (!adminRow.is_active) {
          return NextResponse.json({ error: 'This administrator account has been suspended.' }, { status: 403 });
        }
        resolvedUserId = adminRow.user_id;
        resolvedName = adminRow.full_name || resolvedName;
        resolvedRole = adminRow.role_key === 'super_admin' ? 'super_admin' : 'admin';
      } else {
        // Also check user_roles linked by customers email
        const { data: cust } = await supabase
          .from('customers')
          .select('id, full_name, is_active')
          .eq('email', cleanEmail)
          .maybeSingle();
        if (cust && cust.is_active !== false) {
          const { data: adminRoleRow } = await supabase
            .from('user_roles')
            .select('role, status')
            .eq('user_id', cust.id)
            .in('role', ['admin', 'super_admin'])
            .eq('status', 'active')
            .maybeSingle();
          if (adminRoleRow) {
            resolvedUserId = cust.id;
            resolvedName = cust.full_name || resolvedName;
            resolvedRole = adminRoleRow.role === 'super_admin' ? 'super_admin' : 'admin';
          }
        }
      }
    }

    if (!resolvedUserId && dbHealth.connected) {
      const prismaUser = await prisma.user.findUnique({
        where: { email: cleanEmail },
        include: { roles: { include: { role: true } } },
      });

      if (prismaUser) {
        if (prismaUser.status !== 'active') {
          return NextResponse.json({ error: 'Administrator account is suspended.' }, { status: 403 });
        }
        const prismaRoles = prismaUser.roles.map((r) => r.role.name as PlatformRole);
        if (!isAdminRole(prismaRoles)) {
          return NextResponse.json(
            { error: 'Forbidden: This account does not have Administrator privileges.' },
            { status: 403 }
          );
        }
        if (password) {
          const match = prismaUser.passwordHash
            ? await bcrypt.compare(String(password), prismaUser.passwordHash)
            : false;
          if (!match) {
            return NextResponse.json({ error: 'Invalid administrator credentials.' }, { status: 401 });
          }
        }
        resolvedUserId = prismaUser.id;
        resolvedName = prismaUser.name;
        resolvedRole = (prismaRoles.find((r) => isAdminRole([r])) || 'admin') as AdminRoleKey;
      }
    }

    // Fallback check against active Supabase unified cookie session (after Google OAuth)
    if (!resolvedUserId && action === 'verify_totp') {
      return NextResponse.json(
        { error: 'Please sign in with your authorized Corporate Google Admin account first.' },
        { status: 403 }
      );
    }

    if (!resolvedUserId) {
      return NextResponse.json(
        {
          error: isEmailAuthorizedForAdmin(cleanEmail)
            ? 'No active administrator record found for this email in admin_users / user_roles.'
            : 'Unauthorized corporate email. Admin portal access is restricted to authorized administrators.',
        },
        { status: 403 }
      );
    }

    // Verify Google Authenticator TOTP MFA when verifying or when MFA secret exists
    let mfaVerified = false;
    if (supabase) {
      const { data: mfaCred } = await supabase
        .from('user_mfa_credentials')
        .select('totp_secret_encrypted, is_mfa_enabled')
        .eq('user_id', resolvedUserId)
        .maybeSingle();

      if (mfaCred?.totp_secret_encrypted) {
        const cleanCode = String(totpCode || '').trim();
        if (!cleanCode) {
          // Stage 1 passed — issue unverified unified cookie (mfaVerified: false) and challenge for TOTP!
          const partialSession = signUnifiedSession({
            userId: resolvedUserId,
            name: resolvedName,
            email: cleanEmail,
            phone: '',
            roles: ['customer', resolvedRole],
            activeRole: resolvedRole,
            accountStatus: 'active',
            mfaEnabled: true,
            mfaVerified: false,
            authMethod: 'admin_oauth_totp',
            retailerStatus: 'none',
            serviceStatus: 'none',
            exp: Date.now() + 1000 * 60 * 30,
          });
          cookies().set(USER_SESSION_COOKIE, partialSession, {
            httpOnly: true,
            sameSite: 'lax',
            secure: process.env.NODE_ENV === 'production',
            path: '/',
            maxAge: 60 * 30,
          });
          return NextResponse.json(
            {
              authenticated: false,
              requiresMfa: true,
              redirectTo: '/admin/mfa-challenge',
              error: 'Enter your 6-digit Google Authenticator code to complete Admin login.',
            },
            { status: 403 }
          );
        }

        if (!/^\d{6}$/.test(cleanCode) || !verifyTotpCode(mfaCred.totp_secret_encrypted, cleanCode, 1)) {
          return NextResponse.json(
            { error: 'Invalid 6-digit Google Authenticator code.' },
            { status: 401 }
          );
        }

        mfaVerified = true;
        await supabase
          .from('user_mfa_credentials')
          .update({ is_mfa_enabled: true, last_verified_at: new Date().toISOString() })
          .eq('user_id', resolvedUserId);
      } else {
        // Admin account has not yet enrolled Google Authenticator -> route to MFA setup after partial login
        const partialSession = signUnifiedSession({
          userId: resolvedUserId,
          name: resolvedName,
          email: cleanEmail,
          phone: '',
          roles: ['customer', resolvedRole],
          activeRole: resolvedRole,
          accountStatus: 'active',
          mfaEnabled: false,
          mfaVerified: false,
          authMethod: 'admin_oauth_totp',
          retailerStatus: 'none',
          serviceStatus: 'none',
          exp: Date.now() + 1000 * 60 * 30,
        });
        cookies().set(USER_SESSION_COOKIE, partialSession, {
          httpOnly: true,
          sameSite: 'lax',
          secure: process.env.NODE_ENV === 'production',
          path: '/',
          maxAge: 60 * 30,
        });
        return NextResponse.json(
          {
            authenticated: false,
            requiresMfaSetup: true,
            redirectTo: '/auth/mfa-setup',
            error: 'Google Authenticator TOTP enrollment is mandatory for Needora Administrators.',
          },
          { status: 403 }
        );
      }
    } else if (process.env.ADMIN_TOTP_SECRET) {
      const cleanCode = String(totpCode || '').trim();
      if (!/^\d{6}$/.test(cleanCode) || !verifyTotpCode(process.env.ADMIN_TOTP_SECRET, cleanCode, 1)) {
        return NextResponse.json({ error: 'Invalid 6-digit Google Authenticator code.' }, { status: 401 });
      }
      mfaVerified = true;
    }

    if (!mfaVerified) {
      return NextResponse.json(
        {
          authenticated: false,
          requiresMfa: true,
          redirectTo: '/admin/mfa-challenge',
          error: 'MFA AAL2 verification required.',
        },
        { status: 403 }
      );
    }

    const exp = Date.now() + 1000 * 60 * 60 * 8;
    const adminPayload = {
      userId: resolvedUserId,
      name: resolvedName,
      email: cleanEmail,
      role: resolvedRole,
      mfaVerified: true,
      exp,
    };

    const store = cookies();
    store.set(ADMIN_COOKIE_NAME, signAdminToken(adminPayload), {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 8,
    });
    store.set(MFA_COOKIE_NAME, signMfaAal2Cookie(resolvedUserId, 60 * 60 * 8), {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 8,
    });
    store.set(
      USER_SESSION_COOKIE,
      signUnifiedSession({
        userId: resolvedUserId,
        name: resolvedName,
        email: cleanEmail,
        phone: '',
        roles: ['customer', resolvedRole],
        activeRole: resolvedRole,
        accountStatus: 'active',
        mfaEnabled: true,
        mfaVerified: true,
        authMethod: 'admin_oauth_totp',
        retailerStatus: 'none',
        serviceStatus: 'none',
        exp,
      }),
      {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: 60 * 60 * 8,
      }
    );

    if (supabase) {
      void supabase.from('admin_audit_logs').insert({
        admin_id: resolvedUserId,
        action_done: 'admin_mfa_login',
        item_type: 'admin_session',
        item_name: cleanEmail,
        change_details: { role: resolvedRole, mfa: 'totp_verified', nonce: crypto.randomUUID() },
      });
    }

    return NextResponse.json({
      authenticated: true,
      admin: adminPayload,
      redirectTo: '/admin/dashboard',
    });
  } catch (err) {
    console.error('Admin Auth POST error:', err);
    return NextResponse.json({ error: 'Admin authentication error.' }, { status: 500 });
  }
}

export async function DELETE() {
  const store = cookies();
  for (const name of [ADMIN_COOKIE_NAME, USER_SESSION_COOKIE, MFA_COOKIE_NAME]) {
    store.set(name, '', {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 0,
    });
  }
  return NextResponse.json({ authenticated: false, loggedOut: true });
}
