import { NextResponse } from 'next/server';
import { CHECK_COOKIE, CHECK_SECONDS, checkEnabled, issuePass, verifyToken } from '@/lib/security/turnstile';

export async function POST(request: Request) {
  if (!checkEnabled()) return NextResponse.json({ success: true });
  const body = await request.json().catch(() => null);
  const token = typeof body?.token === 'string' ? body.token.slice(0, 2048) : '';
  if (!token) return NextResponse.json({ error: 'Complete the check first.' }, { status: 400 });
  try {
    if (!(await verifyToken(token))) return NextResponse.json({ error: 'The check didn’t pass. Please try again.' }, { status: 403 });
  } catch {
    return NextResponse.json({ error: 'The check couldn’t be reached. Please try again.' }, { status: 503 });
  }
  const response = NextResponse.json({ success: true });
  response.cookies.set(CHECK_COOKIE, issuePass(), {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: CHECK_SECONDS,
  });
  return response;
}
