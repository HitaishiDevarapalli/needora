import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAuthClient } from '@/lib/supabase/server';
import { saveSupabaseSession } from '@/lib/supabase/session';
import { safeReturnPath } from '@/lib/auth/navigation';

export async function GET(request: NextRequest) {
  const next = safeReturnPath(request.nextUrl.searchParams.get('next'), '/profile');
  const store = await cookies();
  const token = store.get('needora_supabase_refresh')?.value;
  const client = createSupabaseAuthClient();
  if (token && client) {
    try {
      const result = await client.auth.refreshSession({ refresh_token: token });
      if (!result.error && result.data.session) {
        await saveSupabaseSession(result.data.session);
        return NextResponse.redirect(new URL(next, request.url));
      }
    } catch { /* An expired or revoked refresh token must return to sign-in. */ }
  }
  store.delete('needora_supabase_access');
  store.delete('needora_supabase_refresh');
  const login = new URL('/login', request.url);
  login.searchParams.set('next', next);
  return NextResponse.redirect(login);
}
