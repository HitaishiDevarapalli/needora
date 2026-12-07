"use client";
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {ArrowRight,ArrowUpRight,Eye,EyeOff,Loader2,Mail,MailCheck,ShieldCheck,CheckCircle2} from 'lucide-react';
import AuthShell from './AuthShell';
import {getSupabaseBrowserClient} from '@/lib/supabase/browser';
import {accountDestination,safeReturnPath} from '@/lib/auth/navigation';
import {clearCachedAccount} from '@/lib/storage';
type Mode='login'|'signup'|'forgot';
export default function AuthForm({mode='login',adminOnly=false,embedded=false,onAuthenticated}:{mode?:Mode;adminOnly?:boolean;embedded?:boolean;onAuthenticated?:(session:any)=>void}){
 const[email,setEmail]=useState('');const[password,setPassword]=useState('');const[name,setName]=useState('');const[show,setShow]=useState(false);const[remember,setRemember]=useState(true);const[busy,setBusy]=useState(false);const[error,setError]=useState('');const[waiting,setWaiting]=useState(false);const[notice,setNotice]=useState('');
 const finish=(session:any)=>{clearCachedAccount();window.dispatchEvent(new Event('needora_auth_update'));if(onAuthenticated){onAuthenticated(session);return;}const next=new URL(window.location.href).searchParams.get('next');window.location.assign(adminOnly?'/admin':safeReturnPath(next,accountDestination(session)));};
 useEffect(()=>{
  if(!waiting||mode==='forgot')return;
  let disposed=false;
  const check=async()=>{try{const response=await fetch('/api/auth/session',{cache:'no-store'});const data=await response.json();if(!disposed&&data.authenticated&&data.session)finish(data.session);}catch{}};
  window.addEventListener('focus',check);return()=>{disposed=true;window.removeEventListener('focus',check);};
 },[waiting,mode]);
 const submit=async(event:React.FormEvent)=>{
  event.preventDefault();if(busy)return;setBusy(true);setError('');setNotice('');
  try{
   if(mode==='forgot'){
    const client=getSupabaseBrowserClient();if(!client)throw new Error('Authentication is temporarily unavailable.');
    const result=await client.auth.resetPasswordForEmail(email.trim(),{redirectTo:window.location.origin+'/auth/callback?flow=recovery'});
    if(result.error)throw result.error;setWaiting(true);return;
   }
   const path=adminOnly?'/api/admin/auth':mode==='signup'&&!waiting?'/api/auth/register':'/api/auth/login';
   const response=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:email.trim().toLowerCase(),password,name:name.trim()||undefined,rememberMe:remember})});
   const data=await response.json();
   if(data.mfaRequired){window.location.assign('/auth/mfa-verify');return;}
   if(data.confirmationRequired){setWaiting(true);if(!response.ok)setError(data.error||'Please open the latest confirmation email.');return;}
   if(!response.ok)throw new Error(data.error||'Unable to sign in. Please try again.');
   if(!data.authenticated||!data.session)throw new Error('Unable to finish signing in. Please try again.');
   finish(data.session);
  }catch(error){setError(error instanceof Error?error.message:'Unable to complete this request.');}finally{setBusy(false);}
 };
 const resend=async()=>{if(busy)return;setBusy(true);setError('');try{const response=await fetch('/api/auth/resend',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email})});const data=await response.json();if(!response.ok)throw new Error(data.error);setNotice('A fresh confirmation email has been requested. Use the newest link in your inbox.');}catch(error){setError(error instanceof Error?error.message:'Unable to resend confirmation.');}finally{setBusy(false);}};
 const content=<div className="auth-form-inner">
  <span className="eyebrow">{adminOnly?'THE NEEDORA WORKSPACE':mode==='signup'?'YOUR LOCAL CHAPTER STARTS HERE':mode==='forgot'?'LET’S GET YOU BACK IN':'WELCOME TO YOUR NEIGHBOURHOOD'}</span>
  <h1>{waiting?mode==='forgot'?'Check your inbox.':'One last step.':adminOnly?'Welcome back, team.':mode==='signup'?'Make yourself local.':mode==='forgot'?'Forgot your password?':'Good to see you again.'}</h1>
  <p className="auth-description">{waiting?<>{mode==='forgot'?'If there’s an account for this email, we’ve requested a secure password-reset link.':'Open the latest confirmation email to activate your account. Already confirmed? Continue below.'}<strong className="auth-email">{email}</strong></>:adminOnly?'Sign in to take care of your marketplace.':mode==='signup'?'One account for your favourite stores, trusted services, and everything nearby.':mode==='forgot'?'Enter your account email. We’ll send you a secure link to reset your password.':'Sign in for saved favourites, easy bookings, and a little more local.'}</p>
  {waiting&&<div className="auth-mail-illustration"><MailCheck size={38}/><span className="auth-mail-dot"><CheckCircle2 size={17}/></span></div>}
  {error&&<div role="alert" className="auth-alert error">{error}</div>}{notice&&<div role="status" className="auth-alert success">{notice}</div>}
  {!(waiting&&mode==='forgot')&&<form onSubmit={submit} className="auth-fields">
   {mode==='signup'&&!waiting&&<label htmlFor="auth-name">Your name<input id="auth-name" required minLength={2} maxLength={100} autoComplete="name" value={name} onChange={event=>setName(event.target.value)} placeholder="How should we call you?"/></label>}
   {!waiting&&<label htmlFor="auth-email">Email address<input id="auth-email" type="email" required autoComplete="username" value={email} onChange={event=>setEmail(event.target.value)} placeholder="you@example.com"/></label>}
   {mode!=='forgot'&&<label htmlFor="auth-password">{waiting?'Your password':'Password'}<span className="auth-password-field"><input id="auth-password" type={show?'text':'password'} required minLength={mode==='signup'?8:1} autoComplete={mode==='signup'&&!waiting?'new-password':'current-password'} value={password} onChange={event=>setPassword(event.target.value)} placeholder={mode==='signup'?'Create a password, 8+ characters':'Enter your password'}/><button type="button" aria-label={show?'Hide password':'Show password'} onClick={()=>setShow(value=>!value)}>{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></span></label>}
   {mode==='login'&&!waiting&&<div className="auth-form-meta"><label><input type="checkbox" checked={remember} onChange={event=>setRemember(event.target.checked)}/> Keep me signed in</label><Link href="/auth/forgot-password">Forgot password?</Link></div>}
   <button disabled={busy} className="premium-button auth-submit">{busy?<><Loader2 size={18} className="animate-spin"/> Please wait</>:<>{waiting?'I’ve confirmed my email':mode==='signup'?'Create your account':mode==='forgot'?'Send recovery link':'Sign in'}<ArrowRight size={18}/></>}</button>
  </form>}
  {waiting?mode==='forgot'?<Link className="auth-text-link" href="/login">Back to sign in <ArrowRight size={15}/></Link>:<div className="auth-waiting-actions"><button disabled={busy} onClick={()=>void resend()}>Resend confirmation</button><button onClick={()=>{setWaiting(false);setError('');}}>Change email</button></div>:<p className="auth-switch">{mode==='signup'?'Already part of the neighbourhood?':mode==='forgot'?'Remember your password?':'New around here?'} <Link href={mode==='signup'||mode==='forgot'?'/login':'/signup'}>{mode==='signup'||mode==='forgot'?'Sign in':'Create an account'} <ArrowUpRight size={14}/></Link></p>}
  {mode==='signup'&&!waiting&&<p className="auth-legal">By creating an account, you agree to our <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>.</p>}
  {!waiting&&mode!=='forgot'&&<div className="mt-4 grid grid-cols-2 gap-2.5">
    <button
      type="button"
      disabled={busy}
      onClick={async()=>{
        setError('');
        const client=getSupabaseBrowserClient();
        if(!client){setError('Authentication is temporarily unavailable.');return;}
        const next=new URL(window.location.href).searchParams.get('next');
        const {error:oauthErr}=await client.auth.signInWithOAuth({
          provider:'google',
          options:{redirectTo:window.location.origin+'/auth/callback'+(next?'?next='+encodeURIComponent(next):'')},
        });
        if(oauthErr){
          const msg=(oauthErr.message||'').toLowerCase();
          setError(
            msg.includes('not enabled')||msg.includes('unsupported provider')
              ? 'Google sign-in is not enabled in Supabase Auth yet (enable Google under Authentication → Providers in Supabase Dashboard, or use Email & Password above).'
              : oauthErr.message
          );
        }
      }}
      className="rounded-lg border border-[#dde1d4] bg-[#fffefb] px-3 py-2.5 text-xs font-semibold text-[#182b2a] hover:bg-[#edf0e8] cursor-pointer"
    >
      Continue with Google
    </button>
    <Link
      href="/auth/phone"
      className="inline-flex items-center justify-center rounded-lg border border-[#dde1d4] bg-[#f5f4ec] px-3 py-2.5 text-xs font-semibold text-[#182b2a] hover:bg-[#edf0e8]"
    >
      Mobile OTP Login
    </Link>
  </div>}
  <div className="auth-security"><ShieldCheck size={14}/> Protected with Supabase Auth</div>
 </div>;
 return embedded?content:<AuthShell admin={adminOnly}>{content}</AuthShell>;
}
