import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { paymentConfiguration } from '@/lib/payments';
import { registerForEvent, RegistrationError } from '@/lib/eventRegistration';
import { isMobile, mobileDigits } from '@/lib/phone';
import { isValidPersonName } from '@/lib/trValidation';

type Context = { params: Promise<{ id: string }> };
const uuid = z.string().uuid();
const formSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name.').max(100).refine(isValidPersonName, 'Use letters only in your name.'),
  phone: z.string().transform(mobileDigits).refine(isMobile, 'Enter a 10-digit mobile number.'),
  email: z.union([z.literal(''), z.string().trim().email('Check the email address.').max(200)]).default(''),
  people: z.number().int().min(1).max(10, 'You can register up to 10 people.'),
});

/** What the form starts with: the person's saved details, and their registration if they have one. */
export async function GET(_request: Request, { params }: Context) {
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in to register.' }, { status: 401 });
  const { id } = await params;
  const database = getSupabaseServiceClient();
  if (!database || !uuid.safeParse(id).success) return NextResponse.json({ error: 'Event unavailable.' }, { status: 404 });
  const [profile, registration] = await Promise.all([
    database.from('customers').select('*').eq('id', session.userId).maybeSingle(),
    database.from('event_registrations').select('id,full_name,phone,email,people,amount_inr,status').eq('event_id', id).eq('user_id', session.userId).maybeSingle(),
  ]);
  return NextResponse.json(
    {
      open: !registration.error,
      registration: registration.data || null,
      profile: { name: profile.data?.full_name || '', phone: mobileDigits(profile.data?.mobile_number || ''), email: profile.data?.email || '' },
    },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}

export async function POST(request: Request, { params }: Context) {
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in to register.' }, { status: 401 });
  const { id } = await params;
  if (!uuid.safeParse(id).success) return NextResponse.json({ error: 'Event unavailable.' }, { status: 404 });
  const parsed = formSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Check your details.' }, { status: 400 });
  const { name, phone, email, people } = parsed.data;
  const gateway = paymentConfiguration();
  try {
    const result = await registerForEvent(session.userId, id, { name, phone: '+91' + phone, email: email || null, people }, gateway.configured);
    return NextResponse.json(result.payment ? { ...result, payment: { ...result.payment, keyId: process.env.RAZORPAY_KEY_ID, mode: gateway.mode } } : result);
  } catch (error) {
    if (error instanceof RegistrationError) return NextResponse.json({ error: error.message }, { status: 409 });
    console.error('Event registration failed:', error instanceof Error ? error.message : error);
    return NextResponse.json({ error: 'We couldn’t save your registration. Please try again shortly.' }, { status: 503 });
  }
}
