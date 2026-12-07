"use client";
import {useEffect} from 'react';
import {X} from 'lucide-react';
import AuthForm from '@/components/auth/AuthForm';
interface Props{isOpen:boolean;mode:'login'|'signup';onClose:()=>void;onSuccess:(role:'customer'|'merchant')=>void}
export default function AuthModal({isOpen,mode,onClose}:Props){
 useEffect(()=>{if(!isOpen)return;const close=(event:KeyboardEvent)=>{if(event.key==='Escape')onClose();};const prior=document.body.style.overflow;document.body.style.overflow='hidden';window.addEventListener('keydown',close);return()=>{document.body.style.overflow=prior;window.removeEventListener('keydown',close);};},[isOpen,onClose]);
 if(!isOpen)return null;
 return <div className="premium-modal-backdrop" onClick={onClose}><section role="dialog" aria-modal="true" aria-label={mode==='login'?'Sign in':'Create an account'} className="premium-auth-modal" onClick={event=>event.stopPropagation()}><button aria-label="Close" className="premium-modal-close" onClick={onClose}><X size={20}/></button><AuthForm mode={mode} embedded/></section></div>;
}
