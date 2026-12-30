import { NextResponse } from 'next/server';
import type { Session } from '@supabase/supabase-js';
import { createSupabaseAuthClient } from '@/lib/supabase/server';
import { saveSupabaseSession } from '@/lib/supabase/session';
import { preapprovedAdmin, saveAdminGoogleProof, verifiedTokenClaims } from '@/lib/auth/admin-google';

export async function finishAdminGoogle(session: Session) {
  const auth = createSupabaseAuthClient();
  if (!auth || !session.provider_token) return NextResponse.json({error:'Google authentication is unavailable.'},{status:401});
  try {
    const verified = await auth.auth.getUser(session.access_token);
    const user = verified.data.user;
    if (verified.error || !user) return NextResponse.json({error:'Invalid Google identity.'},{status:401});
    const claims = verifiedTokenClaims(session.access_token);
    if (!claims.session_id || !claims.amr?.some(m => m.method==='oauth')) return NextResponse.json({error:'A fresh Google sign-in is required.'},{status:403});
    const validAfter=Number(user.app_metadata?.needora_admin_recovery_after||0);
    if(validAfter && !claims.amr.some(m=>m.method==='oauth'&&m.timestamp*1000>validAfter)) return NextResponse.json({error:'Sign in with Google again after recovery.'},{status:403});
    const google = await fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+session.provider_token},signal:AbortSignal.timeout(10000),cache:'no-store'});
    if (!google.ok) return NextResponse.json({error:'Google identity could not be verified. Sign in again.'},{status:401});
    const profile = await google.json();
    const identity = user.identities?.find(item=>item.provider==='google' && String(item.identity_data?.sub)===String(profile.sub));
    if (!profile.sub || !identity || profile.email_verified !== true || String(profile.email).toLowerCase()!==user.email?.toLowerCase()) return NextResponse.json({error:'Google identity does not match this account.'},{status:403});
    if (!await preapprovedAdmin(user)) return NextResponse.json({error:'This Google account is not pre-approved for Needora Admin.'},{status:403});
    await saveSupabaseSession(session, false, 'admin');
    await saveAdminGoogleProof(user.id,claims.session_id);
    const enrolled = user.factors?.some(f=>f.factor_type==='totp' && f.status==='verified');
    return NextResponse.json({authenticated:false,mfaRequired:true,enrollmentRequired:!enrolled,redirectTo:enrolled?'/admin/mfa/verify':'/admin/mfa/enroll'});
  } catch { return NextResponse.json({error:'Unable to verify Google sign-in. Please retry.'},{status:503}); }
}
