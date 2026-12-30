import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import {loadPublicListing} from '@/lib/supabase/publicCatalog';
import { findPublicPost } from '@/lib/supabase/social';
import { getPreviewSaved, mutatePreviewSaved } from '@/lib/catalog/previewStore';
import { directoryUnavailable, previewCatalogAllowed } from '@/lib/catalog/previewGate';

export async function GET() {
  const database = getSupabaseServiceClient();
  if (!database && !previewCatalogAllowed()) return directoryUnavailable();
  if (!database) return NextResponse.json(getPreviewSaved());
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const [saved, followed] = await Promise.all([
    database.from('saved_list').select('entity_type,entity_id').eq('customer_id', session.userId),
    database.from('shop_follows').select('retailer_id').eq('customer_id', session.userId),
  ]);
  if (saved.error || followed.error) return NextResponse.json({ error: 'Unable to load saved content.' }, { status: 503 });
  return NextResponse.json({
    savedProducts:saved.data.filter(row=>row.entity_type==='product').map(row=>row.entity_id),
    savedServices:saved.data.filter(row=>row.entity_type==='service').map(row=>row.entity_id),
    savedBusinesses: saved.data.filter(row => ['retailer', 'provider'].includes(row.entity_type)).map(row => row.entity_id),
    savedPosts: saved.data.filter(row => row.entity_type === 'post').map(row => row.entity_id),
    savedReels: saved.data.filter(row => row.entity_type === 'reel').map(row => row.entity_id),
    following: followed.data.map(row => row.retailer_id),
  });
}

export async function POST(request: Request) {
  const parsed = z.object({
    action: z.enum(['save', 'follow']), entityType: z.enum(['retailer', 'post', 'reel', 'product', 'service', 'provider']),
    entityId: z.string().uuid(), value: z.boolean(),
  }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid saved-content action.' }, { status: 400 });
  const database = getSupabaseServiceClient();
  const body = parsed.data;
  if (!database) {
    if (!previewCatalogAllowed()) return directoryUnavailable();
    mutatePreviewSaved(body.action, body.entityType, body.entityId, body.value);
    return NextResponse.json({ success: true, value: body.value, previewMode: true });
  }
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  if (body.action === 'follow' && body.entityType !== 'retailer') return NextResponse.json({ error: 'Select a retailer to follow.' }, { status: 400 });
  if (body.value) {
    if (body.entityType === 'retailer') {
      const retailer = await database.from('retailer_profiles').select('id').eq('id', body.entityId)
        .eq('is_active', true).eq('kyc_status', 'approved').maybeSingle();
      if (retailer.error) return NextResponse.json({ error: 'Unable to verify the retailer.' }, { status: 503 });
      if (!retailer.data) return NextResponse.json({ error: 'Retailer unavailable.' }, { status: 404 });
    } else if(body.entityType==='product'||body.entityType==='service'||body.entityType==='provider'){
      if(!await loadPublicListing(body.entityType,body.entityId))return NextResponse.json({error:'Listing unavailable.'},{status:404});
    } else {
      const post = await findPublicPost(body.entityId);
      if (!post || (body.entityType === 'post' && post.kind !== 'post') || (body.entityType === 'reel' && post.kind !== 'reel')) {
        return NextResponse.json({ error: 'Content unavailable.' }, { status: 404 });
      }
    }
  }
  const result = body.action === 'follow'
    ? body.value
      ? await database.from('shop_follows').upsert({ customer_id: session.userId, retailer_id: body.entityId }, { onConflict: 'customer_id,retailer_id', ignoreDuplicates: true })
      : await database.from('shop_follows').delete().eq('customer_id', session.userId).eq('retailer_id', body.entityId)
    : body.value
      ? await database.from('saved_list').upsert({ customer_id: session.userId, entity_type: body.entityType, entity_id: body.entityId }, { onConflict: 'customer_id,entity_type,entity_id', ignoreDuplicates: true })
      : await database.from('saved_list').delete().eq('customer_id', session.userId).eq('entity_type', body.entityType).eq('entity_id', body.entityId);
  if (result.error) return NextResponse.json({ error: 'Unable to save the preference.' }, { status: 503 });
  return NextResponse.json({ success: true, value: body.value, userId: session.userId });
}
