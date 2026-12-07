import {NextResponse} from 'next/server';
import {getSupabaseServiceClient} from '@/lib/supabase/server';
export const dynamic='force-dynamic';
export async function GET(){
 const db=getSupabaseServiceClient();if(!db)return NextResponse.json({error:'Promotions unavailable.'},{status:503});
 const [banners,offers]=await Promise.all([
  db.from('cms_banners').select('id,headline,subtext,image_url,cta_label,cta_href').eq('is_active',true).eq('placement','homepage_promo').order('created_at',{ascending:false}).limit(6),
  db.from('coupons_offers').select('id,code,title,discount_type,discount_value,min_order_inr,valid_until,retailer_id').eq('is_active',true).or('valid_until.is.null,valid_until.gt.'+new Date().toISOString()).order('created_at',{ascending:false}).limit(6),
 ]);
 if(banners.error||offers.error)return NextResponse.json({error:'Unable to load promotions.'},{status:503});
 return NextResponse.json({banners:banners.data.map(row=>({...row,cta_href:row.cta_href&&/^\/(?!\/)[^\\\s]*$/.test(row.cta_href)?row.cta_href:null})),offers:offers.data},{headers:{'Cache-Control':'no-store'}});
}
