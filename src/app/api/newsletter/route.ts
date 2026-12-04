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
  if (supabase) {
    try {
      await supabase.from('cms_content_blocks').upsert(
        {
          block_name: `newsletter_${email}`,
          title: 'Newsletter Subscriber',
          content_data: { email, subscribedAt: new Date().toISOString() },
          is_live: false,
        },
        { onConflict: 'block_name' }
      );
    } catch {
      // Non-fatal fallback
    }
  }

  return NextResponse.json({ success: true, email });
}
