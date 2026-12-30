import { currentBusiness } from '@/lib/supabase/ownBusiness';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { publicAssetUrl } from '@/lib/supabase/catalog';
import { LOCAL_PROVIDERS, LOCAL_REELS, LOCAL_RETAILERS } from '@/lib/catalog/localCatalog';
import { directoryUnavailable, previewCatalogAllowed } from '@/lib/catalog/previewGate';

export const dynamic = 'force-dynamic';

type ReelPreviewRow = {
  id: string;
  product_id: string | null;
  caption: string;
  video_storage_path: string;
  thumbnail_storage_path: string;
  created_at: string;
  retailer: { business_name: string; is_active: boolean; kyc_status: string } | null;
  provider: { provider_name: string; is_active: boolean; approval_status: string } | null;
};

function isVisibleReelPreview(value: unknown): value is ReelPreviewRow {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  const retailer = row.retailer && typeof row.retailer === 'object'
    ? row.retailer as Record<string, unknown>
    : null;
  const provider = row.provider && typeof row.provider === 'object'
    ? row.provider as Record<string, unknown>
    : null;
  const validRow = typeof row.id === 'string' && typeof row.caption === 'string' &&
    typeof row.video_storage_path === 'string' && typeof row.thumbnail_storage_path === 'string' &&
    typeof row.created_at === 'string';
  const activeRetailer = retailer?.is_active === true && retailer.kyc_status === 'approved' &&
    typeof retailer.business_name === 'string';
  const activeProvider = provider?.is_active === true && provider.approval_status === 'active' &&
    typeof provider.provider_name === 'string';
  return validRow && Boolean(activeRetailer || activeProvider) &&
    (row.product_id === null || typeof row.product_id === 'string');
}

export async function GET(request: Request) {
  const database = getSupabaseServiceClient();
  if (!database) {
    if (!previewCatalogAllowed()) return directoryUnavailable();
    const url = new URL(request.url);
    const merchantId = url.searchParams.get('merchantId');
    const list = merchantId
      ? LOCAL_REELS.filter((r) => r.retailer_id === merchantId || r.provider_id === merchantId)
      : LOCAL_REELS;
    if (url.searchParams.get('preview') === '1') {
      return NextResponse.json({
        previewMode: true, data: list.slice(0, 6).map((row) => {
          const shop = LOCAL_RETAILERS.find((r) => r.id === row.retailer_id);
          const provider = LOCAL_PROVIDERS.find((p) => p.id === row.provider_id);
          return {
            id: row.id,
            title: row.title,
            merchantName: shop?.business_name || provider?.provider_name || 'Needora Partner',
            thumbnailUrl: row.thumbnail_storage_path,
          };
        }),
      });
    }
    return NextResponse.json({
      dbConnected: false, previewMode: true,
      data: list.map((row) => {
        const shop = LOCAL_RETAILERS.find((r) => r.id === row.retailer_id);
        const provider = LOCAL_PROVIDERS.find((p) => p.id === row.provider_id);
        return {
          id: row.id,
          title: row.title,
          caption: row.caption,
          merchantId: row.retailer_id || row.provider_id,
          reelType: row.provider_id ? 'service' : row.product_id ? 'product' : 'shop',
          merchantName: shop?.business_name || provider?.provider_name || 'Needora Partner',
          category: shop?.primary_category || provider?.primary_category || 'Local',
          videoUrl: row.video_storage_path,
          thumbnailUrl: row.thumbnail_storage_path,
          likes: [],
          comments: [],
          createdAt: row.created_at,
        };
      }),
    });
  }
  if(new URL(request.url).searchParams.get('preview')==='1'){
    const select='id,product_id,retailer_id,provider_id,caption,video_storage_path,thumbnail_storage_path,created_at,retailer:retailer_profiles(business_name,primary_category,is_active,kyc_status),provider:service_provider_profiles(provider_name,primary_category,is_active,approval_status)';
    const reelQuery=()=>database.from('product_reels').select(select).eq('is_active',true).in('moderation_status',['approved','published']).order('created_at',{ascending:false}).limit(20);
    const [products,shops,services]=await Promise.all([
      reelQuery().not('product_id','is',null).not('retailer_id','is',null),
      reelQuery().is('product_id',null).not('retailer_id','is',null),
      reelQuery().not('provider_id','is',null),
    ]);
    if(products.error||shops.error||services.error)return NextResponse.json({error:'Unable to load reels.'},{status:503});
    const visible=(result:{data:unknown[]|null})=>(result.data||[]).filter(isVisibleReelPreview);
    const rows=[...visible(products).slice(0,8),...visible(shops).slice(0,8),...visible(services).slice(0,8)]
      .sort((a,b)=>new Date(b.created_at).getTime()-new Date(a.created_at).getTime());
    return NextResponse.json({data:rows.map((row:Record<string,any>)=>({
      id:row.id,title:row.caption.split('\n')[0],merchantName:row.retailer?.business_name||row.provider?.provider_name,
      merchantId:row.retailer_id||row.provider_id,category:row.retailer?.primary_category||row.provider?.primary_category||'',productId:row.product_id||null,reelType:row.provider?'service':row.product_id?'product':'shop',
      videoUrl:publicAssetUrl('reels-videos',row.video_storage_path),thumbnailUrl:publicAssetUrl('product-images',row.thumbnail_storage_path),
    }))});
  }
  let query = database.from('product_reels')
    .select('*, retailer:retailer_profiles(id,business_name,primary_category,is_active,kyc_status), provider:service_provider_profiles(id,provider_name,primary_category,is_active,approval_status), likes:reel_likes(user_id), comments:reel_comments(id,comment_text,user_id,created_at)')
    .eq('is_active', true).in('moderation_status', ['approved', 'published']).order('created_at', { ascending: false }).limit(100);
  const merchantId = new URL(request.url).searchParams.get('merchantId');
  if (merchantId) {
    if (!z.string().uuid().safeParse(merchantId).success) return NextResponse.json({ error: 'Invalid partner ID.' }, { status: 400 });
    query = query.or('retailer_id.eq.' + merchantId + ',provider_id.eq.' + merchantId);
  }
  const { data, error } = await query;
  if (error) return NextResponse.json({ error: 'Unable to load reels.' }, { status: 503 });
  const visible = data.filter((row: Record<string, any>) =>
    row.retailer?.is_active && row.retailer.kyc_status === 'approved' ||
    row.provider?.is_active && row.provider.approval_status === 'active');
  const authorIds = [...new Set(visible.flatMap((row: Record<string, any>) => row.comments.map((comment: Record<string, any>) => comment.user_id)))] as string[];
  const authors = authorIds.length ? await database.from('customers').select('id,full_name').in('id', authorIds) : { data: [], error: null };
  if (authors.error) return NextResponse.json({ error: 'Unable to load reel comments.' }, { status: 503 });
  return NextResponse.json({ dbConnected: true, data: visible.map((row: Record<string, any>) => ({
    id: row.id, title: row.caption.split('\n')[0], caption: row.caption,
    merchantId: row.retailer_id || row.provider_id,
    reelType: row.provider_id ? 'service' : row.product_id ? 'product' : 'shop',
    merchantName: row.retailer?.business_name || row.provider?.provider_name,
    category: row.retailer?.primary_category || row.provider?.primary_category,
    videoUrl: publicAssetUrl('reels-videos', row.video_storage_path),
    thumbnailUrl: publicAssetUrl('product-images', row.thumbnail_storage_path),
    likes: row.likes.map((like: Record<string, any>) => like.user_id),
    comments: row.comments.map((comment: Record<string, any>) => ({
      id: comment.id, text: comment.comment_text, userName: authors.data?.find(author => author.id === comment.user_id)?.full_name || 'Customer',
      userPhone: '', createdAt: comment.created_at,
    })),
    createdAt: row.created_at,
  })) });
}

export async function POST(request: Request) {
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in to submit a reel.' }, { status: 401 });
  const parsed = z.object({
    title: z.string().trim().min(1), caption: z.string().trim().default(''),
    videoUrl: z.string().trim().regex(/^https:\/\/[^\s/$.?#].[^\s]*$/i, 'Provide a valid HTTPS video URL.'),
    thumbnailUrl: z.string().url().optional(), businessId: z.string().uuid().optional(),
    videoDurationSeconds: z.number().int().min(3).max(30).default(10),
  }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Provide a title, uploaded video URL, and duration between 3 and 30 seconds.' }, { status: 400 });
  const database = getSupabaseServiceClient();
  if (!database) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  const body = parsed.data;
  const own = await currentBusiness(database, session.userId);
  const shop = own.current?.products;
  const service = own.current?.services;
  const retailer = { data: shop?.is_active && shop.kyc_status === 'approved' ? shop : null };
  const provider = { data: service?.is_active && service.approval_status === 'active' ? service : null };
  if (own.error) return NextResponse.json({ error: 'Unable to verify partner ownership.' }, { status: 503 });
  const useProvider = body.businessId ? body.businessId === provider.data?.id : !retailer.data;
  const owner = useProvider ? provider.data : retailer.data;
  if (!owner || (body.businessId && body.businessId !== owner.id)) return NextResponse.json({ error: 'An approved partner profile is required.' }, { status: 403 });
  const caption = [body.title, body.caption].filter(Boolean).join('\n');
  if (caption.length > 300) return NextResponse.json({ error: 'Title and caption must total at most 300 characters.' }, { status: 400 });
  const { data, error } = await database.from('product_reels').insert({
    retailer_id: useProvider ? null : owner.id, provider_id: useProvider ? owner.id : null,
    caption, video_storage_path: body.videoUrl, thumbnail_storage_path: body.thumbnailUrl || '',
    video_duration_seconds: body.videoDurationSeconds, is_active: true, moderation_status: 'published',
  }).select().single();
  if (error) return NextResponse.json({ error: 'Unable to submit the reel.' }, { status: 400 });
  return NextResponse.json({ success: true, video: {
    id: data.id, title: body.title, caption: body.caption, merchantId: owner.id,
    videoUrl: body.videoUrl, likes: [], comments: [], createdAt: data.created_at,
  }, message: 'Reel published to Needora Customer Reels.' }, { status: 201 });
}

async function ownedReel(userId:string,id:string){
 const db=getSupabaseServiceClient();if(!db)return null;
 const reel=await db.from('product_reels').select('id,retailer_id,provider_id').eq('id',id).maybeSingle();if(!reel.data)return null;
 const partner=await db.from(reel.data.retailer_id?'retailer_profiles':'service_provider_profiles').select('id').eq('id',reel.data.retailer_id||reel.data.provider_id).eq('customer_id',userId).maybeSingle();
 return partner.data?db:null;
}
export async function PATCH(request:Request){
 const session=await getServerUnifiedSession();if(!session)return NextResponse.json({error:'Sign in required.'},{status:401});
 const body=z.object({id:z.string().uuid(),caption:z.string().trim().min(1).max(300)}).safeParse(await request.json().catch(()=>null));if(!body.success)return NextResponse.json({error:'Add a caption of 1–300 characters.'},{status:400});
 const db=await ownedReel(session.userId,body.data.id);if(!db)return NextResponse.json({error:'Owned reel not found.'},{status:404});
 // Visibility is a moderation decision, so an edit must never republish a rejected or archived reel.
 const result=await db.from('product_reels').update({caption:body.data.caption}).eq('id',body.data.id).select('id').single();
 if(result.error)return NextResponse.json({error:'Unable to update reel.'},{status:400});return NextResponse.json({success:true,message:'Reel caption updated.'});
}
export async function DELETE(request:Request){
 const session=await getServerUnifiedSession();if(!session)return NextResponse.json({error:'Sign in required.'},{status:401});
 const body=z.object({id:z.string().uuid()}).safeParse(await request.json().catch(()=>null));if(!body.success)return NextResponse.json({error:'Select a reel.'},{status:400});
 const db=await ownedReel(session.userId,body.data.id);if(!db)return NextResponse.json({error:'Owned reel not found.'},{status:404});
 const result=await db.from('product_reels').update({is_active:false,moderation_status:'archived'}).eq('id',body.data.id).select('id').single();if(result.error)return NextResponse.json({error:'Unable to archive reel.'},{status:400});return NextResponse.json({success:true});
}
