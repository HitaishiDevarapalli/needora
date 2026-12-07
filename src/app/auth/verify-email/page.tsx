"use client";
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {Loader2,MailCheck,ArrowRight,CheckCircle2} from 'lucide-react';
import AuthShell from '@/components/auth/AuthShell';
export default function VerifyEmailPage(){
 const[verified,setVerified]=useState(false);const[loading,setLoading]=useState(true);
 useEffect(()=>{fetch('/api/auth/session',{cache:'no-store'}).then(response=>response.json()).then(data=>setVerified(Boolean(data.authenticated&&data.session?.emailVerified))).catch(()=>setVerified(false)).finally(()=>setLoading(false));},[]);
 return <AuthShell><div className="auth-status-icon">{loading?<Loader2 className="animate-spin" size={28}/>:verified?<CheckCircle2 size={28}/>:<MailCheck size={28}/>}</div><span className="eyebrow">EMAIL CONFIRMATION</span><h1>{loading?'Checking your account.':verified?'Your email is confirmed.':'Check your inbox.'}</h1><p className="auth-description">{loading?'We are checking your secure sign-in session. This will only take a moment.':verified?'Your Needora account is connected and ready to explore.':'Open the newest confirmation link sent by Supabase. Once confirmed, sign in to your account. If you’ve already used the link, you can sign in directly.'}</p>{!loading&&<Link className="premium-button" href={verified?'/':'/login'}>{verified?'Explore your neighbourhood':'Continue to sign in'}<ArrowRight size={18}/></Link>}</AuthShell>;
}
