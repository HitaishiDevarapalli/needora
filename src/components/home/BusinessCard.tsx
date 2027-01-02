'use client';

import GoldBadge from '@/components/GoldBadge';
import Stars from '@/components/Stars';
import Link from 'next/link';
import { BadgeCheck, MapPin, MessageCircle, Send, Star, Tag } from 'lucide-react';
import { LOCAL_ICON, matchCategory } from './categories';
import { whatsappHref } from './hooks';
import styles from './Home.module.css';

export interface Business {
  id: string;
  businessId: string;
  kind: 'shop' | 'service';
  name: string;
  category: string;
  place: string;
  href: string;
  image?: string;
  phone?: string;
  verified: boolean;
  sample: boolean;
  sponsored: boolean;
  /** Pays for the gold badge. */
  gold: boolean;
  badge?: unknown;
  rating: number | null;
  reviews: number;
  openState: { open: boolean; label: string } | null;
  offer?: string;
  distance: number | null;
  latitude?: number;
  longitude?: number;
  city?: string;
}

export default function BusinessCard({ item, onEnquire, disclose = false }: { item: Business; onEnquire: (item: Business) => void; disclose?: boolean }) {
  const CategoryIcon = matchCategory(item.category)?.icon || LOCAL_ICON;
  const whatsapp = item.sample ? null : whatsappHref(item.phone, `Hello ${item.name}, I found you on Needora.`);
  return (
    <article className={styles.business} data-kind={item.kind}>
      <Link href={item.href} className={styles.businessPhoto} tabIndex={-1} aria-hidden="true">
        {item.image ? <img src={item.image} alt="" loading="lazy" /> : <CategoryIcon className={styles.noPhoto} strokeWidth={1.3} />}
        {/* A service's photo ends in a curve. */}
        {item.kind === 'service' && <svg className={styles.businessCurve} viewBox="0 0 60 100" preserveAspectRatio="none"><path d="M6 -1C38 20 50 62 56 101H61V-1Z" /><path d="M6 -1C38 20 50 62 56 101" vectorEffect="non-scaling-stroke" /></svg>}
        {(disclose || item.sponsored) && <span className={styles.sponsored}>Sponsored</span>}
        {item.gold && !disclose && !item.sponsored && <span className={styles.featured}><Star size={15} fill="currentColor" aria-hidden="true" /> Featured</span>}
        {item.sample && <span className={styles.sample}>Sample</span>}
      </Link>
      <div className={styles.businessBody}>
        <h3>
          <Link href={item.href}>{item.name}</Link>
          {item.verified && <BadgeCheck size={18} aria-label="Verified business" />}
          {(item.badge === 'silver' || item.badge === 'diamond') && <GoldBadge level={item.badge} className="ml-1" />}
        </h3>
        <p className={styles.businessMeta}>
          {item.category}
          <span>
            <MapPin size={16} aria-hidden="true" /> {item.place}
            {item.distance !== null && `, ${item.distance < 10 ? item.distance.toFixed(1) : Math.round(item.distance)} km`}
          </span>
        </p>
        <p className={styles.businessFacts}>
          <Stars rating={item.rating || 0} count={item.reviews} />
          {item.openState && <span data-open={item.openState.open}>{item.openState.label}</span>}
        </p>
        {item.offer && (
          <p className={styles.offer}>
            <Tag size={14} aria-hidden="true" /> {item.offer}
          </p>
        )}
      </div>
      <div className={styles.businessActions}>
          <button type="button" onClick={() => onEnquire(item)}>
            <Send size={15} /> Enquire
          </button>
          {whatsapp && (
            <a href={whatsapp} target="_blank" rel="noreferrer">
              <MessageCircle size={15} /> WhatsApp
            </a>
          )}
          <Link href={item.href}>View</Link>
      </div>
    </article>
  );
}
