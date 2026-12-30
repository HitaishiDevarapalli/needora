import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAuthClient } from '@/lib/supabase/server';
import { saveSupabaseSession } from '@/lib/supabase/session';
import { portalCookie, portalOf } from '@/lib/auth/portal';
import { safeReturnPath } from '@/lib/auth/navigation';

export async function GET(request: NextRequest) {
  const next = safeReturnPath(request.nextUrl.searchParams.get('next'), '/profile');
  const portal = portalOf(next);
  const store = await cookies();
  const token = store.get(portalCookie('needora_supabase_refresh', portal))?.value;
  const client = createSupabaseAuthClient();
  if (token && client) {
    try {
      const result = await client.auth.refreshSession({ refresh_token: token });
      if (!result.error && result.data.session) {
        await saveSupabaseSession(result.data.session, undefined, portal);
        return NextResponse.redirect(new URL(next, request.url));
      }
    } catch { /* An expired or revoked refresh token must return to sign-in. */ }
  }
  store.delete(portalCookie('needora_supabase_access', portal));
  store.delete(portalCookie('needora_supabase_refresh', portal));
  const login = new URL('/login', request.url);
  login.searchParams.set('next', next);
  return NextResponse.redirect(login);
}
