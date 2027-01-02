"use client";
import { percentOff } from '@/lib/offer';
import { cleanSlug } from '@/lib/urls';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ListingReviews from '@/components/ListingReviews';
import { useSaved } from '@/hooks/useSaved';
import styles from '@/components/Storefront.module.css';
import { Heart, MapPin, ShoppingBag, Store } from 'lucide-react';
export default function ProductDetails({initialProduct}:{initialProduct:Record<string,any>}) {
  const [product] = useState<Record<string,any>>(initialProduct);
  const [error, setError] = useState('');
  const [adding,setAdding]=useState(false);
  const [notice, setNotice] = useState('');
  // On a phone this line can be under the bottom tabs, so the page moves just enough to show it.
  const news = useRef<HTMLDivElement>(null);
  useEffect(() => { if (notice || error) news.current?.scrollIntoView({ block: 'nearest' }); }, [notice, error]);
  const [saved, toggleSaved] = useSaved('product', initialProduct.id);
  const add = async () => {
    if(adding)return;setAdding(true);setError('');
    try { const response = await fetch('/api/cart', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'add', productId: product!.id, quantity: 1 }) }); const data = await response.json(); if(response.status===401){window.location.assign('/login?next='+encodeURIComponent(window.location.pathname));return;}if (!response.ok) throw new Error(data.error || 'Unable to add product.'); setNotice('Added to cart.'); window.dispatchEvent(new Event('needora_cart_update')); }
    catch (error) { setError(error instanceof Error ? error.message : 'Unable to update cart.'); }finally{setAdding(false);}
  };
  const [selectedImage, setSelectedImage] = useState(initialProduct.image || initialProduct.images?.[0] || '');
  const gallery: string[] = Array.isArray(product.images) && product.images.length
    ? product.images.filter(Boolean)
    : product.image ? [product.image] : [];
  const shop = product.shopSlug || product.shopId;
  const current = selectedImage || gallery[0];
  const available = product.availabilityStatus === 'available';
  return (
    <div className="premium-site min-h-screen bg-white flex flex-col">
      <Header />
      <main className={styles.main}>
        <nav className={styles.crumbs} aria-label="Breadcrumb">
          <Link href="/">Home</Link><span aria-hidden="true">/</span>
          <Link href="/products">Products</Link><span aria-hidden="true">/</span>
          <span aria-current="page">{product.name}</span>
        </nav>
        <div className={styles.top} style={{ alignItems: 'start' }}>
          <div>
            {current
              ? <img src={current} alt={product.name} className={`${styles.photo} ${styles.square}`} />
              : <div className={`${styles.photo} ${styles.square}`} aria-hidden="true" />}
            {gallery.length > 1 && (
              <div className={styles.thumbs}>
                {gallery.map((url, index) => (
                  <button key={url + index} type="button" aria-pressed={current === url} aria-label={`Photo ${index + 1}`} onClick={() => setSelectedImage(url)}>
                    <img src={url} alt="" />
                  </button>
                ))}
              </div>
            )}
          </div>
          <div>
            <h1>{product.name}</h1>
            <p className={styles.kind}>{[product.brand, product.category].filter(Boolean).join(' · ')}</p>
            {Number(product.price) > 0 && (
              <p className={styles.bigPrice}>
                ₹{Number(product.price).toLocaleString('en-IN')}
                {product.originalPrice > product.price && <><del>₹{Number(product.originalPrice).toLocaleString('en-IN')}</del> <span className="text-base text-[#0B7268]">{percentOff(product.price, product.originalPrice)}% off</span></>}
              </p>
            )}
            {!available && <p className={styles.out}>Out of stock</p>}
            <div className={styles.actions}>
              <button type="button" disabled={adding || !available} onClick={() => void add()} className={`${styles.btn} ${styles.primary}`}>
                <ShoppingBag aria-hidden="true" /> {adding ? 'Adding…' : 'Add to cart'}
              </button>
              <button type="button" aria-pressed={saved} onClick={() => void toggleSaved()} className={styles.btn}>
                <Heart aria-hidden="true" fill={saved ? 'currentColor' : 'none'} /> {saved ? 'Saved' : 'Save'}
              </button>
            </div>
            <div ref={news} aria-live="polite" className="scroll-mb-40">
              {error && <p role="alert" className="mt-4 text-[15px] font-semibold text-[#B42318]">{error}</p>}
              {notice && !error && <p className="mt-4 text-[15px] text-[#095A54]">{notice} <Link href="/cart" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Open your cart</Link></p>}
            </div>
            <ul className={styles.facts}>
              {shop && <li><Store aria-hidden="true" /><Link href={'/shops/' + cleanSlug(shop)} className="font-semibold text-[#0B7268] hover:underline">{product.shopName || 'See the shop'}</Link></li>}
              {(product.shopAddress || product.shopCity) && <li><MapPin aria-hidden="true" />{product.shopAddress?.includes(product.shopCity) ? product.shopAddress : [product.shopAddress, product.shopCity].filter(Boolean).join(', ')}</li>}
            </ul>
          </div>
        </div>
        {product.description && <section className={styles.section}><h2>About this product</h2><p className={styles.text}>{product.description}</p></section>}
        <section className={styles.section}><ListingReviews kind="product" entityId={product.id} /></section>
      </main>
      <Footer />
    </div>
  );
}
