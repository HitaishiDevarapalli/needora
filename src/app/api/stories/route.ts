import { after, NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { currentBusiness } from '@/lib/supabase/ownBusiness';
import { getSupabaseServiceClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
type Row = Record<string, any>;
const MOST = 10;
const notMade = (error: { code?: string } | null) => Boolean(error && ['42P01', 'PGRST205'].includes(error.code || ''));
const asStory = (row: Row) => ({ id: row.id as string, kind: row.kind as 'photo' | 'video', url: row.media_url as string, seconds: Number(row.seconds) || 6, createdAt: row.created_at as string, expiresAt: row.expires_at as string });

/** The open business of this account, when it is approved and showing. */
async function ownShop(database: SupabaseClient) {
  const session = await getServerUnifiedSession();
  if (!session) return { problem: fail('Sign in to use stories.', 401) };
  const { current, error } = await currentBusiness(database, session.userId);
  if (error) return { problem: fail('We couldn’t open your business. Please try again.', 503) };
  const shop = current?.products, service = current?.services;
  const owner = shop?.is_active && shop.kyc_status === 'approved' ? { retailer_id: shop.id as string } : service?.is_active && service.approval_status === 'active' ? { provider_id: service.id as string } : null;
  if (!owner) return { problem: fail('Your business has to be approved before you can add a story.', 403) };
  // A business that sells and serves can have put up stories as either one.
  const mine = [shop && `retailer_id.eq.${shop.id}`, service && `provider_id.eq.${service.id}`].filter(Boolean).join(',');
  return { userId: session.userId, owner, mine };
}

/** Stories showing now: those of the businesses asked for, or the signed-in owner's own. */
export async function GET(request: Request) {
  const database = getSupabaseServiceClient();
  if (!database) return NextResponse.json({ stories: [] });
  const params = new URL(request.url).searchParams;
  let wanted = '';
  if (params.get('mine')) {
    const own = await ownShop(database);
    if (own.problem) return own.problem;
    wanted = own.mine;
  } else {
    const ids = z.array(z.string().uuid()).min(1).max(4).safeParse(params.getAll('of'));
    if (!ids.success) return NextResponse.json({ stories: [] });
    wanted = ids.data.flatMap((id) => [`retailer_id.eq.${id}`, `provider_id.eq.${id}`]).join(',');
  }
  const { data, error } = await database.from('business_stories').select('*, shop:retailer_profiles(is_active,kyc_status), service:service_provider_profiles(is_active,approval_status)')
    .or(wanted).gt('expires_at', new Date().toISOString()).order('created_at').limit(MOST * 2);
  if (notMade(error)) return NextResponse.json({ stories: [] });
  if (error) return fail('Stories couldn’t be loaded. Please try again.', 503);
  const open = (data as Row[]).filter((row) => (row.shop ? row.shop.is_active && row.shop.kyc_status === 'approved' : row.service?.is_active && row.service.approval_status === 'active'));
  return NextResponse.json({ stories: open.map(asStory) }, { headers: { 'Cache-Control': 'private, no-store' } });
}

const body = z.object({ kind: z.enum(['photo', 'video']), storageKey: z.string().max(200), seconds: z.number().min(1).max(60).default(6) });

export async function POST(request: Request) {
  const database = getSupabaseServiceClient();
  if (!database) return fail('Stories aren’t available right now.', 503);
  const own = await ownShop(database);
  if (own.problem) return own.problem;
  const parsed = body.safeParse(await request.json().catch(() => null));
  // The file must be in this person's own folder, and its address is worked out here, not taken from the page.
  if (!parsed.success || !parsed.data.storageKey.startsWith(own.userId + '/') || parsed.data.storageKey.includes('..')) return fail('Choose a photo or a video first.', 400);
  const { kind, storageKey, seconds } = parsed.data;
  const now = new Date().toISOString();
  const live = await database.from('business_stories').select('id').or(own.mine).gt('expires_at', now);
  if (notMade(live.error)) return fail('Stories aren’t ready yet. Please try again later.', 503);
  if (live.error) return fail('Your story wasn’t added. Please try again.', 503);
  if (live.data.length >= MOST) return fail(`You have ${MOST} stories showing. Remove one first.`, 409);
  const bucket = kind === 'video' ? 'reels-videos' : 'product-images';
  const { data, error } = await database.from('business_stories').insert({ ...own.owner, kind, bucket, storage_key: storageKey, seconds, media_url: database.storage.from(bucket).getPublicUrl(storageKey).data.publicUrl }).select().single();
  if (error) return fail('Your story wasn’t added. Please try again.', 503);
  // Old stories and their files are cleared when a new one goes up.
  after(async () => {
    const old = await database.from('business_stories').select('id,bucket,storage_key').or(own.mine).lte('expires_at', now).limit(50);
    for (const row of old.data || []) {
      const gone = await database.storage.from(row.bucket).remove([row.storage_key]);
      if (!gone.error) await database.from('business_stories').delete().eq('id', row.id);
    }
  });
  return NextResponse.json({ story: asStory(data) }, { status: 201 });
}

export async function DELETE(request: Request) {
  const database = getSupabaseServiceClient();
  if (!database) return fail('Stories aren’t available right now.', 503);
  const own = await ownShop(database);
  if (own.problem) return own.problem;
  const id = z.string().uuid().safeParse(new URL(request.url).searchParams.get('id'));
  if (!id.success) return fail('Choose a story.', 400);
  const { data, error } = await database.from('business_stories').delete().eq('id', id.data).or(own.mine).select('bucket,storage_key');
  if (error) return fail('The story wasn’t removed. Please try again.', 503);
  if (!data.length) return fail('This story has already gone.', 404);
  await database.storage.from(data[0].bucket).remove([data[0].storage_key]);
  return NextResponse.json({ success: true });
}
