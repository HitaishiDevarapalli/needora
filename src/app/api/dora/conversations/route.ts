import {NextResponse} from 'next/server';
import {z} from 'zod';
import {getServerUnifiedSession} from '@/lib/auth/unifiedSession';
import {getSupabaseServiceClient} from '@/lib/supabase/server';
export async function GET(){
 const session=await getServerUnifiedSession();if(!session)return NextResponse.json({error:'Sign in to view saved conversations.'},{status:401});
 const db=getSupabaseServiceClient();if(!db)return NextResponse.json({error:'Conversation history unavailable.'},{status:503});
 const result=await db.from('conversations').select('id,title,is_deleted,deleted_at,updated_at,messages(id,sender_type,message_text,intent_payload,created_at)').eq('customer_id',session.userId).eq('is_deleted',false).order('updated_at',{ascending:false}).order('created_at',{referencedTable:'messages',ascending:false}).limit(20).limit(100,{referencedTable:'messages'});
 if(result.error)return NextResponse.json({error:'Unable to load conversation history.'},{status:503});
 return NextResponse.json({conversations:result.data.map(row=>({...row,serverId:row.id,messages:[...row.messages].reverse().map(message=>({id:message.id,sender:message.sender_type,text:message.message_text,recommendations:(message.intent_payload as {recommendations?:unknown[]})?.recommendations||[]}))}))},{headers:{'Cache-Control':'private, no-store'}});
}
export async function PATCH(request:Request){
 const session=await getServerUnifiedSession();if(!session)return NextResponse.json({error:'Sign in required.'},{status:401});
 const body=z.object({id:z.string().uuid(),title:z.string().trim().min(1).max(100).optional(),deleted:z.literal(true).optional()}).refine(row=>row.title!==undefined||row.deleted).safeParse(await request.json().catch(()=>null));
 if(!body.success)return NextResponse.json({error:'Select a conversation and update.'},{status:400});
 const db=getSupabaseServiceClient();if(!db)return NextResponse.json({error:'Unavailable.'},{status:503});
 const result=await db.from('conversations').update({...body.data.title?{title:body.data.title}:{},...body.data.deleted?{is_deleted:true,deleted_at:new Date().toISOString()}:{},updated_at:new Date().toISOString()}).eq('id',body.data.id).eq('customer_id',session.userId).eq('is_deleted',false).select('id').maybeSingle();
 if(result.error)return NextResponse.json({error:'Unable to update conversation.'},{status:503});if(!result.data)return NextResponse.json({error:'Conversation unavailable.'},{status:404});return NextResponse.json({success:true});
}
