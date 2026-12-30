import { createHmac, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { POST as establishSession } from '../session/route';
import { createSupabaseAuthClient, getSupabaseServiceClient } from '@/lib/supabase/server';
import { readSessionTokens, saveSupabaseSession } from '@/lib/supabase/session';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { isMobile, mobileDigits } from '@/lib/phone';

export const dynamic = 'force-dynamic';

let known: { enabled: boolean; until: number } | null = null;

/**
 * Whether text messages really reach people. Supabase says "on" as soon as phone sign-in is ticked, even with
 * no working SMS company behind it, so SMS_READY=1 is set by hand once a real code has arrived.
 */
async function phoneEnabled(): Promise<boolean> {
  if (process.env.SMS_READY !== '1') return false;
  if (known && known.until > Date.now()) return known.enabled;
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
  const key = (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
  if (!url || !key) return false;
  try {
    const response = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key }, signal: AbortSignal.timeout(5000), cache: 'no-store' });
    if (!response.ok) return false;
    const enabled = Boolean((await response.json())?.external?.phone);
    known = { enabled, until: Date.now() + 300_000 };
    return enabled;
  } catch {
    return false;
  }
}

/**
 * Until texts work, registration shows its code on the screen. It proves nothing about the number, so it is
 * never accepted for signing in, and the number is not saved as verified.
 */
function screenCode(userId: string, phone: string, slot: number) {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw new Error('Not configured.');
  const digest = createHmac('sha256', secret).update(`screen-code|${userId}|${phone}|${slot}`).digest();
  return String(digest.readUInt32BE(0) % 1_000_000).padStart(6, '0');
}
const slotNow = () => Math.floor(Date.now() / 600_000);

export async function GET() {
  return NextResponse.json({ enabled: await phoneEnabled() });
}

const schema = z.object({
  action: z.enum(['send', 'verify']),
  // 'confirm' proves the number of someone already signed in; 'login' signs them in with it.
  purpose: z.enum(['login', 'confirm']).default('login'),
  phone: z.string().max(20).transform(mobileDigits).refine(isMobile, 'Enter a 10-digit mobile number starting with 6, 7, 8 or 9.'),
  code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code.').optional(),
  loginBoard: z.enum(['customer', 'retailer', 'service']).optional(),
});

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message || 'Check the mobile number.', 400);
  const { action, purpose, code, loginBoard } = parsed.data;
  const phone = `+91${parsed.data.phone}`;
  if (action === 'verify' && !code) return fail('Enter the 6-digit code.', 400);
  const auth = createSupabaseAuthClient();
  if (auth && purpose === 'confirm' && !(await phoneEnabled())) {
    const session = await getServerUnifiedSession();
    if (!session) return fail('Your session has ended. Sign in again.', 401);
    const slot = slotNow();
    if (action === 'send') return NextResponse.json({ sent: true, screenCode: screenCode(session.userId, phone, slot) });
    const right = [slot, slot - 1].some((time) => timingSafeEqual(Buffer.from(screenCode(session.userId, phone, time)), Buffer.from(code!)));
    return right ? NextResponse.json({ verified: false, accepted: true }) : fail('That code is wrong or has expired.', 400);
  }
  if (!auth || !(await phoneEnabled())) return fail('Mobile sign-in isn’t available right now. Use your email instead.', 503);

  try {
    if (purpose === 'confirm') {
      const tokens = await readSessionTokens();
      const current = tokens ? await auth.auth.setSession(tokens) : null;
      if (!current?.data.session) return fail('Your session has ended. Sign in again.', 401);
      if (action === 'send') {
        const { error } = await auth.auth.updateUser({ phone });
        if (!error) return NextResponse.json({ sent: true });
        if (/registered|exists/i.test(error.message)) return fail('This number belongs to another Needora account.', 409);
        return fail(error.status === 429 ? 'Wait a minute before asking for another code.' : 'We couldn’t send the code. Check the number and try again.', error.status === 429 ? 429 : 502);
      }
      const { data, error } = await auth.auth.verifyOtp({ phone, token: code!, type: 'phone_change' });
      if (error || !data.user) return fail('That code is wrong or has expired.', 400);
      if (data.session) await saveSupabaseSession(data.session);
      await getSupabaseServiceClient()?.from('customers').update({ mobile_number: phone, mobile_verified: true }).eq('id', data.user.id);
      return NextResponse.json({ verified: true });
    }

    if (action === 'send') {
      const { error } = await auth.auth.signInWithOtp({ phone });
      if (!error) return NextResponse.json({ sent: true });
      return fail(error.status === 429 ? 'Wait a minute before asking for another code.' : 'We couldn’t send the code. Check the number and try again.', error.status === 429 ? 429 : 502);
    }
    const { data, error } = await auth.auth.verifyOtp({ phone, token: code!, type: 'sms' });
    if (error || !data.session) return fail('That code is wrong or has expired.', 400);
    return establishSession(new Request(request.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accessToken: data.session.access_token, refreshToken: data.session.refresh_token, loginBoard, rememberMe: true }),
    }));
  } catch {
    return fail('Something went wrong. Please try again.', 503);
  }
}
