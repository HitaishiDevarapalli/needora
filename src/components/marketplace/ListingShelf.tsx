'use client';

import Link from 'next/link';
import {ArrowRight} from 'lucide-react';
import ListingCard,{type ListingKind} from './ListingCard';
import {type useMarketplace} from './useMarketplace';
import {Button,Empty,Loading} from '../ui/Controls';

export function ListingShelf({market,kind,title,city,ids}:{market:ReturnType<typeof useMarketplace>;kind:ListingKind;title:string;city?:string;ids?:string[]}) {
  const area=city?.split(',')[0].trim().toLowerCase();
  const rows=market.data[kind].filter(item=>!area||[item.city,item.shopCity,item.address,item.shopAddress,...(item.serviceAreas||[])].some(value=>String(value||'').toLowerCase().includes(area)));
  const items=ids?rows.filter(item=>ids.includes(item.id)).sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id)):rows;
  if(ids&&!items.length)return null;
  return <div>
    <div className="nd-heading"><h2>{title}</h2><Link href={'/'+kind}>View all {kind} <ArrowRight size={16}/></Link></div>
    {items.length?<div className="shelf-grid">{items.slice(0,4).map(item=><ListingCard key={item.id} kind={kind} item={item}/>)}</div>
    :market.loading?<Loading>Finding nearby {kind}…</Loading>
    :market.data.dbConnected===false?<Empty>Live {kind} connect directly when database credentials are configured. <Link href="/categories">Explore categories</Link></Empty>
    :market.error?<Empty>{market.error}<Button tone="soft" onClick={()=>void market.refresh()}>Try again</Button></Empty>
    :<Empty>No published {kind} found{area?' in '+city?.split(',')[0]:''}. <Link href={'/'+kind}>Explore all areas</Link></Empty>}
  </div>;
}
