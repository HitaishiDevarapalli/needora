import {NextResponse} from 'next/server';
import {getSupabaseServiceClient} from '@/lib/supabase/server';
import {LOCAL_PROMOTIONS,LOCAL_RETAILERS} from '@/lib/catalog/localCatalog';
import { directoryUnavailable, previewCatalogAllowed } from '@/lib/catalog/previewGate';
export const dynamic='force-dynamic';
export async function GET(){
 const db=getSupabaseServiceClient();
 if(!db){
   if (!previewCatalogAllowed()) return directoryUnavailable();
  return NextResponse.json({
   previewMode:true, banners:LOCAL_PROMOTIONS.map(item=>({id:item.id,headline:item.title,subtext:item.subtitle,image_url:item.imageUrl,cta_label:item.badge,cta_href:item.href})),
   offers:LOCAL_PROMOTIONS.map((item,idx)=>({id:item.id,code:item.code,title:item.title,discount_type:idx===0?'percent':'flat',discount_value:idx===0?25:150,min_order_inr:499,valid_until:'2027-01-31T23:59:59.000Z',retailer_id:LOCAL_RETAILERS[idx]?.id||LOCAL_RETAILERS[0].id})),
  },{headers:{'Cache-Control':'no-store'}});
 }
 const today=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'});
 const [banners,offers,campaigns]=await Promise.all([
  db.from('cms_banners').select('id,headline,subtext,image_url,cta_label,cta_href').eq('is_active',true).eq('placement','homepage_promo').order('created_at',{ascending:false}).limit(6),
  db.from('coupons_offers').select('id,code,title,discount_type,discount_value,min_order_inr,valid_until,retailer_id').eq('is_active',true).or('valid_until.is.null,valid_until.gt.'+new Date().toISOString()).order('created_at',{ascending:false}).limit(6),
  // Campaigns that partners sent and an admin approved.
  db.from('cms_content_blocks').select('id,content_data').like('block_name','advertisement_%').eq('is_live',true).order('created_at',{ascending:false}).limit(100),
 ]);
 if(banners.error||offers.error)return NextResponse.json({error:'Unable to load promotions.'},{status:503});
 const running=(campaigns.data||[]).map(row=>({id:row.id,...row.content_data})).filter(row=>row.startDate<=today&&row.endDate>=today).slice(0,20)
  .map(row=>({id:row.id,headline:row.title,subtext:row.description,image_url:row.imageUrl,cta_label:'See '+(row.businessName||'more'),cta_href:/^(\/(?!\/)|https:\/\/)[^\\\s]*$/.test(row.destinationUrl||'')?row.destinationUrl:null,business:row.businessName,city:row.targetCity}));
 return NextResponse.json({banners:banners.data.map(row=>({...row,cta_href:row.cta_href&&/^\/(?!\/)[^\\\s]*$/.test(row.cta_href)?row.cta_href:null})),campaigns:running,offers:offers.data},{headers:{'Cache-Control':'no-store'}});
}
