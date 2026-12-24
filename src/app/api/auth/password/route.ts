import {NextResponse} from 'next/server';
import {z} from 'zod';
import {getServerUnifiedSession} from '@/lib/auth/unifiedSession';
import {getSupabaseUserClient,saveSupabaseSession} from '@/lib/supabase/session';

const strongPassword = z
  .string()
  .min(8, 'Use a password with at least eight characters.')
  .max(1024)
  .refine(
    (pw) => /[A-Z]/.test(pw) && /[a-z]/.test(pw) && /[\d\W_]/.test(pw),
    'Password must include uppercase, lowercase, and a number or symbol.'
  );

export async function POST(request:Request){
 const session=await getServerUnifiedSession();
 if(!session)return NextResponse.json({error:'Open your recovery link and complete any required security check.'},{status:401});
 const parsed=z.object({password:strongPassword}).safeParse(await request.json().catch(()=>null));
 if(!parsed.success){
  return NextResponse.json({error:parsed.error.issues[0]?.message||'Use a stronger password.'},{status:400});
 }
 const client=await getSupabaseUserClient();
 if(!client)return NextResponse.json({error:'Your sign-in session has expired. Request a fresh recovery link.'},{status:401});
 const result=await client.auth.updateUser({password:parsed.data.password});
 if(result.error)return NextResponse.json({error:'Unable to update password. Try a stronger unique password.'},{status:400});
 const current=await client.auth.getSession();
 if(current.data.session)await saveSupabaseSession(current.data.session);
 return NextResponse.json({updated:true});
}
