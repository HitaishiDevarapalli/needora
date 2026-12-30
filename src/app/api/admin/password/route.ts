import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerAdminSession } from '@/lib/admin/session';
import { isStrongPassword } from '@/lib/auth/validation';
import { createSupabaseAuthClient } from '@/lib/supabase/server';
import { getSupabaseIdentity, getSupabaseUserClient, saveSupabaseSession } from '@/lib/supabase/session';

const schema = z.object({
  current: z.string().min(1, 'Enter your current password.').max(1024),
  password: z.string().max(128).refine(isStrongPassword, 'Use at least 8 characters with a capital letter, a small letter and a number.'),
});

/** An admin changes their own password without leaving the admin area. */
export async function POST(request: Request) {
  const [admin, user] = [await getServerAdminSession(), await getSupabaseIdentity()];
  if (!admin || !user?.email) return NextResponse.json({ error: 'Admin sign-in required.' }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  const { current, password } = parsed.data;
  if (current === password) return NextResponse.json({ error: 'Choose a password that is different from your current one.' }, { status: 400 });
  const checker = createSupabaseAuthClient();
  const client = await getSupabaseUserClient();
  if (!checker || !client) return NextResponse.json({ error: 'Your password could not be changed right now. Please try again.' }, { status: 503 });
  const check = await checker.auth.signInWithPassword({ email: user.email, password: current });
  if (check.error) {
    return check.error.code === 'invalid_credentials'
      ? NextResponse.json({ error: 'Your current password is not right.' }, { status: 400 })
      : NextResponse.json({ error: 'Your current password could not be checked. Please wait a minute and try again.' }, { status: 503 });
  }
  await checker.auth.signOut({ scope: 'local' });
  const result = await client.auth.updateUser({ password });
  if (result.error) return NextResponse.json({ error: 'That password was not accepted. Try a longer one.' }, { status: 400 });
  // Anyone signed in elsewhere with the old password is signed out.
  await client.auth.signOut({ scope: 'others' });
  const session = await client.auth.getSession();
  if (session.data.session) await saveSupabaseSession(session.data.session);
  return NextResponse.json({ updated: true });
}
