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
  const [selectedImage, setSelectedImage] = useState(initialProduct.image || initialProduct.images?.[0] || '');
  const gallery: string[] = Array.isArray(product.images) && product.images.length
    ? product.images.filter(Boolean)
    : product.image ? [product.image] : [];
  return <div className="premium-site min-h-screen text-[#ecfdf5] flex flex-col"><Header /><main className="nd-perspective mx-auto max-w-5xl w-full flex-1 px-4 py-10"><div className="flex flex-wrap items-center gap-4 text-xs font-semibold"><Link href="/products" className="text-[#84d8ae] hover:text-[#ecfdf5] underline">← Back to All Products</Link>{(product.shopSlug||product.shopId)&&<Link href={'/businesses/'+(product.shopSlug||product.shopId)} className="text-[#34d399] hover:underline">← Back to {product.shopName || 'Store'}</Link>}</div>
    {error && <p role="alert" className="my-4 rounded-xl border border-rose-400/30 bg-rose-500/15 p-3 text-sm text-rose-200">{error}</p>}{notice && <p role="status" className="my-4 rounded-xl border border-emerald-400/35 bg-emerald-500/15 p-3 text-sm text-[#ecfdf5]">{notice} <Link href="/cart" className="font-semibold text-[#34d399] underline ml-1">Open your bag →</Link></p>}
    {product && <article className="nd-3d-surface mt-6 grid gap-8 rounded-3xl p-6 sm:p-8 md:grid-cols-2">
      <div className="space-y-3">
        {(selectedImage || gallery[0]) && <img src={selectedImage || gallery[0]} alt={product.name} className="w-full h-80 rounded-2xl border border-emerald-400/20 bg-[#051c14] object-cover" />}
        {gallery.length > 1 && <div className="flex flex-wrap gap-2">{gallery.map((imgUrl, idx) => <button key={idx} type="button" onClick={() => setSelectedImage(imgUrl)} className={`h-16 w-16 overflow-hidden rounded-xl border-2 cursor-pointer ${(selectedImage || gallery[0]) === imgUrl ? 'border-[#34d399]' : 'border-white/15'}`}><img src={imgUrl} alt={`${product.name} ${idx + 1}`} className="h-full w-full object-cover" /></button>)}</div>}
      </div>
      <div className="space-y-4">
        <span className="glass-badge inline-block rounded-full px-3 py-1 text-[11px] font-bold">{product.category}</span>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#ecfdf5]">{product.name}</h1>
        <div className="flex items-baseline gap-3"><p className="text-2xl font-bold text-[#34d399]">₹{Number(product.price).toLocaleString('en-IN')}</p>{product.originalPrice > product.price && <del className="text-sm text-[#84b39c]">₹{Number(product.originalPrice).toLocaleString('en-IN')}</del>}</div>
        <p className="text-sm leading-relaxed text-[#c8e7d7]">{product.description}</p>
        <div className="rounded-xl border border-emerald-400/20 bg-white/[0.04] p-3.5 text-xs space-y-1 backdrop-blur-md">
          <div><span className="text-[#9ecbb5]">Sold by: </span><Link href={'/businesses/' + (product.shopSlug||product.shopId)} className="font-bold text-[#34d399] underline">{product.shopName}</Link></div>
          <p className="text-[#9ecbb5]">{product.shopAddress}, {product.shopCity}</p>
        </div>
        <div className="flex flex-wrap gap-3 pt-2">
          <button type="button" aria-pressed={saved} onClick={()=>void toggleSaved()} className="rounded-xl border border-emerald-400/25 bg-white/[0.06] px-4 py-2.5 text-xs font-semibold text-[#ecfdf5] hover:bg-white/[0.12] cursor-pointer transition">{saved?'Saved to favourites':'Save favourite'}</button>
          <button disabled={adding||product.availabilityStatus !== 'available'} onClick={() => void add()} className="nd-3d-btn rounded-xl px-5 py-2.5 text-xs font-bold disabled:opacity-40 cursor-pointer">{adding?'Adding…':'Add to cart'}</button>
          <button onClick={() => setOpen(true)} className="rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-4 py-2.5 text-xs font-semibold text-[#d9fceb] hover:bg-emerald-500/25 cursor-pointer transition">Send Product Enquiry</button>
        </div>
      </div>
    </article>}
    {product && <ListingReviews kind="product" entityId={product.id}/> }
    {product && <BookingModal isOpen={open} onClose={() => setOpen(false)} businessId={product.shopId} businessName={product.shopName} category={product.category} serviceName={product.name} />}
  </main><Footer /></div>;
}
