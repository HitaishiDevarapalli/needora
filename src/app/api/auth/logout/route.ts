import { NextResponse } from 'next/server';
import { clearSupabaseSession } from '@/lib/supabase/session';

export async function POST() {
  await clearSupabaseSession();
  return NextResponse.json({ success: true, authenticated: false });
}
