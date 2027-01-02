import { after, NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { asAgreement } from '@/lib/agreements';
import { deliverPushes } from '@/lib/push';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { cleanSlug } from '@/lib/urls';

export const dynamic = 'force-dynamic';
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const reply = (body: unknown) => NextResponse.json(body, { headers: { 'Cache-Control': 'private, no-store' } });
type Row = Record<string, any>;

const code = z.string().uuid();
const PARTNER = '*, provider:service_provider_profiles(id,slug,provider_name,customer_id)';
const withPartner = (row: Row) => ({ ...asAgreement(row), partner: row.provider?.provider_name || 'Service partner', partnerHref: row.provider ? `/shops/${cleanSlug(row.provider.slug || row.provider.id)}` : undefined });

/** The customer's own agreements, or one opened from the link the partner sent. */
export async function GET(request: Request) {
  const database = getSupabaseServiceClient();
  if (!database) return reply({ agreements: [] });
  const wanted = new URL(request.url).searchParams.get('code');
  const session = await getServerUnifiedSession();
  if (wanted !== null) {
    if (!code.safeParse(wanted).success) return fail('This agreement wasn’t found.', 404);
    const { data, error } = await database.from('service_matching_agreements').select(PARTNER).eq('share_code', wanted).maybeSingle();
    if (error) return fail('We couldn’t open this agreement. Please try again.', 503);
    if (!data) return fail('This agreement wasn’t found.', 404);
    const row = data as Row;
    const mine = Boolean(session && row.customer_id === session.userId);
    const partner = Boolean(session && row.provider?.customer_id === session.userId);
    const shown = withPartner(row);
    // A link can be passed on, so only the customer sees their own number and address in full.
    if (!mine) { shown.customerPhone = shown.customerPhone.replace(/^\d{6}/, '••••••'); shown.customerAddress = ''; }
    return reply({ agreement: shown, signedIn: Boolean(session), mine, canAnswer: row.agreement_status === 'proposed' && !partner && (!row.customer_id || mine || !session), name: session?.name || '' });
  }
  if (!session) return fail('Sign in to see your agreements.', 401);
  const { data, error } = await database.from('service_matching_agreements').select(PARTNER).eq('customer_id', session.userId).order('created_at', { ascending: false }).limit(100);
  if (error) return fail('We couldn’t load your agreements. Please try again.', 503);
  return reply({ agreements: (data as Row[]).map(withPartner) });
}

const answerBody = z.object({ code, seen: z.string().max(60), answer: z.enum(['accepted', 'declined']), name: z.string().trim().max(100).default(''), note: z.string().trim().max(500).default('') });

/** The customer says yes or no. Nobody else can answer for them. */
export async function POST(request: Request) {
  after(deliverPushes);
  const database = getSupabaseServiceClient();
  if (!database) return fail('Agreements aren’t available right now.', 503);
  const session = await getServerUnifiedSession();
  if (!session) return fail('Sign in to answer.', 401);
  const parsed = answerBody.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail('Choose accept or not.', 400);
  const { code: wanted, seen, answer, name, note } = parsed.data;
  if (answer === 'accepted' && name.length < 2) return fail('Type your full name to accept.', 400);
  const found = await database.from('service_matching_agreements').select(PARTNER).eq('share_code', wanted).maybeSingle();
  const row = found.data as Row | null;
  if (!row) return fail('This agreement wasn’t found.', 404);
  if (row.provider?.customer_id === session.userId) return fail('The customer has to answer this, not you.', 403);
  if (row.customer_id && row.customer_id !== session.userId) return fail('This agreement is for another account.', 403);
  // The partner may have edited it while the page was open. Nobody accepts words they haven't read.
  if (seen !== row.updated_at) return fail('The service partner has just changed this. Refresh the page and read it again.', 409);
  const changed = await database.from('service_matching_agreements').update({
    agreement_status: answer, terms_accepted: answer === 'accepted', customer_id: session.userId, accepted_name: answer === 'accepted' ? name : null,
    answer_note: note || null, answered_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  }).eq('id', row.id).eq('agreement_status', 'proposed').eq('updated_at', row.updated_at).select('id');
  if (changed.error) return fail('Your answer wasn’t saved. Please try again.', 503);
  if (!changed.data?.length) return fail('This agreement has changed. Refresh the page and read it again.', 409);
  if (row.provider?.customer_id) {
    await database.from('notifications').insert({
      user_id: row.provider.customer_id, title: answer === 'accepted' ? 'Agreement accepted' : 'Agreement not accepted',
      message: `${row.customer_name || session.name || 'The customer'} ${answer === 'accepted' ? 'accepted' : 'didn’t accept'} “${row.title || 'your agreement'}”.`, action_url: '/business?tab=agreements',
    });
  }
  return reply({ ok: true });
}
