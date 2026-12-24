import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { getServerAdminSession } from '@/lib/admin/session';
import { DEFAULT_CMS_STATE } from '@/lib/cmsDefaults';
const safeHref = z.string().max(500).refine(value => (value.startsWith('/') && !value.startsWith('//')) || /^https:\/\//.test(value));
const color = z.string().regex(/^#[0-9a-fA-F]{3,8}$/);
const stateSchema = z.object({
  status: z.enum(['draft','published']), heroHeadline: z.string().max(500), heroDescription: z.string().max(3000), heroCtaLabel: z.string().max(100), promoBannerText: z.string().max(1000), promoBannerHref: safeHref,
  theme: z.object({ primaryNavy: color, secondaryNavy: color, brandOrange: color, orangeHover: color, headingFont: z.string().max(100), bodyFont: z.string().max(100), buttonRadius: z.string().regex(/^\d+(px|rem)$/) }),
  sections: z.array(z.object({ key: z.string().max(100), title: z.string().max(300), subtitle: z.string().max(1000), order: z.number().int().min(0).max(100), enabled: z.boolean(), bgColor: color })).max(50), footerTagline: z.string().max(1000), home: z.object({ headline: z.string().trim().max(90).optional(), description: z.string().trim().max(240).optional(), notice: z.string().trim().max(140).optional(), noticeHref: z.union([z.literal(''), safeHref]).optional() }).optional(), updatedAt: z.string(),
});
export async function GET(request: NextRequest) {
  const draft = request.nextUrl.searchParams.get('mode') === 'draft';
  if (draft && !(await getServerAdminSession())) return NextResponse.json({ error: 'Admin sign-in required.' }, { status: 401 });
  const database = getSupabaseServiceClient();
  if (!database) return NextResponse.json({ cms: DEFAULT_CMS_STATE, source: 'default' });
  const result = await database.from('cms_settings').select('draft_value,published_value').eq('config_key','platform_cms_v4').maybeSingle();
  if (result.error) return NextResponse.json({ error: 'Unable to load site content.' }, { status: 503 });
  return NextResponse.json({ cms: (draft ? result.data?.draft_value : result.data?.published_value) || DEFAULT_CMS_STATE, source: result.data ? 'supabase' : 'default' });
}
export async function POST(request: NextRequest) {
  const admin = await getServerAdminSession();
  if (!admin) return NextResponse.json({ error: 'Admin sign-in required.' }, { status: 401 });
  if (!['super_admin','admin','content_manager'].includes(admin.role)) return NextResponse.json({ error: 'Content management access required.' }, { status: 403 });
  const parsed = z.object({ action: z.enum(['save_draft','publish','reset']), state: stateSchema.optional() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Provide valid site content and action.' }, { status: 400 });
  const database = getSupabaseServiceClient();
  if (!database) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  const current = await database.from('cms_settings').select('draft_value,published_value').eq('config_key','platform_cms_v4').maybeSingle();
  if (current.error) return NextResponse.json({ error: 'Unable to load current site content.' }, { status: 503 });
  const body = parsed.data;
  const reset = body.action === 'reset';
  const draft = { ...(reset ? DEFAULT_CMS_STATE : body.state || current.data?.draft_value || DEFAULT_CMS_STATE), status: body.action === 'publish' || reset ? 'published' : 'draft', updatedAt: new Date().toISOString() };
  const published = body.action === 'publish' || reset ? { ...draft, status: 'published' } : current.data?.published_value || DEFAULT_CMS_STATE;
  const result = await database.from('cms_settings').upsert({ config_key: 'platform_cms_v4', draft_value: draft, published_value: published, status: published.status, published_at: body.action === 'publish' || reset ? new Date().toISOString() : undefined }, { onConflict: 'config_key' });
  if (result.error) return NextResponse.json({ error: 'Unable to save site content.' }, { status: 503 });
  return NextResponse.json({ ok: true, draft, published });
}
