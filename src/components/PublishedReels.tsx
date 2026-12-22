'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {ArrowUpRight,Play} from 'lucide-react';
export default function PublishedReels(){
 const[rows,setRows]=useState<Array<{id:string;title:string;merchantName:string;thumbnailUrl:string}>>([]);
 useEffect(()=>{let active=true;const load=()=>{if(document.visibilityState!=='visible')return;void fetch('/api/videos?preview=1',{cache:'no-store'}).then(async response=>{if(!response.ok)throw new Error('Unavailable');return response.json();}).then(body=>{if(active)setRows(body.previewMode ? [] : body.data);}).catch(()=>{if(active)setRows([]);});};load();const timer=setInterval(load,30000);window.addEventListener('focus',load);window.addEventListener('storage',load);window.addEventListener('needora_portal_sync',load);return()=>{active=false;clearInterval(timer);window.removeEventListener('focus',load);window.removeEventListener('storage',load);window.removeEventListener('needora_portal_sync',load);};},[]);
 if(!rows.length)return <p className="text-sm text-slate-500">Browse product previews and service demonstrations shared by local partners.</p>;
 return <div><div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">{rows.map(row=><Link key={row.id} href={'/reels/'+row.id} className="group overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="relative flex aspect-[3/4] items-center justify-center overflow-hidden bg-[#E8EAEE]">{row.thumbnailUrl&&<img src={row.thumbnailUrl} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-105"/>}<span className="relative rounded-full bg-white/90 p-3 text-[#0B1830]"><Play size={18}/></span></div><div className="p-4"><h3 className="line-clamp-2 text-sm font-semibold">{row.title}</h3><p className="mt-2 truncate text-xs text-slate-500">{row.merchantName}</p></div></Link>)}</div></div>;
}
