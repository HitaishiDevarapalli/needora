"use client";
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {ArrowRight,ArrowUpRight,CheckCircle2,Eye,EyeOff,Loader2,MailCheck,ShieldCheck} from 'lucide-react';
import AuthShell from './AuthShell';
import {getSupabaseBrowserClient} from '@/lib/supabase/browser';
import {accountDestination,safeReturnPath} from '@/lib/auth/navigation';
import {clearCachedAccount} from '@/lib/storage';
import {isValidPersonName} from '@/lib/trValidation';
import {getPasswordRequirements,getPasswordStrength,isRegistrationEmailAllowed,isStrongPassword,PASSWORD_REQUIREMENTS} from '@/lib/auth/validation';
type Mode='login'|'signup'|'forgot';
export default function AuthForm({mode='login',adminOnly=false,embedded=false,onAuthenticated}:{mode?:Mode;adminOnly?:boolean;embedded?:boolean;onAuthenticated?:(session:any)=>void}){
 const[email,setEmail]=useState('');const[password,setPassword]=useState('');const[name,setName]=useState('');const[show,setShow]=useState(false);const[remember,setRemember]=useState(true);const[busy,setBusy]=useState(false);const[error,setError]=useState('');const[accountExists,setAccountExists]=useState(false);const[waiting,setWaiting]=useState(false);const[notice,setNotice]=useState('');
 const passwordRequirements=getPasswordRequirements(password);const passwordStrength=getPasswordStrength(password);
 const nameValid=isValidPersonName(name);const registrationEmailAllowed=isRegistrationEmailAllowed(email);
 useEffect(()=>{try{const params=new URLSearchParams(window.location.search);const q=params.get('email');if(q)setEmail(q);if(params.get('registered')==='1')setNotice('Account created! Please sign in with your email and password.');}catch{}},[]);
 const getLoginBoard=()=>{if(adminOnly)return 'admin' as const;try{const n=new URL(window.location.href).searchParams.get('next')||'';if(n.startsWith('/admin'))return 'admin' as const;if(n.startsWith('/retailer')||n.startsWith('/partner/retailer'))return 'retailer' as const;if(n.startsWith('/service-partner')||n.startsWith('/provider')||n.startsWith('/partner/service'))return 'service' as const;}catch{}return undefined;};
 const finish=(session:any,redirectTo?:string)=>{clearCachedAccount();window.dispatchEvent(new Event('needora_auth_update'));if(onAuthenticated){onAuthenticated(session);return;}const rawNext=new URL(window.location.href).searchParams.get('next');const next=rawNext&&rawNext!=='/'&&rawNext!=='/customer'&&rawNext!=='/profile'?rawNext:null;const resolvedFallback=redirectTo||accountDestination(session);window.location.assign(adminOnly?'/admin':safeReturnPath(next,resolvedFallback));};
 useEffect(()=>{
  if(!waiting||mode==='forgot')return;
  let disposed=false;
  const check=async()=>{try{const response=await fetch('/api/auth/session',{cache:'no-store'});const data=await response.json();if(!disposed&&data.authenticated&&data.session)finish(data.session);}catch{}};
  window.addEventListener('focus',check);return()=>{disposed=true;window.removeEventListener('focus',check);};
 },[waiting,mode]);
 const submit=async(event:React.FormEvent)=>{
  event.preventDefault();if(busy)return;
  if(mode==='signup'&&!waiting){
   if(!nameValid){setError('Use a name with letters, spaces, apostrophes, or hyphens only.');return;}
   if(!registrationEmailAllowed){setError('Use an email address without numbers.');return;}
   if(!isStrongPassword(password)){setError('Use at least 8 characters with uppercase and lowercase letters, a number, and a symbol.');return;}
  }
  setBusy(true);setError('');setAccountExists(false);setNotice('');
  try{
   if(mode==='forgot'){
    const client=getSupabaseBrowserClient();if(!client)throw new Error('Authentication is temporarily unavailable.');
    const result=await client.auth.resetPasswordForEmail(email.trim(),{redirectTo:window.location.origin+'/auth/callback?flow=recovery'});
    if(result.error)throw result.error;setWaiting(true);return;
   }
   const path=adminOnly?'/api/admin/auth':mode==='signup'&&!waiting?'/api/auth/register':'/api/auth/login';
   const response=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:email.trim().toLowerCase(),password,name:name.trim()||undefined,rememberMe:remember,loginBoard:getLoginBoard()})});
   const data=await response.json();
   if(data.mfaRequired){window.location.assign(data.redirectTo||(data.mfaEnrollRequired?'/admin/mfa/enroll':'/admin/mfa/verify'));return;}
   if(data.confirmationRequired){setWaiting(true);if(!response.ok)setError(data.error||'Please open the latest confirmation email.');return;}
   if(data.signupComplete){
    const rawNext=new URL(window.location.href).searchParams.get('next');
    const loginUrl='/login?registered=1&email='+encodeURIComponent(email.trim().toLowerCase())+(rawNext?'&next='+encodeURIComponent(rawNext):'');
    if(embedded){setNotice('Account created! Please sign in to continue.');return;}
    window.location.assign(loginUrl);
    return;
   }
   if(data.accountExists||response.status===409){setAccountExists(true);setError(data.error||`This user already exists with the email ${email.trim().toLowerCase()}. Please sign in instead.`);return;}
   if(!response.ok)throw new Error(data.error||'Unable to sign in. Please try again.');
   if(!data.authenticated||!data.session)throw new Error('Unable to finish signing in. Please try again.');
   finish(data.session,data.redirectTo);
  }catch(error){setError(error instanceof Error?error.message:'Unable to complete this request.');}finally{setBusy(false);}
 };
 const resend=async()=>{if(busy)return;setBusy(true);setError('');try{const response=await fetch('/api/auth/resend',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email})});const data=await response.json();if(!response.ok)throw new Error(data.error);setNotice('A fresh confirmation email has been requested. Use the newest link in your inbox.');}catch(error){setError(error instanceof Error?error.message:'Unable to resend confirmation.');}finally{setBusy(false);}};
 const content=<div className={'auth-form-inner'+(mode==='signup'?' auth-signup':'')}>
  <span className="eyebrow">{adminOnly?'THE NEEDORA WORKSPACE':mode==='signup'?'YOUR LOCAL CHAPTER STARTS HERE':mode==='forgot'?'LET’S GET YOU BACK IN':'WELCOME TO YOUR NEIGHBOURHOOD'}</span>
  <h1>{waiting?mode==='forgot'?'Check your inbox.':'One last step.':adminOnly?'Welcome back, team.':mode==='signup'?'Make yourself local.':mode==='forgot'?'Forgot your password?':'Good to see you again.'}</h1>
  <p className="auth-description">{waiting?<>{mode==='forgot'?'If there’s an account for this email, we’ve requested a secure password-reset link.':'Open the latest confirmation email to activate your account. Already confirmed? Continue below.'}<strong className="auth-email">{email}</strong></>:adminOnly?'Sign in to take care of your marketplace.':mode==='signup'?'One account for your favourite stores, trusted services, and everything nearby.':mode==='forgot'?'Enter your account email. We’ll send you a secure link to reset your password.':'Sign in for saved favourites, easy bookings, and a little more local.'}</p>
  {waiting&&<div className="auth-mail-illustration"><MailCheck size={38}/><span className="auth-mail-dot"><CheckCircle2 size={17}/></span></div>}
  {error&&<div role="alert" className="auth-alert error"><p>{error}</p>{accountExists&&<Link href={'/login?email='+encodeURIComponent(email.trim().toLowerCase())+(typeof window!=='undefined'&&new URLSearchParams(window.location.search).get('next')?'&next='+encodeURIComponent(new URLSearchParams(window.location.search).get('next')!):'')} className="mt-2 inline-flex items-center gap-1 font-bold underline text-[#062B2A]">Go to Sign in <ArrowRight size={14}/></Link>}</div>}{notice&&<div role="status" className="auth-alert success">{notice}</div>}
  {!(waiting&&mode==='forgot')&&<form onSubmit={submit} className="auth-fields">
   {mode==='signup'&&!waiting&&<label htmlFor="auth-name">Your name<input id="auth-name" required minLength={2} maxLength={100} autoComplete="name" value={name} onChange={event=>setName(event.target.value)} placeholder="How should we call you?" aria-invalid={Boolean(name)&&!nameValid} aria-describedby={name&&!nameValid?'auth-name-hint':undefined}/>{name&&!nameValid&&<span id="auth-name-hint" className="auth-field-error">Use letters, spaces, apostrophes, or hyphens only.</span>}</label>}
   {!waiting&&<label htmlFor="auth-email">Email address<input id="auth-email" type="email" required pattern={mode==='signup'?'[^0-9]*':undefined} title={mode==='signup'?'Use an email address without numbers.':undefined} autoComplete="username" value={email} onChange={event=>setEmail(event.target.value)} placeholder="you@example.com" aria-invalid={mode==='signup'&&Boolean(email)&&!registrationEmailAllowed} aria-describedby={mode==='signup'&&email&&!registrationEmailAllowed?'auth-email-hint':undefined}/>{mode==='signup'&&email&&!registrationEmailAllowed&&<span id="auth-email-hint" className="auth-field-error">Email addresses for new accounts cannot contain numbers.</span>}</label>}
   {mode!=='forgot'&&<label htmlFor="auth-password">{waiting?'Your password':'Password'}<span className="auth-password-field"><input id="auth-password" type={show?'text':'password'} required minLength={mode==='signup'?8:1} maxLength={128} autoComplete={mode==='signup'&&!waiting?'new-password':'current-password'} value={password} onChange={event=>setPassword(event.target.value)} placeholder={mode==='signup'?'Create a password, 8+ characters':'Enter your password'}/><button type="button" aria-label={show?'Hide password':'Show password'} onClick={()=>setShow(value=>!value)}>{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></span>{mode==='signup'&&!waiting&&<div className={`auth-password-strength strength-${passwordStrength}`} aria-live="polite"><div className="auth-strength-heading"><span>Password strength</span><strong>{password?passwordStrength[0].toUpperCase()+passwordStrength.slice(1):'Not entered'}</strong></div><div className="auth-strength-bars" aria-hidden="true">{(['weak','light','medium','strong'] as const).map((level,index)=><span key={level} className={password&&index<=(['weak','light','medium','strong'] as const).indexOf(passwordStrength)?'is-filled':''}/>)}</div><ul>{PASSWORD_REQUIREMENTS.map(({id,label})=><li key={id} className={passwordRequirements[id]?'is-met':''}><CheckCircle2 size={13} aria-hidden="true"/>{label}</li>)}</ul></div>}</label>}
   {mode==='login'&&!waiting&&<div className="auth-form-meta"><label><input type="checkbox" checked={remember} onChange={event=>setRemember(event.target.checked)}/> Keep me signed in</label><Link href="/auth/forgot-password">Forgot password?</Link></div>}
   <button disabled={busy} className="premium-button auth-submit">{busy?<><Loader2 size={18} className="animate-spin"/> Please wait</>:<>{waiting?'I’ve confirmed my email':mode==='signup'?'Create your account':mode==='forgot'?'Send recovery link':'Sign in'}<ArrowRight size={18}/></>}</button>
  </form>}
  {waiting?mode==='forgot'?<Link className="auth-text-link" href="/login">Back to sign in <ArrowRight size={15}/></Link>:<div className="auth-waiting-actions"><button disabled={busy} onClick={()=>void resend()}>Resend confirmation</button><button onClick={()=>{setWaiting(false);setError('');}}>Change email</button></div>:<p className="auth-switch">{mode==='signup'?'Already part of the neighbourhood?':mode==='forgot'?'Remember your password?':'New around here?'} <Link href={mode==='signup'||mode==='forgot'?'/login':'/signup'}>{mode==='signup'||mode==='forgot'?'Sign in':'Create an account'} <ArrowUpRight size={14}/></Link></p>}
  {mode==='signup'&&!waiting&&<p className="auth-legal">By creating an account, you agree to our <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>.</p>}
  <div className="auth-security"><ShieldCheck size={14}/> Protected with Supabase Auth</div>
 </div>;
 return embedded?content:<AuthShell admin={adminOnly} fullBleed={!adminOnly&&(mode==='login'||mode==='signup')}>{content}</AuthShell>;
}
