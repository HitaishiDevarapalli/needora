"use client";
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, MapPin, ShieldCheck, Sparkles } from 'lucide-react';
import NeedoraLogo from '@/components/NeedoraLogo';
import NeedoraAuthLogoAnimation from '@/components/auth/NeedoraAuthLogoAnimation';
export default function AuthShell({children,admin=false}:{children:React.ReactNode;admin?:boolean}) {
 return <main className="auth-page"><section className="auth-story"><div className="auth-story-content"><span className="eyebrow">{admin?'NEEDORA WORKSPACE':'YOUR NEIGHBOURHOOD, CONNECTED'}</span><h2>{admin?<>A little more local.<br/>A lot more possibility.</>:<>Good things.<br/>Great people.<br/><em>Closer to you.</em></>}</h2><p>{admin?'A considered workspace for the people building a better local marketplace.':'Discover the stores you’ll love and the people you can count on. All in your neighbourhood.'}</p><div className="auth-story-footer mt-6"><ShieldCheck size={16}/> One secure account. Every local possibility.</div></div><div className="auth-story-footer-animation"><NeedoraAuthLogoAnimation/></div><div className="auth-orbit" aria-hidden="true"/></section><section className="auth-form-side"><div className="auth-mobile-brand"><Link href="/"><NeedoraLogo/></Link></div><Link href="/" className="auth-back"><ArrowLeft size={16}/> Back to Needora</Link><div className="auth-form-content">{children}</div><div className="auth-bottom"><span><ShieldCheck size={14}/> Securely connected</span><Link href="/profile/help">Need help? <ArrowUpRight size={13}/></Link></div></section></main>;
}
