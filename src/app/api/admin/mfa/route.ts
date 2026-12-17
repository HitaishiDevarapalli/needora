import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSupabaseIdentity, getSupabaseUserClient, saveSupabaseSession, isAdminMfaVerified, clearSupabaseSession } from '@/lib/supabase/session';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { accountTransaction } from '@/lib/supabase/transactions';

const schema = z.discriminatedUnion('action',[
  z.object({action:z.literal('setup')}),
  z.object({action:z.literal('verify'),code:z.string().regex(/^\d{6}$/),factorId:z.string().uuid().optional()}),
  z.object({action:z.literal('recover'),code:z.string().min(20).max(80)}),
]);
const digest = (userId:string,code:string) => createHmac('sha256',process.env.ADMIN_SESSION_SECRET||process.env.SUPABASE_SERVICE_ROLE_KEY!).update(userId+':'+code.toLowerCase().replace(/[^a-f0-9]/g,'')).digest('hex');

async function getActiveAdminRecord(userId: string, email?: string | null) {
  const db = getSupabaseServiceClient();
  if (!db || !email) return null;
  const { data, error } = await db
    .from('admin_users')
    .select('id,role_key,corporate_email,is_active')
    .eq('user_id', userId)
    .eq('is_active', true)
    .maybeSingle();
  if (error || !data) return null;
  if (data.corporate_email && data.corporate_email.trim().toLowerCase() !== email.trim().toLowerCase()) {
    return null;
  }
  return data;
}

export async function POST(request:Request) {
  const user = await getSupabaseIdentity();
  const activeAdmin = user ? await getActiveAdminRecord(user.id, user.email) : null;
  if (!user || !activeAdmin) {
    return NextResponse.json({error:'Sign in with your active Admin Gmail account first.'},{status:403});
  }
  const parsed = schema.safeParse(await request.json().catch(()=>null));
  if (!parsed.success) return NextResponse.json({error:'Enter a valid 6-digit Google Authenticator or recovery code.'},{status:400});
  const client = await getSupabaseUserClient();
  const db = getSupabaseServiceClient();
  if (!client || !db) return NextResponse.json({error:'Authentication is temporarily unavailable.'},{status:503});
  try {
    const factors = await client.auth.mfa.listFactors();
    if (factors.error) throw new Error('Unable to load factors');
    if (parsed.data.action==='setup') {
      if (factors.data.totp.some(f=>f.status==='verified')) return NextResponse.json({error:'Google Authenticator is already linked to this Admin Gmail. Verify its 6-digit code.'},{status:409});
      for (const factor of factors.data.all.filter(f=>f.factor_type==='totp'&&f.status==='unverified')) {
        const removed = await client.auth.mfa.unenroll({factorId:factor.id});
        if (removed.error) throw removed.error;
      }
      const enrolled = await client.auth.mfa.enroll({factorType:'totp',friendlyName:`Needora Admin (${user.email})`});
      if (enrolled.error) throw enrolled.error;
      return NextResponse.json({factorId:enrolled.data.id,qrCode:enrolled.data.totp.qr_code,secret:enrolled.data.totp.secret,adminEmail:user.email},{headers:{'Cache-Control':'no-store'}});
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
      return NextResponse.json({recovered:true,redirectTo:'/admin',message:'Recovery code consumed. Sign in again and link a new Google Authenticator.'});
    }
    const input = parsed.data;
    const factor = factors.data.all.find(f=>f.factor_type==='totp'&&(!input.factorId || f.id===input.factorId));
    if (!factor) return NextResponse.json({error:'Link Google Authenticator first.'},{status:400});
    const verified = await client.auth.mfa.challengeAndVerify({factorId:factor.id,code:input.code});
    if (verified.error) return NextResponse.json({error:'Incorrect or expired Google Authenticator code.'},{status:401});
    const identity = await client.auth.getUser(verified.data.access_token);
    if (identity.error || identity.data.user?.id !== user.id || !isAdminMfaVerified(identity.data.user,verified.data.access_token)) {
      return NextResponse.json({error:'Unable to establish a verified AAL2 admin session.'},{status:403});
    }
    let recoveryCodes:string[]=[];
    await accountTransaction(user.id,async tx=>{
      const latest = await db.auth.admin.getUserById(user.id);
      if (latest.error || !latest.data.user) throw new Error('Unable to read account');
      const metadata=latest.data.user.app_metadata;
      const issuedAt = Date.parse(metadata.needora_admin_recovery?.issuedAt || '') || 0;
      if (!metadata.needora_admin_recovery?.hashes?.length || issuedAt <= Number(metadata.needora_admin_recovery_after || 0)) {
        recoveryCodes=Array.from({length:8},()=>randomBytes(12).toString('hex').match(/.{6}/g)!.join('-'));
        const result=await db.auth.admin.updateUserById(user.id,{app_metadata:{...metadata,needora_admin_recovery:{hashes:recoveryCodes.map(code=>digest(user.id,code)),issuedAt:new Date().toISOString()}}});
        if(result.error)throw result.error;
      }
      await tx.$executeRaw`INSERT INTO public.admin_audit_logs(admin_id,action_done,item_type,item_id,item_name,change_details) SELECT id,'ADMIN_MFA_VERIFIED','admin',user_id,'Google Authenticator verified','{}'::jsonb FROM public.admin_users WHERE user_id=${user.id}::uuid AND is_active`;
    });
    await saveSupabaseSession(verified.data, false);
    return NextResponse.json({verified:true,aal:'aal2',redirectTo:'/admin',recoveryCodes},{headers:{'Cache-Control':'no-store'}});
  } catch { return NextResponse.json({error:'Unable to complete Google Authenticator verification. Check the code and retry.'},{status:400}); }
}
