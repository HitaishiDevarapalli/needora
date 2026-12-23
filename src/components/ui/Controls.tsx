'use client';

import { useEffect, useRef, type ComponentProps, type ReactNode } from 'react';
import { Loader2, X } from 'lucide-react';

export function Button({tone='primary',className='',type='button',...props}:ComponentProps<'button'> & {tone?:'primary'|'soft'|'outline'|'danger'}) {
  return <button type={type} className={'nd-button nd-'+tone+' '+className} {...props}/>;
}

export function Card({className='',...props}:ComponentProps<'section'>) {
  return <section className={'nd-card '+className} {...props}/>;
}

export function Input({className='',...props}:ComponentProps<'input'>) {
  return <input className={'nd-field '+className} {...props}/>;
}

export function Select({className='',...props}:ComponentProps<'select'>) {
  return <select className={'nd-field '+className} {...props}/>;
}

export function Loading({children}: {children:ReactNode}) {
  return <div role="status" className="nd-empty"><Loader2 size={18} className="animate-spin"/>{children}</div>;
}

export function Empty({children}: {children:ReactNode}) {
  return <div className="nd-empty">{children}</div>;
}

export function Notice({children,error=false}:{children:ReactNode;error?:boolean}) {
  return <p role={error?'alert':'status'} className="nd-notice">{children}</p>;
}

export function Modal({label,children,onClose,className='',modal=true}:{label:string;children:ReactNode;onClose:()=>void;className?:string;modal?:boolean}) {
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const dialog=ref.current!;
    if(modal)dialog.showModal();
    else dialog.show();
    return ()=>dialog.close();
  },[modal]);
  return <dialog aria-label={label} className={'nd-dialog '+className} ref={ref}
    onCancel={event=>{event.preventDefault();onClose()}}
    onClick={event=>{if(event.target===event.currentTarget) onClose()}}>
    <div><button className="nd-close" aria-label={'Close '+label} onClick={onClose}><X size={19}/></button>{children}</div>
  </dialog>;
}

export function openDora(query='') {
  window.dispatchEvent(new CustomEvent('needora_open_dora',{detail:{query}}));
}
