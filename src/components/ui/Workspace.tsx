'use client';

import { useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import Link from 'next/link';
import { Bell, ChevronDown, ChevronRight, ExternalLink, LogOut, Menu, Settings, User, X } from 'lucide-react';
import NeedoraLogo from '../NeedoraLogo';
import { Input } from './Controls';

export type NavItem = {
  id:string;
  label:string;
  icon:ComponentType<{className?:string}>;
  href?:string;
  badgeCount?:number;
};
type Group={group:string;items:NavItem[]};
type Props={
  groups:Group[];
  active:string;
  role:string;
  name:string;
  title?:string;
  onChoose?:(id:string)=>void;
  profile?:()=>void;
  settings?:()=>void;
  notifications?:()=>void;
  unread?:number;
  onLogout?:()=>void;
  search?:string;
  onSearch?:(value:string)=>void;
  children:ReactNode;
};

function Sidebar({groups,role,active,onChoose,onLogout,search='',onSearch,close}:Omit<Props,'children'|'name'>&{close:()=>void}){
  const [expanded,setExpanded]=useState<Record<string,boolean>>({});
  const term=search.toLowerCase().trim();
  return <>
    <div className="ws-brand"><Link href="/"><NeedoraLogo/></Link><button className="ws-toggle" onClick={close} aria-label="Close navigation"><X/></button></div>
    <nav aria-label={role+' navigation'}>
      {onSearch&&<Input type="search" value={search} placeholder="Find a module" aria-label="Find a workspace module" onChange={e=>onSearch(e.target.value)}/>}
      {groups.map(({group,items})=>{
        const visible=items.filter(item=>(group+' '+item.label).toLowerCase().includes(term));
        if(!visible.length)return null;
        const open=!onSearch||!!term||(expanded[group]??(items.some(i=>i.id===active)||group==='Overview'||group==='User Management'));
        return <div key={group} className="ws-group">
          {onSearch?<button className="ws-label" onClick={()=>setExpanded(prev=>({...prev,[group]:!open}))} aria-expanded={open}>{group}<ChevronDown size={14}/></button>:<p className="ws-label">{group}</p>}
          {open&&visible.map(({id,icon:Icon,label,href,badgeCount})=>{
            const content=<><Icon className="ws-icon"/><span>{label}</span>{!!badgeCount&&<b>{badgeCount}</b>}</>;
            return href?<Link key={id} href={href} aria-current={active===id?'page':undefined} onClick={close}>{content}</Link>
              :<button key={id} aria-current={active===id?'page':undefined} onClick={()=>{onChoose?.(id);close()}}>{content}</button>;
          })}
        </div>;
      })}
    </nav>
    <div className="ws-bottom"><Link href="/"><ExternalLink size={17}/>Marketplace</Link>
      {onLogout?<button onClick={onLogout}><LogOut size={17}/>Sign out</button>:<Link href="/login"><User size={17}/>Sign in</Link>}
    </div>
  </>;
}

export default function Workspace(props:Props){
  const {role,active,groups,name,profile,settings,notifications,unread,onLogout,children}=props;
  const drawer=useRef<HTMLDialogElement>(null);
  const account=useRef<HTMLDetailsElement>(null);
  const [mobile,setMobile]=useState(false);
  const title=props.title||groups.flatMap(group=>group.items).find(item=>item.id===active)?.label||'Dashboard';
  useEffect(()=>{
    const media=window.matchMedia('(max-width: 960px)');
    const resize=()=>setMobile(media.matches);
    resize();
    const close=(e:Event)=>{
      if(account.current&&(!account.current.contains(e.target as Node)||(e as KeyboardEvent).key==='Escape'))account.current.open=false;
    };
    document.addEventListener('pointerdown',close);
    document.addEventListener('keydown',close);
    media.addEventListener('change',resize);
    return ()=>{
      document.removeEventListener('pointerdown',close);
      document.removeEventListener('keydown',close);
      media.removeEventListener('change',resize);
    };
  },[]);
  const side=<Sidebar {...props} close={()=>drawer.current?.close()}/>;
  return <div className="ws">
    {mobile?<dialog aria-label="Navigation" className="ws-sidebar" ref={drawer} onClick={e=>{if(e.target===drawer.current)drawer.current?.close()}}><div>{side}</div></dialog>
      :<aside className="ws-sidebar"><div>{side}</div></aside>}
    <div className="ws-frame">
      <header className="ws-header">
        <button className="ws-toggle" aria-label="Open navigation" onClick={()=>drawer.current?.showModal()}><Menu/></button>
        <div className="ws-title"><small>{role} <ChevronRight size={12}/> Workspace</small><h1>{title}</h1></div>
        {notifications&&<button className="ws-bell" onClick={notifications} aria-label="Open notifications"><Bell size={20}/>{!!unread&&<b>{unread}</b>}</button>}
        <details ref={account}>
          <summary aria-label="Account menu"><span>{(name||role)[0].toUpperCase()}</span><strong>{name||role}</strong><ChevronDown size={15}/></summary>
          <div className="account-menu" onClick={()=>{if(account.current)account.current.open=false}}>
            {profile&&<button onClick={profile}><User size={16}/>Profile</button>}
            {settings&&<button onClick={settings}><Settings size={16}/>Settings</button>}
            {onLogout?<button onClick={onLogout}><LogOut size={16}/>Sign out</button>:<Link href="/login">Sign in</Link>}
          </div>
        </details>
      </header>
      <main className="ws-main">{children}</main>
    </div>
  </div>;
}
