import { emailTaken, ownHalf } from '@/lib/supabase/ownBusiness';
import {requireOwnedVerification} from '@/lib/supabase/verification';
import {moveTogether,renameTogether} from '@/lib/supabase/businessName';
import { MAX_STORE_PHOTOS, pictureUrl, priceCardSchema } from '@/lib/priceCard';
import {NextResponse} from 'next/server';import {z} from 'zod';
import {getServerUnifiedSession} from '@/lib/auth/unifiedSession';import {getSupabaseServiceClient} from '@/lib/supabase/server';
/** Leaves out whatever was not sent. */
const given=(fields:Record<string,unknown>)=>Object.fromEntries(Object.entries(fields).filter(([,value])=>value!==undefined));
const kindSchema=z.enum(['retailer','provider']);
export async function GET(request:Request){
 const session=await getServerUnifiedSession();if(!session)return NextResponse.json({error:'Sign in required.'},{status:401});
 const kind=kindSchema.safeParse(new URL(request.url).searchParams.get('kind'));if(!kind.success)return NextResponse.json({error:'Choose a partner profile.'},{status:400});
 const db=getSupabaseServiceClient();if(!db)return NextResponse.json({error:'Unavailable.'},{status:503});
 const result=await ownHalf(db,kind.data==='retailer'?'products':'services',session.userId);
 if(result.error)return NextResponse.json({error:'Unable to load profile.'},{status:503});if(!result.data)return NextResponse.json({error:'Submit your partner application first.'},{status:404});
 return NextResponse.json({profile:result.data});
}
/** Each part of the dashboard saves only its own fields, so one page never undoes another. */
const schema=z.object({name:z.string().trim().min(2).max(150),description:z.string().max(5000),phone:z.string().trim().transform(v=>v.replace(/[\s\-()]/g,'')).refine(v=>/^\+?[0-9]{10,15}$/.test(v)),email:z.string().email(),category:z.string().trim().min(2).max(150),city:z.string().trim().min(2).max(150),state:z.enum(['Andhra Pradesh']),address:z.string().trim().min(4).max(2000),locality:z.string().max(200).optional(),pincode:z.string().regex(/^[1-9][0-9]{5}$/),latitude:z.number().min(12.6).max(19.95).optional(),longitude:z.number().min(76.7).max(84.85).optional(),skills:z.array(z.string().max(100)).max(30).optional(),areas:z.array(z.string().max(100)).max(50).optional(),workingHours:z.string().max(200).optional(),radius:z.number().int().min(1).max(50).optional(),image:z.string().max(2000).optional(),cover:z.string().max(2000).optional(),document:z.string().max(500).optional(),photos:z.array(pictureUrl).max(MAX_STORE_PHOTOS),card:priceCardSchema}).partial().extend({kind:kindSchema});
export async function PUT(request:Request){
 const session=await getServerUnifiedSession();if(!session)return NextResponse.json({error:'Sign in required.'},{status:401});
 const parsed=schema.safeParse(await request.json().catch(()=>null));if(!parsed.success)return NextResponse.json({error:'Check the name, contact details, category and complete address.'},{status:400});
 const db=getSupabaseServiceClient();if(!db)return NextResponse.json({error:'Unavailable.'},{status:503});const body=parsed.data;const table=body.kind==='retailer'?'retailer_profiles':'service_provider_profiles';
 const current=await ownHalf(db,body.kind==='retailer'?'products':'services',session.userId);if(!current.data)return NextResponse.json({error:'Partner profile unavailable.'},{status:404});
 if((body.photos||body.card)&&!('photo_urls' in current.data))return NextResponse.json({error:'Photos and cards can’t be saved yet. Please try again later.'},{status:503});
 if(body.email&&body.email!==current.data.contact_email&&await emailTaken(db,session.userId,body.email))return NextResponse.json({error:'Another business already uses this email address.'},{status:409});
 const documentChanged=Boolean(body.document&&body.document!==current.data.kyc_document_path);
 if(documentChanged){try{await requireOwnedVerification(session.userId,body.document!);}catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Document unavailable.'},{status:400});}}
 const hasCoords = typeof body.latitude === 'number' && typeof body.longitude === 'number';
 const point=hasCoords?`SRID=4326;POINT(${body.longitude} ${body.latitude})`:undefined;
 const place={city:body.city,state:body.state,pincode:body.pincode,locality:body.locality||undefined,latitude:hasCoords?body.latitude:undefined,longitude:hasCoords?body.longitude:undefined};
 const retailerPlace={...place,address_line:body.address,location:point};const providerPlace={...place,workshop_address:body.address,workshop_location:point};
 const common={description:body.description,contact_phone:body.phone,contact_email:body.email,primary_category:body.category,kyc_document_path:body.document||undefined,photo_urls:body.photos,price_card:body.card};
 const patch=given(body.kind==='retailer'
  ?{...common,...retailerPlace,business_name:body.name,logo_url:body.image,cover_image_url:body.cover,...(documentChanged&&current.data.kyc_status!=='suspended'?{kyc_status:'pending',kyc_rejection_reason:null}:{})}
  :{...common,...providerPlace,provider_name:body.name,skills:body.skills,service_localities:body.areas,working_hours:body.workingHours,operating_radius_km:body.radius,profile_image_url:body.image,...('cover_image_url' in current.data?{cover_image_url:body.cover}:{}),...(documentChanged&&current.data.approval_status!=='suspended'?{approval_status:'under_review',review_notes:null}:{})});
 if(!Object.keys(patch).length)return NextResponse.json({error:'Nothing to save.'},{status:400});
 const result=await db.from(table).update(patch).eq('id',current.data.id).select('id').single();
 if(result.error)return NextResponse.json({error:result.error.code==='23505'?'Another business already uses this email address.':'Unable to save partner profile.'},{status:400});
 const oldName=body.kind==='retailer'?current.data.business_name:current.data.provider_name;
 const reach={contact_phone:body.phone,contact_email:body.email};const moved=body.address||body.phone?await moveTogether(db,session.userId,body.kind==='retailer'?'products':'services',oldName,given({...(body.kind==='retailer'?providerPlace:retailerPlace),...reach})):true;
 if(!moved)return NextResponse.json({error:'Saved for one part of your business only. Please save again.'},{status:503});
 await renameTogether(db,session.userId,body.kind==='retailer'?'products':'services',oldName,body.name||'');
 return NextResponse.json({success:true,message:documentChanged?'Saved. Verification document submitted for review.':'Saved.'});
}
