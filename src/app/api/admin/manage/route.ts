import {NextResponse} from 'next/server';
import {randomUUID} from 'crypto';
import {z} from 'zod';
import {getServerAdminSession} from '@/lib/admin/session';
import {canAccessModule,type AdminModuleId} from '@/lib/admin/rbac';
import {getSupabaseServiceClient} from '@/lib/supabase/server';
import {accountTransaction} from '@/lib/supabase/transactions';

export const dynamic='force-dynamic';
const resources={comments:{table:'community_post_comments',module:'reviews'},categories:{table:'categories',module:'product-categories'},banners:{table:'cms_banners',module:'banners'},offers:{table:'coupons_offers',module:'offers'},services:{table:'services',module:'services'},reviews:{table:'service_reviews',module:'reviews'},bookings:{table:'service_appointments',module:'bookings'},payments:{table:'payments',module:'payments'},subscriptions:{table:'subscriptions',module:'subscriptions'}} as const;
type Resource=keyof typeof resources;
const categoryType=z.enum(['shop','product','service']);
const safeHref=z.string().max(400).refine(value=>!value||/^\/(?!\/)[^\\\s]*$/.test(value),'Use a path on this website, such as /products.');
const image=z.string().max(2000).refine(value=>!value||/^https:\/\//.test(value),'Use an HTTPS image URL.');
const schemas={
 comments:z.object({comment_text:z.literal('[Removed by moderator]')}),
 categories:z.object({name:z.string().trim().min(2).max(100),slug:z.string().trim().min(2).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),icon_name:z.string().regex(/^[A-Za-z0-9]{0,50}$/).transform(value=>value||'Store').optional(),category_type:categoryType,display_order:z.number().int().min(0).max(10000),is_active:z.boolean()}),
 banners:z.object({headline:z.string().trim().min(2).max(180),subtext:z.string().trim().max(2000),image_url:image,cta_label:z.string().trim().max(80),cta_href:safeHref,is_active:z.boolean(),placement:z.literal('homepage_promo')}).refine(row=>!row.cta_label||Boolean(row.cta_href),'Add a destination for the button.'),
 offers:z.object({code:z.string().trim().min(2).max(40).regex(/^[A-Z0-9_-]+$/),title:z.string().trim().min(2).max(150),discount_type:z.enum(['percentage','flat']),discount_value:z.number().positive().max(100000),min_order_inr:z.number().min(0).max(10000000),valid_until:z.string().datetime().nullable(),is_active:z.boolean()}).refine(row=>row.discount_type!=='percentage'||row.discount_value<=100,'Percentage discounts cannot exceed 100.'),
 services:z.object({moderation_status:z.enum(['pending','published','rejected','archived']),is_active:z.boolean()}),
 reviews:z.object({is_approved:z.boolean()}),
};
function moduleFor(resource:Resource,type:string|null):AdminModuleId {
 return (resource==='categories'?`${type||'product'}-categories`:resources[resource].module) as AdminModuleId;
}
function resourceFrom(request:Request){const query=new URL(request.url).searchParams;const resource=query.get('resource') as Resource;return {query,resource,definition:Object.hasOwn(resources,resource)?resources[resource]:undefined};}
export async function GET(request:Request){
 const session=await getServerAdminSession();if(!session)return NextResponse.json({error:'Admin sign-in required.'},{status:401});
 const {resource,query,definition}=resourceFrom(request);if(!definition)return NextResponse.json({error:'Unknown resource.'},{status:400});
 const type=query.get('type')||'product';if(resource==='categories'&&!categoryType.safeParse(type).success)return NextResponse.json({error:'Invalid category type.'},{status:400});
 if(!canAccessModule(session.role,moduleFor(resource,type)))return NextResponse.json({error:'Module access denied.'},{status:403});
 const db=getSupabaseServiceClient();if(!db)return NextResponse.json({error:'Database unavailable.'},{status:503});
 const page=Math.max(0,Math.min(10000,Number(query.get('page'))||0));
 const table=resource==='comments'&&query.get('type')==='reel'?'reel_comments':resource==='reviews'&&query.get('type')==='retailer'?'retailer_reviews':definition.table;
 const columns=resource==='payments'?'id,customer_id,order_id,gateway,gateway_order_id,gateway_payment_id,amount_inr,status,created_at':resource==='bookings'?'id,customer_id,customer_name,customer_phone,service_address,provider_id,service_id,appointment_date,time_slot,status,payment_status,final_amount_inr,created_at':resource==='subscriptions'?'id,retailer_id,plan_id,status,razorpay_subscription_id,current_period_start,current_period_end,created_at':'*';
 let statement=db.from(table).select(columns,{count:'exact'}).order('created_at',{ascending:false}).range(page*50,page*50+49);
 if(resource==='categories')statement=statement.eq('category_type',type);
 const result=await statement;
 if(result.error)return NextResponse.json({error:'Unable to load records.'},{status:503});
 return NextResponse.json({rows:result.data,total:result.count,page},{headers:{'Cache-Control':'private, no-store'}});
}
export async function POST(request:Request){
 const session=await getServerAdminSession();if(!session)return NextResponse.json({error:'Admin sign-in required.'},{status:401});
 const {resource,query,definition}=resourceFrom(request);if(!definition||!(resource in schemas))return NextResponse.json({error:'This resource is read only.'},{status:400});
 const input=z.object({id:z.string().uuid().optional(),values:z.record(z.string(),z.unknown())}).safeParse(await request.json().catch(()=>null));
 if(!input.success)return NextResponse.json({error:'Invalid record.'},{status:400});
 if(resource==='categories'&&!input.data.id&&!input.data.values.slug){
  const name=String(input.data.values.name||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,80);
  input.data.values.slug=name||'category-'+randomUUID().slice(0,8);
 }
 const parsed=schemas[resource as keyof typeof schemas].safeParse(input.data.values);
 if(!parsed.success)return NextResponse.json({error:parsed.error.issues[0]?.message||'Invalid fields.'},{status:400});
 const type=resource==='categories'?(parsed.data as {category_type:string}).category_type:query.get('type');
 if(!canAccessModule(session.role,moduleFor(resource,type)))return NextResponse.json({error:'Module access denied.'},{status:403});
 if(['services','reviews','comments'].includes(resource)&&!input.data.id)return NextResponse.json({error:'Select an existing record.'},{status:400});
 const table=resource==='comments'&&type==='reel'?'reel_comments':resource==='reviews'&&type==='retailer'?'retailer_reviews':definition.table;
 const values=parsed.data as Record<string,unknown>;
 const fields=Object.keys(values); // All keys come exclusively from the resource's Zod schema.
 const id=input.data.id||randomUUID();
 try{
  await accountTransaction(session.userId,async tx=>{
   const admins=await tx.$queryRaw<Array<{id:string;role_key:string}>>`SELECT id,role_key FROM public.admin_users WHERE user_id=${session.userId}::uuid AND is_active FOR SHARE`;
   if(!admins[0]||admins[0].role_key!==session.role)throw new Error('Admin session changed. Sign in again.');
   if(input.data.id){
    const existing=await tx.$queryRawUnsafe<Array<Record<string,unknown>>>(`SELECT * FROM public.${table} WHERE id=$1::uuid FOR UPDATE`,id);
    if(!existing[0])throw new Error('Record unavailable.');
    if(resource==='categories'&&!canAccessModule(session.role,moduleFor(resource,String(existing[0].category_type))))throw new Error('Category access denied.');
    await tx.$executeRawUnsafe(`UPDATE public.${table} AS target SET ${fields.map(field=>`${field}=source.${field}`).join(',')}${resource==='comments'?'':',updated_at=now()'} FROM jsonb_populate_record(NULL::public.${table},$1::jsonb) AS source WHERE target.id=$2::uuid`,JSON.stringify(values),id);
   }else{
    await tx.$executeRawUnsafe(`INSERT INTO public.${table}(id,${fields.join(',')}) SELECT $2::uuid,${fields.join(',')} FROM jsonb_populate_record(NULL::public.${table},$1::jsonb)`,JSON.stringify(values),id);
   }
   const itemType=resource==='services'?'service':['reviews','comments'].includes(resource)?'review':resource==='banners'?'banner':'setting';
   await tx.$executeRaw`INSERT INTO public.admin_audit_logs(admin_id,action_done,item_type,item_id,change_details) VALUES(${admins[0].id}::uuid,${(input.data.id?'update_':'create_')+resource},${itemType},${id}::uuid,${JSON.stringify(values)}::jsonb)`;
  });
  return NextResponse.json({id,message:'Saved to Supabase.'});
 }catch(error){
  const message=error instanceof Error?error.message:'';
  const duplicate=/unique|23505/i.test(message);
  return NextResponse.json({error:duplicate?'This slug or code already exists. Choose another.':/Record unavailable|access denied|session changed/.test(message)?message:'Unable to save this record. Please check the fields and retry.'},{status:duplicate?409:400});
 }
}
