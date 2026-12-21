import { createHash, randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSupabaseServiceClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const schema = z.object({
  pathname: z.string().trim().min(1).max(300),
  pageTitle: z.string().trim().max(200).optional(),
  sessionId: z.string().trim().regex(/^[a-zA-Z0-9_-]{16,128}$/).optional(),
  consent: z.literal(true),
});

export async function POST(request: NextRequest) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Analytics consent and a valid page path are required.' }, { status: 400 });

  const database = getSupabaseServiceClient();
  if (!database) return NextResponse.json({ ok: true, preview: true });

  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const rawVisitor = forwarded || request.headers.get('x-real-ip') || request.headers.get('user-agent') || randomUUID();
  const visitorHash = createHash('sha256').update(rawVisitor).digest('hex');
  const sessionHash = createHash('sha256').update(parsed.data.sessionId || randomUUID()).digest('hex');
  const referrer = request.headers.get('referer');
  let referrerHost: string | null = null;
  try {
    referrerHost = referrer ? new URL(referrer).host : null;
  } catch {
    referrerHost = null;
  }

  const recent = await database
    .from('website_visit_events')
    .select('id')
    .eq('session_hash', sessionHash)
    .eq('pathname', parsed.data.pathname)
    .gte('visited_at', new Date(Date.now() - 5 * 60 * 1000).toISOString())
    .limit(1);
  if (recent.error) return NextResponse.json({ error: 'Unable to record visit.' }, { status: 503 });
  if (recent.data?.length) return NextResponse.json({ ok: true, deduplicated: true }, { headers: { 'Cache-Control': 'no-store' } });

  const result = await database.from('website_visit_events').insert({
    visitor_hash: visitorHash,
    session_hash: sessionHash,
    pathname: parsed.data.pathname,
    page_title: parsed.data.pageTitle || null,
    referrer_host: referrerHost,
  });
  if (result.error) return NextResponse.json({ error: 'Unable to record visit.' }, { status: 503 });
  return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
}
