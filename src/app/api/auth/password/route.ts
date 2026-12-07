import {NextResponse} from 'next/server';
import {z} from 'zod';
import {getServerUnifiedSession} from '@/lib/auth/unifiedSession';
import {getSupabaseUserClient,saveSupabaseSession} from '@/lib/supabase/session';

export async function POST(request:Request){
 const session=await getServerUnifiedSession();
 if(!session)return NextResponse.json({error:'Open your recovery link and complete any required security check.'},{status:401});
 const parsed=z.object({password:z.string().min(8).max(1024)}).safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return NextResponse.json({error:'Use a password with at least eight characters.'},{status:400});
 const client=await getSupabaseUserClient();
 if(!client)return NextResponse.json({error:'Your sign-in session has expired. Request a fresh recovery link.'},{status:401});
 const result=await client.auth.updateUser({password:parsed.data.password});
 if(result.error)return NextResponse.json({error:result.error.message},{status:400});
 const current=await client.auth.getSession();
 if(current.data.session)await saveSupabaseSession(current.data.session);
 return NextResponse.json({updated:true});
}
