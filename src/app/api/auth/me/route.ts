import { NextResponse } from 'next/server';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { createSupabaseAuthClient } from '@/lib/supabase/server';
import { isMfaComplete, resolveSupabaseUser } from '@/lib/supabase/session';

export async function GET(request: Request) {
  try {
    const token = request.headers.get('authorization')?.replace(/^Bearer /i, '');
    let session;
    if (token) {
      const identity = await createSupabaseAuthClient()?.auth.getUser(token);
      session = identity?.data.user && isMfaComplete(identity.data.user, token) ? await resolveSupabaseUser(identity.data.user) : null;
    } else {
      session = await getServerUnifiedSession();
    }
    if (!session) return NextResponse.json({ authenticated: false, user: null }, { status: 401 });
    return NextResponse.json({ authenticated: true, user: {
      id: session.userId, name: session.name, email: session.email, phone: session.phone, role: session.roles[0],
    } });
  } catch {
    return NextResponse.json({ error: 'Authentication is unavailable.' }, { status: 503 });
  }
}
