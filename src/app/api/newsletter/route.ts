import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServiceClient } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  let body: { email?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const email = (body.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }

  const supabase = getSupabaseServiceClient();
  if (!supabase) return NextResponse.json({ error: 'Subscriptions are temporarily unavailable.' }, { status: 503 });
  const result = await supabase.from('cms_content_blocks').upsert({
    block_name: 'newsletter_' + email, title: 'Newsletter Subscriber',
    content_data: { email, subscribedAt: new Date().toISOString() }, is_live: false,
  }, { onConflict: 'block_name' });
  if (result.error) return NextResponse.json({ error: 'Unable to save your subscription.' }, { status: 503 });
  return NextResponse.json({ success: true, email });
}
