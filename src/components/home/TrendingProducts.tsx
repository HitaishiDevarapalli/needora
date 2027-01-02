'use client';

import GoldBadge from '@/components/GoldBadge';
import { cleanSlug } from '@/lib/urls';
import Link from 'next/link';
import { MessageCircle, Package, Send } from 'lucide-react';
import SaveHeart from '@/components/SaveHeart';
import { whatsappHref } from './hooks';
import type { EnquiryTarget } from './EnquiryDialog';
import styles from './Home.module.css';

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

export default function TrendingProducts({ products, onEnquire }: { products: Record<string, any>[]; onEnquire: (target: EnquiryTarget) => void }) {
  if (!products.length) return null;
  return (
    <section className={styles.section} aria-labelledby="products-title">
      <div className={styles.heading}>
        <div>
          <h2 id="products-title">Products from nearby shops</h2>
          <p>Newest first, at the shop’s own price.</p>
        </div>
        <Link href="/products">All products</Link>
      </div>
      <div className={styles.shelf}>
        {products.slice(0, 10).map((p) => {
          const href = `/products/${cleanSlug(p.slug || p.id)}`;
          const price = Number(p.price);
          const mrp = Number(p.originalPrice);
          const off = mrp > price && price > 0 ? Math.round((1 - price / mrp) * 100) : 0;
          const whatsapp = p.sample ? null : whatsappHref(p.shopPhone, `Hello ${p.shopName}, is "${p.name}" available? I found it on Needora.`);
          return (
            <article key={p.id} className={styles.product}>
              <Link href={href} className={styles.productPhoto} tabIndex={-1} aria-hidden="true">
                {p.image ? <img src={p.image} alt="" loading="lazy" /> : <Package className={styles.noPhoto} strokeWidth={1.3} />}
                {off > 0 && <span className={styles.off}>{off}% off</span>}
                {p.availabilityStatus !== 'available' && <span className="sold-out">Out of stock</span>}
                {p.sample && <span className={styles.sample}>Sample</span>}
              </Link>
              {!p.sample && <SaveHeart kind="product" id={p.id} name={p.name} />}
              <h3><Link href={href}>{p.name}</Link></h3>
              <p className={styles.productShop}>{p.shopName} {p.goldBadge && <GoldBadge level={p.goldBadge} className="ml-1" />}</p>
              <p className={styles.price}>
                {price > 0 ? rupees.format(price) : 'Ask for price'}
                {off > 0 && <s>{rupees.format(mrp)}</s>}
              </p>
              <p className={styles.stock} data-in={p.availabilityStatus === 'available'}>
                {p.availabilityStatus === 'available' ? 'In stock' : 'Out of stock'}
              </p>
              <div className={styles.cardActions}>
                <button type="button" disabled={!p.shopId} onClick={() => onEnquire({ businessId: p.shopId, businessName: p.shopName, about: p.name, sample: p.sample })}>
                  <Send size={15} /> Enquire
                </button>
                {whatsapp && <a href={whatsapp} target="_blank" rel="noreferrer" aria-label={`Ask about ${p.name} on WhatsApp`}><MessageCircle size={16} /></a>}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
