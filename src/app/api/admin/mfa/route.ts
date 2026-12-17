import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSupabaseIdentity, getSupabaseUserClient, saveSupabaseSession, isMfaComplete, clearSupabaseSession } from '@/lib/supabase/session';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { accountTransaction } from '@/lib/supabase/transactions';
import { hasAdminGoogleProof, preapprovedAdmin } from '@/lib/auth/admin-google';

const schema = z.discriminatedUnion('action',[
  z.object({action:z.literal('setup')}),
  z.object({action:z.literal('verify'),code:z.string().regex(/^\d{6}$/),factorId:z.string().uuid().optional()}),
  z.object({action:z.literal('recover'),code:z.string().min(20).max(80)}),
]);
const digest = (userId:string,code:string) => createHmac('sha256',process.env.ADMIN_SESSION_SECRET||process.env.SUPABASE_SERVICE_ROLE_KEY!).update(userId+':'+code.toLowerCase().replace(/[^a-f0-9]/g,'')).digest('hex');

export async function POST(request:Request) {
  const user = await getSupabaseIdentity();
  const token = (await cookies()).get('needora_supabase_access')?.value || '';
  if (!user || !await hasAdminGoogleProof(user,token) || !await preapprovedAdmin(user)) return NextResponse.json({error:'Sign in with your pre-approved Google account first.'},{status:403});
  const parsed = schema.safeParse(await request.json().catch(()=>null));
  if (!parsed.success) return NextResponse.json({error:'Enter a valid authenticator or recovery code.'},{status:400});
  const client = await getSupabaseUserClient();
  const db = getSupabaseServiceClient();
  if (!client || !db) return NextResponse.json({error:'Authentication is temporarily unavailable.'},{status:503});
  try {
    const factors = await client.auth.mfa.listFactors();
    if (factors.error) throw new Error('Unable to load factors');
    if (parsed.data.action==='setup') {
      if (factors.data.totp.some(f=>f.status==='verified')) return NextResponse.json({error:'An authenticator is already enrolled. Verify its current code.'},{status:409});
      for (const factor of factors.data.all.filter(f=>f.factor_type==='totp'&&f.status==='unverified')) {
        const removed = await client.auth.mfa.unenroll({factorId:factor.id});
        if (removed.error) throw removed.error;
      }
      const enrolled = await client.auth.mfa.enroll({factorType:'totp',friendlyName:'Needora Admin · Google Authenticator'});
      if (enrolled.error) throw enrolled.error;
      return NextResponse.json({factorId:enrolled.data.id,qrCode:enrolled.data.totp.qr_code,secret:enrolled.data.totp.secret},{headers:{'Cache-Control':'no-store'}});
    }
    if (parsed.data.action==='recover') {
      const code = parsed.data.code;
      await accountTransaction(user.id,async tx=>{
        const latest = await db.auth.admin.getUserById(user.id);
        if (latest.error || !latest.data.user) throw new Error('Account unavailable');
        const metadata = latest.data.user.app_metadata;
        const recovery = metadata.needora_admin_recovery as {hashes?:string[]}|undefined;
        const expected = digest(user.id,code);
        const hashes = recovery?.hashes || [];
        const index = hashes.findIndex(hash=>hash.length===expected.length && timingSafeEqual(Buffer.from(hash),Buffer.from(expected)));
        if (index<0) throw new Error('Invalid recovery code');
        const updated = await db.auth.admin.updateUserById(user.id,{app_metadata:{...metadata,needora_admin_recovery:{...recovery,hashes:hashes.filter((_,i)=>i!==index)},needora_admin_recovery_after:Date.now()}});
        if (updated.error) throw updated.error;
        for (const factor of latest.data.user.factors || []) if (factor.factor_type==='totp') {
          const deleted = await db.auth.admin.mfa.deleteFactor({userId:user.id,id:factor.id});
          if (deleted.error) throw deleted.error;
        }
        await tx.$executeRaw`INSERT INTO public.admin_audit_logs(admin_id,action_done,item_type,item_id,item_name,change_details) SELECT id,'ADMIN_AUTHENTICATOR_RECOVERY','admin',user_id,'Authenticator recovery','{}'::jsonb FROM public.admin_users WHERE user_id=${user.id}::uuid AND is_active`;
      });
      await clearSupabaseSession();
      return NextResponse.json({recovered:true,redirectTo:'/admin',message:'Recovery code consumed. Sign in with Google again and enroll a new authenticator.'});
    }
    const input = parsed.data;
    const factor = factors.data.all.find(f=>f.factor_type==='totp'&&(!input.factorId || f.id===input.factorId));
    if (!factor) return NextResponse.json({error:'Enroll Google Authenticator first.'},{status:400});
    const verified = await client.auth.mfa.challengeAndVerify({factorId:factor.id,code:input.code});
    if (verified.error) return NextResponse.json({error:'Incorrect or expired authenticator code.'},{status:401});
    const identity = await client.auth.getUser(verified.data.access_token);
    if (identity.error || identity.data.user?.id !== user.id || !isMfaComplete(identity.data.user,verified.data.access_token) || !await hasAdminGoogleProof(identity.data.user,verified.data.access_token,true)) return NextResponse.json({error:'Unable to establish a verified admin session.'},{status:403});
    let recoveryCodes:string[]=[];
    await accountTransaction(user.id,async()=>{
      const latest = await db.auth.admin.getUserById(user.id);
      if (latest.error || !latest.data.user) throw new Error('Unable to read account');
      const metadata=latest.data.user.app_metadata;
      const issuedAt = Date.parse(metadata.needora_admin_recovery?.issuedAt || '') || 0;
      if (!metadata.needora_admin_recovery?.hashes?.length || issuedAt <= Number(metadata.needora_admin_recovery_after || 0)) {
        recoveryCodes=Array.from({length:8},()=>randomBytes(12).toString('hex').match(/.{6}/g)!.join('-'));
        const result=await db.auth.admin.updateUserById(user.id,{app_metadata:{...metadata,needora_admin_recovery:{hashes:recoveryCodes.map(code=>digest(user.id,code)),issuedAt:new Date().toISOString()}}});
        if(result.error)throw result.error;
      }
    });
    await saveSupabaseSession(verified.data, false);
    return NextResponse.json({verified:true,aal:'aal2',redirectTo:'/admin',recoveryCodes},{headers:{'Cache-Control':'no-store'}});
  } catch { return NextResponse.json({error:'Unable to complete this security step. Check the code and retry.'},{status:400}); }
}
