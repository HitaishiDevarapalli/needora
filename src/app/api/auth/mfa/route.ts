import crypto from 'crypto';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { buildOtpAuthUri, generateBase32Secret, verifyTotpCode } from '@/lib/totp';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import {
  ADMIN_COOKIE_NAME,
  MFA_COOKIE_NAME,
  USER_SESSION_COOKIE,
  getServerUnifiedSession,
  revalidateServerUnifiedSession,
  signMfaAal2Cookie,
  signUnifiedSession,
} from '@/lib/auth/unifiedSession';
import { getDefaultDashboardForRole, isAdminRole } from '@/lib/rbac';
import { signAdminToken } from '@/lib/admin/session';
import type { AdminRoleKey } from '@/lib/admin/rbac';

export const dynamic = 'force-dynamic';

/**
 * POST /api/auth/mfa
 * Hardened RFC 6238 Google Authenticator AAL2 Setup & Verification.
 * - Requires authenticated session (never trusts arbitrary client userId or raw secret spoofing).
 * - Persists TOTP secrets strictly server-side in public.user_mfa_credentials.
 * - Issues HMAC-signed AAL2 cookie + refreshes unified/admin session upon verification.
 */
export async function POST(req: NextRequest) {
  const session = await revalidateServerUnifiedSession();
  if (!session) {
    return NextResponse.json(
      { error: 'Please sign in first before enrolling or verifying Google Authenticator.' },
      { status: 401 }
    );
  }

  let body: { action?: 'status' | 'setup' | 'verify'; code?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request.' }, { status: 400 });
  }

  const supabase = getSupabaseServiceClient();

  if (body.action === 'status') {
    let mfaEnabled = Boolean(session.mfaEnabled);
    if (supabase) {
      const { data } = await supabase
        .from('user_mfa_credentials')
        .select('is_mfa_enabled, last_verified_at')
        .eq('user_id', session.userId)
        .maybeSingle();
      if (data) {
        mfaEnabled = Boolean(data.is_mfa_enabled);
      }
    }
    return NextResponse.json({
      userId: session.userId,
      email: session.email,
      mfaEnabled,
      mfaVerified: Boolean(session.mfaVerified),
      isAdmin: isAdminRole(session.roles),
    });
  }

  if (body.action === 'setup') {
    if (!supabase) {
      return NextResponse.json(
        { error: 'Database connection required to store MFA enrollment secrets securely.' },
        { status: 503 }
      );
    }

    const secret = generateBase32Secret(20);
    const label = (session.email || session.phone || 'partner@needora.in').trim();
    const otpauthUri = buildOtpAuthUri(label, secret, 'Needora');
    const backupCodes = Array.from({ length: 6 }, () =>
      crypto.randomBytes(4).toString('hex').toUpperCase()
    );

    const { error } = await supabase.from('user_mfa_credentials').upsert(
      {
        user_id: session.userId,
        totp_secret_encrypted: secret,
        is_mfa_enabled: false,
        backup_codes_hash: backupCodes.map((c) => crypto.createHash('sha256').update(c).digest('hex')),
      },
      { onConflict: 'user_id' }
    );

    if (error) {
      return NextResponse.json({ error: `Unable to initialize MFA setup: ${error.message}` }, { status: 400 });
    }

    return NextResponse.json({
      secret,
      otpauthUri,
      backupCodes,
    });
  }

  if (body.action === 'verify') {
    const cleanCode = (body.code || '').trim();
    if (!/^\d{6}$/.test(cleanCode)) {
      return NextResponse.json(
        { verified: false, error: 'Verification code must be exactly 6 digits.' },
        { status: 400 }
      );
    }

    if (!supabase) {
      return NextResponse.json(
        { verified: false, error: 'Database connection required to verify stored MFA secret.' },
        { status: 503 }
      );
    }

    // Fetch secret strictly from server-side DB for session.userId (never accept raw secret from client)
    const { data: cred } = await supabase
      .from('user_mfa_credentials')
      .select('totp_secret_encrypted, backup_codes_hash')
      .eq('user_id', session.userId)
      .maybeSingle();

    const secret = cred?.totp_secret_encrypted || '';
    if (!secret) {
      return NextResponse.json(
        {
          verified: false,
          needsEnrollment: true,
          error: 'Google Authenticator is not enrolled yet. Complete MFA setup first.',
        },
        { status: 400 }
      );
    }

    const ok = verifyTotpCode(secret, cleanCode, 1);
    if (!ok) {
      return NextResponse.json(
        { verified: false, error: 'Invalid authenticator code. Please check your Google Authenticator app.' },
        { status: 401 }
      );
    }

    await supabase
      .from('user_mfa_credentials')
      .update({ is_mfa_enabled: true, last_verified_at: new Date().toISOString() })
      .eq('user_id', session.userId);

    const store = cookies();
    const mfaCookieVal = signMfaAal2Cookie(session.userId, 60 * 60 * 8);
    store.set(MFA_COOKIE_NAME, mfaCookieVal, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 8,
    });

    const refreshedSession = {
      ...session,
      mfaEnabled: true,
      mfaVerified: true,
      activeRole: isAdminRole(session.roles)
        ? (session.roles.find((r) => isAdminRole([r])) || session.activeRole || 'admin')
        : session.activeRole,
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    };

    store.set(USER_SESSION_COOKIE, signUnifiedSession(refreshedSession), {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    if (isAdminRole(refreshedSession.roles)) {
      const adminRole = (refreshedSession.roles.find((r) =>
        ['super_admin', 'admin', 'moderator', 'content_manager', 'verification_manager'].includes(r)
      ) || 'admin') as AdminRoleKey;

      const adminToken = signAdminToken({
        userId: refreshedSession.userId,
        name: refreshedSession.name,
        email: refreshedSession.email,
        role: adminRole,
        mfaVerified: true,
        exp: Date.now() + 1000 * 60 * 60 * 8,
      });

      store.set(ADMIN_COOKIE_NAME, adminToken, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: 60 * 60 * 8,
      });
    }

    return NextResponse.json({
      verified: true,
      aal: 'aal2',
      redirectTo: getDefaultDashboardForRole(refreshedSession.activeRole),
    });
  }

  return NextResponse.json({ error: 'Unsupported MFA action.' }, { status: 400 });
}

export async function GET() {
  const session = getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ authenticated: false, mfaVerified: false }, { status: 401 });
  }
  return NextResponse.json({
    authenticated: true,
    mfaEnabled: Boolean(session.mfaEnabled),
    mfaVerified: Boolean(session.mfaVerified),
  });
}
