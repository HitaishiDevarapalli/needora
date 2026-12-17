import { NextResponse } from 'next/server';
import { POST as establishSession } from '@/app/api/auth/session/route';
import { clearSupabaseSession, getSupabaseIdentity, resolveSupabaseUser } from '@/lib/supabase/session';
import { getServerAdminSession } from '@/lib/admin/session';
import { ROLE_ALLOWED_MODULES } from '@/lib/admin/rbac';
import { getSupabaseServiceClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!getSupabaseServiceClient()) {
    const previewSession = {
      userId: '00000000-0000-4000-8000-000000000001',
      name: 'Needora Admin',
      email: 'admin@needora.in',
      role: 'super_admin' as const,
    };
    return NextResponse.json({
      authenticated: true,
      previewMode: true,
      session: previewSession,
      allowedModules: ROLE_ALLOWED_MODULES.super_admin,
    });
  }
  const session = await getServerAdminSession();
  if (!session) {
    const identity = await getSupabaseIdentity();
    if (identity) {
      const resolved = await resolveSupabaseUser(identity).catch(() => null);
      const adminRoles = ['super_admin', 'admin', 'moderator', 'content_manager', 'verification_manager'];
      const isAdminUser = Boolean(resolved?.roles.some((r) => adminRoles.includes(r)));
      if (isAdminUser) {
        const hasVerifiedTotp = Boolean(
          identity.factors?.some((f) => f.factor_type === 'totp' && f.status === 'verified')
        );
        return NextResponse.json({
          authenticated: false,
          mfaRequired: true,
          mfaEnrollRequired: !hasVerifiedTotp,
          redirectTo: hasVerifiedTotp ? '/admin/mfa/verify' : '/admin/mfa/enroll',
          allowedModules: [],
        });
      }
    }
  }
  return NextResponse.json({
    authenticated: Boolean(session), session,
    allowedModules: session ? ROLE_ALLOWED_MODULES[session.role] : [],
  });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  const response = await establishSession(new Request(request.url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode: 'login', loginBoard: 'admin', email: body.email, password: body.password, rememberMe: body.rememberMe }),
  }));
  if (!response.ok) return response;
  const result = await response.json();
  if (result.confirmationRequired) return NextResponse.json(result, { status: response.status });
  if (result.mfaRequired) return NextResponse.json({ ...result, error: 'Complete Google Authenticator verification to continue.' }, { status: 403 });
  const session = await getServerAdminSession();
  if (!session) {
    await clearSupabaseSession();
    return NextResponse.json({ error: 'Your account does not have an active admin role.' }, { status: 403 });
  }
  return NextResponse.json({ authenticated: true, session, allowedModules: ROLE_ALLOWED_MODULES[session.role] });
}

export async function DELETE() {
  await clearSupabaseSession();
  return NextResponse.json({ authenticated: false });
}
