'use client';
import { cleanSlug } from '@/lib/urls';
import {useEffect,useMemo,useState} from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {useRouter} from 'next/navigation';
import {ArrowUpRight,Play,ShoppingBag} from 'lucide-react';

type ReelPreview = {id:string;title:string;merchantName:string;thumbnailUrl:string|null;videoUrl?:string|null;productId?:string|null;reelType:'shop'|'product'|'service'};
type ProductPreview = {id:string;slug?:string;name:string;price:number;availabilityStatus?:string};
const filters = ['All','Products','Services','Shops'] as const;
type ReelFilter = typeof filters[number];

export default function PublishedReels({products=[]}:{products?:Record<string,unknown>[]}){
 const router=useRouter();
 const[rows,setRows]=useState<ReelPreview[]>([]);
 const[filter,setFilter]=useState<ReelFilter>('All');
 const[addingId,setAddingId]=useState<string|null>(null);
 const[notice,setNotice]=useState('');
 const productById=useMemo(()=>{
  const mapped=new Map<string,ProductPreview>();
  for(const row of products){
   if(typeof row.id!=='string'||typeof row.name!=='string')continue;
   const price=typeof row.price==='number'?row.price:Number(row.price);
   if(!Number.isFinite(price)||price<0)continue;
   mapped.set(row.id,{
    id:row.id,
    slug:typeof row.slug==='string'?row.slug:undefined,
    name:row.name,
    price,
    availabilityStatus:typeof row.availabilityStatus==='string'?row.availabilityStatus:undefined,
   });
  }
  return mapped;
 },[products]);
 const visibleRows=rows.filter(row=>filter==='All'||row.reelType===filter.slice(0,-1).toLowerCase());
 useEffect(()=>{let active=true;const load=()=>{if(document.visibilityState!=='visible')return;void fetch('/api/videos?preview=1',{cache:'no-store'}).then(async response=>{if(!response.ok)throw new Error('Unavailable');return response.json();}).then(body=>{if(active)setRows(body.previewMode ? [] : body.data);}).catch(()=>{if(active)setRows([]);});};load();const timer=setInterval(load,300000);window.addEventListener('focus',load);window.addEventListener('storage',load);window.addEventListener('needora_portal_sync',load);return()=>{active=false;clearInterval(timer);window.removeEventListener('focus',load);window.removeEventListener('storage',load);window.removeEventListener('needora_portal_sync',load);};},[]);
 const addProduct=async(product:ProductPreview)=>{
  if(addingId)return;
  setAddingId(product.id);setNotice('');
  try{
   const response=await fetch('/api/cart',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'add',productId:product.id,quantity:1})});
   if(response.status===401){router.push(`/login?next=${encodeURIComponent('/products/'+cleanSlug(product.slug||product.id))}`);return;}
   const body=await response.json().catch(()=>null);
   if(!response.ok)throw new Error(body?.error||'Could not add this product to your bag.');
   setNotice(`${product.name} added to your bag.`);
   window.dispatchEvent(new Event('needora_cart_update'));
  }catch(error){setNotice(error instanceof Error?error.message:'Could not add this product to your bag.');}
  finally{setAddingId(null);}
 };
 if(!rows.length)return <p className="text-sm text-slate-500">Browse product previews and service demonstrations shared by local partners.</p>;
 return <div className="overflow-hidden">
  <div className="mb-4 flex flex-wrap gap-2" aria-label="Filter local reels">
   {filters.map(option=><button type="button" key={option} onClick={()=>setFilter(option)} aria-pressed={filter===option} className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${filter===option?'border-[#6f3f20] bg-[#6f3f20] text-white':'border-[#d9c6ae] bg-[#fffaf3] text-[#0C2422] hover:border-[#9b6236]'}`}>{option}</button>)}
  </div>
  {notice&&<p role="status" className="mb-3 text-sm text-[#6f3f20]">{notice}</p>}
  {!visibleRows.length?<p className="py-6 text-sm text-slate-500">No reels in this category just yet.</p>:
   <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 no-scrollbar">
    {visibleRows.map(row=>{
     const product=row.productId?productById.get(row.productId):undefined;
     const playableVideo=row.videoUrl&&/\.(mp4|webm|mov)(?:[?#]|$)/i.test(row.videoUrl)?row.videoUrl:null;
     return <article key={row.id} className="group min-w-[185px] snap-start overflow-hidden rounded-2xl border border-[#eadbc9] bg-[#fffaf3] shadow-sm sm:min-w-[210px]">
      <Link href={'/reels/'+row.id} aria-label={`Watch ${row.title} by ${row.merchantName}`} className="relative flex aspect-[3/4] items-center justify-center overflow-hidden bg-[#f7ecde]">
      {row.thumbnailUrl?<Image src={row.thumbnailUrl} alt="" fill unoptimized sizes="(max-width: 640px) 185px, 210px" className="object-cover transition-transform duration-300 motion-safe:group-hover:scale-105"/>:playableVideo&&<video src={playableVideo} muted autoPlay loop playsInline preload="none" className="absolute inset-0 h-full w-full object-cover"/>}
       <span className="relative rounded-full border border-white/70 bg-[#0C2422]/90 p-3 text-white shadow-lg"><Play size={18}/></span>
       <span className="absolute left-2 top-2 rounded-full bg-black/65 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-white">{row.reelType}</span>
      </Link>
      <div className="p-3">
       <p className="truncate text-[11px] text-[#8a715c]">{row.merchantName}</p>
       <h3 className="mt-1 line-clamp-2 min-h-10 text-sm font-semibold text-[#0C2422]">{product?.name||row.title}</h3>
       {product&&product.price>0?<div className="mt-3 flex items-center justify-between gap-2">
        <strong className="text-sm text-[#0C2422]">₹{product.price.toLocaleString('en-IN')}</strong>
        <button type="button" onClick={()=>void addProduct(product)} disabled={addingId===product.id||product.availabilityStatus==='out_of_stock'} className="inline-flex items-center gap-1 rounded-lg bg-[#21170f] px-2.5 py-2 text-[11px] font-semibold text-white hover:bg-[#6f3f20] disabled:opacity-50">
         <ShoppingBag size={13}/>{addingId===product.id?'Adding':'Add to bag'}
        </button>
       </div>:<Link href={'/reels/'+row.id} className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#744923]">Watch reel <ArrowUpRight size={14}/></Link>}
      </div>
     </article>;
    })}
   </div>
  }
 </div>;
}
