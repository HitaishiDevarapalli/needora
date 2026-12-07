import { NextResponse } from 'next/server';
import { POST as establishSession } from '@/app/api/auth/session/route';
import { clearSupabaseSession } from '@/lib/supabase/session';
import { getServerAdminSession } from '@/lib/admin/session';
import { ROLE_ALLOWED_MODULES } from '@/lib/admin/rbac';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await getServerAdminSession();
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
    body: JSON.stringify({ mode: 'login', email: body.email, password: body.password, rememberMe: body.rememberMe }),
  }));
  if (!response.ok) return response;
  const result = await response.json();
  if (result.confirmationRequired) return NextResponse.json(result, { status: response.status });
  if (result.mfaRequired) return NextResponse.json({ ...result, error: 'Complete authenticator verification to continue.' }, { status: 403 });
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
