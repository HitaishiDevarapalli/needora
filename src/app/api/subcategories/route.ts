import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerAdminSession } from '@/lib/admin/session';
import { canAccessModule } from '@/lib/admin/rbac';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { categoryKey, subcategorySlug, type SavedSubcategories } from '@/lib/catalog/subcategories';

export const dynamic = 'force-dynamic';
const PREFIX = 'subcategories:';

/** The admin's lists, one for each category that has been changed. */
export async function GET() {
  const database = getSupabaseServiceClient();
  if (!database) return NextResponse.json({ saved: {} });
  const { data, error } = await database.from('platform_settings').select('setting_name,setting_value').like('setting_name', `${PREFIX}%`).limit(300);
  if (error) return NextResponse.json({ error: 'Unable to load subcategories.' }, { status: 503 });
  const saved: SavedSubcategories = {};
  for (const row of data) if (Array.isArray(row.setting_value?.items)) saved[row.setting_name.slice(PREFIX.length)] = row.setting_value.items;
  return NextResponse.json({ saved });
}

const schema = z.object({
  category: z.string().trim().min(2).max(80),
  items: z.array(z.object({
    slug: z.string().max(60).optional(),
    name: z.string().trim().min(2, 'Give the subcategory a name.').max(40, 'Keep the name under 40 letters.'),
    icon: z.string().regex(/^[A-Za-z0-9]{0,40}$/),
    words: z.string().trim().max(300),
    active: z.boolean(),
  })).max(40, 'A category can have 40 subcategories at most.'),
});

export async function POST(request: Request) {
  const session = await getServerAdminSession();
  if (!session) return NextResponse.json({ error: 'Admin sign-in required.' }, { status: 401 });
  if (!canAccessModule(session.role, 'product-categories')) return NextResponse.json({ error: 'Your admin role doesn’t include categories.' }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Check the subcategory.' }, { status: 400 });
  const key = categoryKey(parsed.data.category);
  const items = parsed.data.items.map((item) => ({ ...item, slug: item.slug || subcategorySlug(item.name) }));
  if (!key || items.some((item) => !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.slug))) return NextResponse.json({ error: 'Use English letters or numbers in the name.' }, { status: 400 });
  if (new Set(items.map((item) => item.slug)).size < items.length || new Set(items.map((item) => item.name.toLowerCase())).size < items.length) {
    return NextResponse.json({ error: 'This category already has a subcategory with that name.' }, { status: 409 });
  }
  const database = getSupabaseServiceClient();
  if (!database) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  const { data, error } = await database.from('platform_settings')
    .upsert({ setting_name: PREFIX + key, setting_value: { items }, change_reason: 'Subcategories changed in the admin console' }, { onConflict: 'setting_name' })
    .select('id').single();
  if (error) return NextResponse.json({ error: 'We couldn’t save that. Try again.' }, { status: 400 });
  const admin = await database.from('admin_users').select('id').eq('user_id', session.userId).maybeSingle();
  if (admin.data) await database.from('admin_audit_logs').insert({ admin_id: admin.data.id, action_done: 'update_subcategories', item_type: 'setting', item_id: data.id, change_details: { category: parsed.data.category, items } });
  return NextResponse.json({ ok: true });
}
