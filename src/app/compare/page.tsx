"use client";
import {useEffect,useState} from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
export default function ComparePage(){
  const[products,setProducts]=useState<Array<Record<string,any>>>([]);const[selected,setSelected]=useState<string[]>([]);const[error,setError]=useState('');const[query,setQuery]=useState('');
  useEffect(()=>{fetch('/api/discovery',{cache:'no-store'}).then(async response=>{const data=await response.json();if(!response.ok)throw new Error(data.error||'Unable to load products.');setProducts(data.products||[]);}).catch(error=>setError(error.message));},[]);
  return <div className="min-h-screen bg-slate-50"><Header/><main className="mx-auto max-w-6xl px-4 py-10"><h1 className="text-3xl font-bold">Compare local listings</h1><p className="my-4">Select up to four published listings to compare their current prices and stores.</p>{error&&<p role="alert" className="text-blue-700">{error}</p>}<label className="block">Find a product<input value={query} onChange={event=>setQuery(event.target.value)} className="ml-3 rounded-xl border px-4 py-2"/></label>
    <div className="my-6 flex flex-wrap gap-3">{products.filter(row=>row.name.toLowerCase().includes(query.toLowerCase())).map(row=><label key={row.id} className="rounded-xl border bg-white p-3 text-sm"><input type="checkbox" className="mr-2" checked={selected.includes(row.id)} disabled={!selected.includes(row.id)&&selected.length>=4} onChange={()=>setSelected(previous=>previous.includes(row.id)?previous.filter(id=>id!==row.id):[...previous,row.id])}/>{row.name} · {row.shopName}</label>)}</div>
    {!products.length&&!error&&<p>No published products available to compare.</p>}
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{products.filter(row=>selected.includes(row.id)).map(row=><article key={row.id} className="rounded-2xl border bg-white p-5"><h2 className="font-bold">{row.name}</h2><p className="my-3 text-xl">₹{Number(row.price).toLocaleString('en-IN')}</p><p>{row.shopName}</p><p className="text-sm">{row.shopCity}</p><p className="my-3 text-sm">{row.availabilityStatus==='available'?'Available':'Out of stock'}</p><Link href={'/products/'+row.id} className="underline">View listing</Link></article>)}</div>
  </main><Footer/></div>;
}
