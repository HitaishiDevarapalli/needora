import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { isPushService, pushKeys } from '@/lib/push';

export const dynamic = 'force-dynamic';

const subscriptionSchema = z.object({
  endpoint: z.string().trim().regex(/^https:\/\/[^\s/$.?#].[^\s]*$/i, 'Provide a valid HTTPS push endpoint.').max(2000).refine(isPushService, 'This browser is not supported.'),
  keys: z.object({
    p256dh: z.string().min(20).max(500),
    auth: z.string().min(10).max(500),
  }),
});

/** The public half of the website's keys, which a browser needs to subscribe. */
export async function GET() {
  try {
    return NextResponse.json({ publicKey: (await pushKeys()).publicKey });
  } catch {
    return NextResponse.json({ error: 'Notifications are not ready yet. Please try again later.' }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const parsed = subscriptionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid push subscription.' }, { status: 400 });
  const database = getSupabaseServiceClient();
  if (!database) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  const result = await database.from('push_subscriptions').upsert({
    user_id: session.userId,
    endpoint: parsed.data.endpoint,
    p256dh: parsed.data.keys.p256dh,
    auth: parsed.data.keys.auth,
    user_agent: request.headers.get('user-agent')?.slice(0, 500) || null,
    is_active: true,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'endpoint' });
  if (result.error) return NextResponse.json({ error: 'Unable to save push subscription.' }, { status: 503 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: NextRequest) {
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const endpoint = new URL(request.url).searchParams.get('endpoint');
  if (!endpoint) return NextResponse.json({ error: 'Subscription endpoint is required.' }, { status: 400 });
  const database = getSupabaseServiceClient();
  if (!database) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  const result = await database.from('push_subscriptions').update({ is_active: false }).eq('user_id', session.userId).eq('endpoint', endpoint);
  if (result.error) return NextResponse.json({ error: 'Unable to remove push subscription.' }, { status: 503 });
  return NextResponse.json({ ok: true });
}
