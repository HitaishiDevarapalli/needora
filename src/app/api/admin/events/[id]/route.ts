import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerAdminSession } from '@/lib/admin/session';
import { canPerformAdminAction } from '@/lib/admin/rbac';
import { getSupabaseServiceClient } from '@/lib/supabase/server';

/** The people who registered for one event. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerAdminSession();
  if (!session) return NextResponse.json({ error: 'Admin sign-in required.' }, { status: 401 });
  if (!canPerformAdminAction(session.role, 'create_event')) return NextResponse.json({ error: 'Action access denied.' }, { status: 403 });
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
  const result = await getSupabaseServiceClient()?.from('event_registrations')
    .select('id,full_name,phone,email,people,amount_inr,status,extra_payment_id,created_at').eq('event_id', id).order('created_at', { ascending: false }).limit(1000);
  if (!result || result.error) return NextResponse.json({ error: 'Unable to load registrations.' }, { status: 503 });
  return NextResponse.json({ registrations: result.data }, { headers: { 'Cache-Control': 'private, no-store' } });
}
