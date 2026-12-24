import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import type { PublishedAiStorefront } from '@/lib/storefrontTemplates';

export const dynamic = 'force-dynamic';

const CONFIG_KEY = 'published_ai_storefronts_v1';

const productSchema = z.object({
  name: z.string().trim().min(1).max(120),
  price: z.string().trim().max(40).default(''),
  image: z.string().max(400000).optional(),
});

const publishSchema = z.object({
  id: z.string().trim().max(120).optional(),
  shopName: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).default(''),
  websiteUrl: z
    .string()
    .trim()
    .max(300)
    .optional()
    .default('')
    .refine(
      (val) => !val || /^https:\/\/[^\s/$.?#].[^\s]*$/i.test(val),
      'Provide a valid http:// or https:// website URL.'
    ),
  logoUrl: z.string().max(400000).nullable().optional(),
  templateId: z.string().trim().min(1).max(60),
  city: z.string().trim().max(80).optional(),
  category: z.string().trim().max(80).optional(),
  products: z.array(productSchema).max(6).optional().default([]),
});

function readStorefrontsArray(value: unknown): PublishedAiStorefront[] {
  if (!value || typeof value !== 'object') return [];
  const raw = (value as { storefronts?: unknown }).storefronts;
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (item): item is PublishedAiStorefront =>
      Boolean(item && typeof item === 'object' && typeof (item as PublishedAiStorefront).shopName === 'string')
  );
}

export async function GET() {
  const database = getSupabaseServiceClient();
  if (!database) {
    return NextResponse.json({ storefronts: [], dbConnected: false }, { headers: { 'Cache-Control': 'no-store' } });
  }

  const { data, error } = await database
    .from('cms_settings')
    .select('published_value')
    .eq('config_key', CONFIG_KEY)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ storefronts: [], error: 'Unable to load published storefronts.' }, { status: 503 });
  }

  return NextResponse.json(
    { storefronts: readStorefrontsArray(data?.published_value), dbConnected: true },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(request: NextRequest) {
  const session = await getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ error: 'Sign in required to publish globally to the Needora landing page.' }, { status: 401 });
  }

  const rawBody = await request.json().catch(() => null);
  const parsed = publishSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Check storefront name, template, and website URL.' },
      { status: 400 }
    );
  }

  const database = getSupabaseServiceClient();
  if (!database) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  const [{ data: retailerProfile }, { data: existingRow }] = await Promise.all([
    database
      .from('retailer_profiles')
      .select('id, slug, business_name, city, primary_category, kyc_status, is_active')
      .eq('customer_id', session.userId)
      .maybeSingle(),
    database
      .from('cms_settings')
      .select('published_value')
      .eq('config_key', CONFIG_KEY)
      .maybeSingle(),
  ]);

  const isAdmin = session.roles.some((r) => ['admin', 'super_admin', 'content_manager'].includes(r));
  if (!retailerProfile && !isAdmin) {
    return NextResponse.json(
      { error: 'Retailer partner profile required to publish a live storefront.' },
      { status: 403 }
    );
  }

  if (retailerProfile && !isAdmin && (retailerProfile.kyc_status !== 'approved' || !retailerProfile.is_active)) {
    return NextResponse.json({ error: 'Your shop needs to be approved before its storefront goes live.' }, { status: 403 });
  }

  const input = parsed.data;
  const entryId = isAdmin && input.id ? input.id : retailerProfile?.id || `user-${session.userId}`;
  const newEntry: PublishedAiStorefront = {
    id: entryId,
    retailerId: retailerProfile?.id || undefined,
    slug: retailerProfile?.slug || retailerProfile?.id || undefined,
    shopName: input.shopName || retailerProfile?.business_name || 'Local Store',
    description: input.description,
    websiteUrl: input.websiteUrl || undefined,
    logoUrl: input.logoUrl || null,
    templateId: input.templateId,
    city: input.city || retailerProfile?.city || 'Nidamanuru',
    category: input.category || retailerProfile?.primary_category || 'Local Business',
    products: (input.products || []).slice(0, 6),
    publishedAt: new Date().toISOString(),
  };

  const currentList = readStorefrontsArray(existingRow?.published_value);
  const filtered = currentList.filter(
    (item) => item.id !== entryId && (retailerProfile?.id ? item.retailerId !== retailerProfile.id : true)
  );
  const nextList = [newEntry, ...filtered].slice(0, 24);

  const payloadValue = { storefronts: nextList };
  const upsertRes = await database.from('cms_settings').upsert(
    {
      config_key: CONFIG_KEY,
      draft_value: payloadValue,
      published_value: payloadValue,
      status: 'published',
      published_at: new Date().toISOString(),
    },
    { onConflict: 'config_key' }
  );

  if (upsertRes.error) {
    return NextResponse.json({ error: 'Unable to publish storefront right now.' }, { status: 503 });
  }

  return NextResponse.json({ ok: true, storefront: newEntry, storefronts: nextList });
}
