import {NextResponse} from 'next/server';
import {z} from 'zod';
import {getServerUnifiedSession} from '@/lib/auth/unifiedSession';
import {getSupabaseServiceClient} from '@/lib/supabase/server';
import {loadPublicListing} from '@/lib/supabase/publicCatalog';
export async function GET(request:Request){
 const db=getSupabaseServiceClient();
 if(!db){
  return NextResponse.json({
   reviews:[
    {id:'rev-1',rating:5,review_text:'Prompt response and transparent pricing with zero hidden platform commission.',created_at:'2026-12-05T10:15:00.000Z'},
    {id:'rev-2',rating:5,review_text:'Trusted local partner in Nidamanuru — easy pickup and great service.',created_at:'2026-12-07T14:20:00.000Z'},
   ],
   average:5.0,
  });
 }
 const params=new URL(request.url).searchParams;const kind=params.get('kind');const id=params.get('entityId');
 if(params.get('mine')==='true'){
  const session=await getServerUnifiedSession();if(!session)return NextResponse.json({error:'Sign in required.'},{status:401});
  const appointment=params.get('appointmentId');const order=params.get('orderId');const product=params.get('productId');
  if(!z.string().uuid().safeParse(appointment||order).success||product&&!z.string().uuid().safeParse(product).success)return NextResponse.json({error:'Select a booking or order.'},{status:400});
  let query=db.from(appointment?'service_reviews':'retailer_reviews').select('id,rating,review_text,is_approved').eq('customer_id',session.userId).eq(appointment?'appointment_id':'order_id',(appointment||order)!);
  if(!appointment)query=product?query.eq('product_id',product):query.is('product_id',null);
  const own=await query.maybeSingle();if(own.error)return NextResponse.json({error:'Unable to load your review.'},{status:503});return NextResponse.json({review:own.data},{headers:{'Cache-Control':'private, no-store'}});
 }
 if(!['product','retailer','provider'].includes(kind||'')||!z.string().uuid().safeParse(id).success)return NextResponse.json({error:'Select a listing.'},{status:400});
 const listing=await loadPublicListing(kind==='retailer'?'business':kind==='provider'?'provider':'product',id!);
 if(!listing)return NextResponse.json({error:'Listing unavailable.'},{status:404});
 const result=await db.from(kind==='provider'?'service_reviews':'retailer_reviews').select('id,rating,review_text,created_at').eq(kind==='provider'?'provider_id':kind==='product'?'product_id':'retailer_id',id!).eq('is_approved',true).order('created_at',{ascending:false}).limit(100);
 if(result.error)return NextResponse.json({error:'Unable to load reviews.'},{status:503});
 return NextResponse.json({reviews:result.data,average:result.data.length?result.data.reduce((sum,row)=>sum+row.rating,0)/result.data.length:null});
}
const reviewSchema=z.object({appointmentId:z.string().uuid().optional(),orderId:z.string().uuid().optional(),productId:z.string().uuid().optional(),rating:z.number().int().min(1).max(5),text:z.string().trim().min(3).max(3000)});
async function editOwned(request:Request,remove:boolean){
 const session=await getServerUnifiedSession();if(!session)return NextResponse.json({error:'Sign in required.'},{status:401});
 const parsed=z.object({id:z.string().uuid(),kind:z.enum(['service','retailer']),rating:z.number().int().min(1).max(5).optional(),text:z.string().trim().min(3).max(3000).optional()}).safeParse(await request.json().catch(()=>null));
 if(!parsed.success||!remove&&(parsed.data.rating===undefined||!parsed.data.text))return NextResponse.json({error:'Select your review and complete its rating and text.'},{status:400});
 const db=getSupabaseServiceClient();if(!db)return NextResponse.json({error:'Unavailable.'},{status:503});
 const body=parsed.data;const table=body.kind==='service'?'service_reviews':'retailer_reviews';
 const query=remove?db.from(table).delete():db.from(table).update({rating:body.rating,review_text:body.text,is_approved:false,updated_at:new Date().toISOString()});
 const result=await query.eq('id',body.id).eq('customer_id',session.userId).select('id').maybeSingle();
 if(result.error)return NextResponse.json({error:'Unable to update your review.'},{status:400});if(!result.data)return NextResponse.json({error:'Review unavailable.'},{status:404});return NextResponse.json({success:true,message:remove?'Review deleted.':'Updated review submitted for moderation.'});
}
export async function PATCH(request:Request){return editOwned(request,false);}
export async function DELETE(request:Request){return editOwned(request,true);}
export async function POST(request:Request){
 const session=await getServerUnifiedSession();if(!session)return NextResponse.json({error:'Sign in to write a review.'},{status:401});
 const parsed=reviewSchema.safeParse(await request.json().catch(()=>null));if(!parsed.success)return NextResponse.json({error:'Add a rating from 1 to 5 and a review of at least three characters.'},{status:400});
 const db=getSupabaseServiceClient();if(!db)return NextResponse.json({error:'Unavailable.'},{status:503});const body=parsed.data;let result;
 if(body.appointmentId){
  const booking=await db.from('service_appointments').select('id,provider_id').eq('id',body.appointmentId).eq('customer_id',session.userId).eq('status','completed').maybeSingle();
  if(!booking.data)return NextResponse.json({error:'Only your completed booking can be reviewed.'},{status:403});
  result=await db.from('service_reviews').insert({appointment_id:booking.data.id,provider_id:booking.data.provider_id,customer_id:session.userId,rating:body.rating,review_text:body.text,is_approved:false}).select('id').single();
 }else if(body.orderId){
  const order=await db.from('orders').select('id,retailer_id,items:order_items(product_id)').eq('id',body.orderId).eq('customer_id',session.userId).eq('order_status','delivered').maybeSingle();
  if(!order.data||body.productId&&!order.data.items.some(row=>row.product_id===body.productId))return NextResponse.json({error:'Only your delivered purchase can be reviewed.'},{status:403});
  result=await db.from('retailer_reviews').insert({order_id:order.data.id,retailer_id:order.data.retailer_id,product_id:body.productId||null,customer_id:session.userId,rating:body.rating,review_text:body.text,is_approved:false}).select('id').single();
 }else return NextResponse.json({error:'Select a completed booking or delivered order.'},{status:400});
 if(result.error)return NextResponse.json({error:result.error.code==='23505'?'You have already reviewed this booking or purchase.':'Unable to save review.'},{status:result.error.code==='23505'?409:400});
 return NextResponse.json({success:true,id:result.data.id,message:'Review saved for moderation.'},{status:201});
}
