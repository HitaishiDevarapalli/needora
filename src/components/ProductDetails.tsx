"use client";
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ListingReviews from '@/components/ListingReviews';
import BookingModal from '@/components/BookingModal';
export default function ProductDetails({initialProduct}:{initialProduct:Record<string,any>}) {
  const [product] = useState<Record<string,any>>(initialProduct);
  const [error, setError] = useState('');
  const [adding,setAdding]=useState(false);
  const [notice, setNotice] = useState('');
  const[saved,setSaved]=useState(false);
  useEffect(()=>{fetch('/api/account/saved',{cache:'no-store'}).then(response=>response.ok?response.json():null).then(data=>{if(data)setSaved(data.savedProducts?.includes(initialProduct.id));}).catch(()=>{});},[initialProduct.id]);
  const toggleSaved=async()=>{try{const response=await fetch('/api/account/saved',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'save',entityType:'product',entityId:product.id,value:!saved})});const data=await response.json();if(response.status===401){window.location.assign('/login?next='+encodeURIComponent(window.location.pathname));return;}if(!response.ok)throw new Error(data.error);setSaved(value=>!value);}catch(error){setError(error instanceof Error?error.message:'Unable to save favourite.');}};
  const [open, setOpen] = useState(false);
  const add = async () => {
    if(adding)return;setAdding(true);setError('');
    try { const response = await fetch('/api/cart', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'add', productId: product!.id, quantity: 1 }) }); const data = await response.json(); if(response.status===401){window.location.assign('/login?next='+encodeURIComponent(window.location.pathname));return;}if (!response.ok) throw new Error(data.error || 'Unable to add product.'); setNotice('Added to cart.'); window.dispatchEvent(new Event('needora_cart_update')); }
    catch (error) { setError(error instanceof Error ? error.message : 'Unable to update cart.'); }finally{setAdding(false);}
  };
  return <div className="min-h-screen bg-slate-50"><Header /><main className="mx-auto max-w-5xl px-4 py-10"><Link href="/products" className="underline">All products</Link>
    {error && <p role="alert" className="my-4 text-red-700">{error}</p>}{notice && <p role="status" className="my-4">{notice} <Link href="/cart" className="underline">Open your bag</Link></p>}
    {product && <article className="mt-6 grid gap-8 rounded-2xl border bg-white p-6 md:grid-cols-2">{product.image && <img src={product.image} alt={product.name} className="w-full rounded-xl object-contain" />}<div><h1 className="text-3xl font-bold">{product.name}</h1><p className="mt-2 text-xl">₹{Number(product.price).toLocaleString('en-IN')}</p><p className="my-4">{product.description}</p><Link href={'/businesses/' + (product.shopSlug||product.shopId)} className="underline">{product.shopName}</Link><p className="my-3 text-sm">{product.shopAddress}, {product.shopCity}</p><div className="flex flex-wrap gap-3"><button type="button" aria-pressed={saved} onClick={()=>void toggleSaved()} className="rounded-xl border px-4 py-2">{saved?'Saved to favourites':'Save favourite'}</button><button disabled={adding||product.availabilityStatus !== 'available'} onClick={() => void add()} className="rounded-xl bg-orange-600 px-4 py-2 text-white disabled:opacity-40">{adding?'Adding…':'Add to cart'}</button><button onClick={() => setOpen(true)} className="rounded-xl border px-4 py-2">Enquire</button></div></div></article>}
    {product && <ListingReviews kind="product" entityId={product.id}/> }
    {product && <BookingModal isOpen={open} onClose={() => setOpen(false)} businessId={product.shopId} businessName={product.shopName} category={product.category} serviceName={product.name} />}
  </main><Footer /></div>;
}
