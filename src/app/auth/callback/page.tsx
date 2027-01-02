"use client";
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {CheckCircle2,Loader2,ArrowRight,Link2Off} from 'lucide-react';
import AuthShell from '@/components/auth/AuthShell';
import {getSupabaseBrowserClient} from '@/lib/supabase/browser';
import {safeReturnPath} from '@/lib/auth/navigation';
export default function AuthCallbackPage(){
 const[error,setError]=useState('');const[complete,setComplete]=useState(false);const started=useRef(false);
 useEffect(()=>{if(started.current)return;started.current=true;
  void(async()=>{
   try{
    const url=new URL(window.location.href);const hash=new URLSearchParams(url.hash.slice(1));
    const idToken=hash.get('id_token');
    if(sessionStorage.getItem('needora_google_pending')&&(hash.get('error')||url.searchParams.get('error'))){sessionStorage.removeItem('needora_google_pending');throw new Error('Google sign-in was cancelled. You can try again.');}
    const failure=url.searchParams.get('error_description')||hash.get('error_description');if(failure)throw new Error('This email link has expired or has already been used. Sign in if you already confirmed, or request a new link.');
    const client=getSupabaseBrowserClient();if(!client)throw new Error('Authentication is temporarily unavailable.');
    const type=hash.get('type')||url.searchParams.get('type')||url.searchParams.get('flow');
    let result;
    if(url.searchParams.has('token_hash')){
      const allowed=['signup','invite','recovery','magiclink','email','email_change'] as const;
      if(!allowed.some(value=>value===type))throw new Error('This email link is invalid. Please request a new link.');
      result=await client.auth.verifyOtp({token_hash:url.searchParams.get('token_hash')!,type:type as typeof allowed[number]});
    }else if(idToken||url.searchParams.has('code')){
      if(idToken&&!sessionStorage.getItem('needora_google_pending'))throw new Error('Please start Google sign-in again.');
      const googlePending=sessionStorage.getItem('needora_google_pending');
      if(googlePending){
        sessionStorage.removeItem('needora_google_pending');
        const gRes=await fetch('/api/auth/google',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'finish',...(idToken?{idToken}:{code:url.searchParams.get('code')})})});
        const gData=await gRes.json();
        window.history.replaceState(null,'','/auth/callback');
        if(!gRes.ok)throw new Error(gData.error||'Unable to complete Google sign-in.');
        setComplete(true);
        window.location.replace(gData.redirectTo||'/customer');
        return;
      }
      result=await client.auth.exchangeCodeForSession(url.searchParams.get('code')!);
    }
    else if(hash.get('access_token')&&hash.get('refresh_token'))result=await client.auth.setSession({access_token:hash.get('access_token')!,refresh_token:hash.get('refresh_token')!});
    else result=await client.auth.getSession();
    if(result.error)throw new Error('We couldn’t complete this email link. It may have expired or already been used. Sign in or request a fresh link.');
    const session=result.data.session;if(!session)throw new Error('No sign-in session was found. Open the latest confirmation email, or sign in if you have already confirmed.');
    const response=await fetch('/api/auth/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({accessToken:session.access_token,refreshToken:session.refresh_token})});
    const data=await response.json();if(!response.ok)throw new Error(data.error||'Unable to finish signing you in.');
    window.history.replaceState(null,'','/auth/callback');
    if(data.mfaRequired){const next=type==='recovery'||type==='invite'?'/auth/reset-password':safeReturnPath(url.searchParams.get('next'),'/');window.location.replace('/auth/mfa-verify?next='+encodeURIComponent(next));return;}
    if(!data.authenticated||!data.session)throw new Error('Unable to establish your account session.');
    setComplete(true);
    const destination=type==='recovery'||type==='invite'?'/auth/reset-password':safeReturnPath(url.searchParams.get('next'),data.redirectTo||'/');
    window.location.replace(destination);
   }catch(error){window.history.replaceState(null,'','/auth/callback');setError(error instanceof Error?error.message:'Unable to confirm your account.');}
  })();
 },[]);
 return <AuthShell><div className={'auth-status-icon '+(error?'error':'')}>{error?<Link2Off size={28}/>:complete?<CheckCircle2 size={28}/>:<Loader2 size={28} className="animate-spin"/>}</div><span className="eyebrow">SECURE ACCOUNT ACCESS</span><h1>{error?'Let’s get you back in.':complete?'You’re all set.':'Finishing your sign-in.'}</h1><p className="auth-description">{error||'We’re confirming your email and securely connecting your Needora account. You’ll continue automatically.'}</p>{error&&<div className="auth-actions"><Link className="premium-button" href="/login">Continue to sign in <ArrowRight size={17}/></Link><Link className="auth-text-link" href="/auth/forgot-password">Request a new recovery link</Link></div>}</AuthShell>;
}
