import {NextResponse} from 'next/server';
import {z} from 'zod';
import {createSupabaseAuthClient} from '@/lib/supabase/server';
export async function POST(request:Request){
 const parsed=z.object({email:z.string().trim().email()}).safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return NextResponse.json({error:'Enter a valid email address.'},{status:400});
 const client=createSupabaseAuthClient();if(!client)return NextResponse.json({error:'Authentication is temporarily unavailable.'},{status:503});
 const result=await client.auth.resend({type:'signup',email:parsed.data.email,options:{emailRedirectTo:new URL('/auth/callback',request.url).toString()}});
 if(result.error)return NextResponse.json({error:result.error.status===429?'Please wait before requesting another email.':result.error.message},{status:result.error.status===429?429:400});
 return NextResponse.json({success:true});
}
