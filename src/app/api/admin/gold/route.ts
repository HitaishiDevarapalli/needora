import { NextResponse } from 'next/server';
import { z } from 'zod';
import { canAccessModule } from '@/lib/admin/rbac';
import { getServerAdminSession } from '@/lib/admin/session';
import { goldOffer, setGoldOffer } from '@/lib/gold';
import { getSupabaseServiceClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

async function allowed() {
  const session = await getServerAdminSession();
  if (!session) return { failed: NextResponse.json({ error: 'Admin sign-in required.' }, { status: 401 }) };
  if (!canAccessModule(session.role, 'subscriptions')) return { failed: NextResponse.json({ error: 'Your admin role doesn’t include subscriptions.' }, { status: 403 }) };
  const database = getSupabaseServiceClient();
  return database ? { session, database } : { failed: NextResponse.json({ error: 'Database unavailable.' }, { status: 503 }) };
}

export async function GET() {
  const access = await allowed();
  if (access.failed) return access.failed;
  try {
    const { price, onSale, configured, test } = await goldOffer(access.database);
    return NextResponse.json({ price, onSale, configured, test });
  } catch {
    return NextResponse.json({ error: 'We couldn’t load the gold badge price.' }, { status: 503 });
  }
}

const schema = z.object({ price: z.number().finite().min(1, 'The price must be at least ₹1.').max(100000, 'The price must be ₹1,00,000 or less.'), onSale: z.boolean() });

export async function POST(request: Request) {
  const access = await allowed();
  if (access.failed) return access.failed;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Check the price.' }, { status: 400 });
  try {
    const id = await setGoldOffer(access.database, parsed.data.price, parsed.data.onSale);
    const admin = await access.database.from('admin_users').select('id').eq('user_id', access.session.userId).maybeSingle();
    if (admin.data) await access.database.from('admin_audit_logs').insert({ admin_id: admin.data.id, action_done: 'update_gold_price', item_type: 'setting', item_id: id, change_details: parsed.data });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'We couldn’t save that. Try again.' }, { status: 503 });
  }
}
