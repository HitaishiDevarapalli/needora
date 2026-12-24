'use client';

import Link from 'next/link';
import { BadgeCheck, MapPin, MessageCircle, Send, Star, Tag } from 'lucide-react';
import { categoryArt, matchCategory } from './categories';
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
  const category = matchCategory(item.category) || matchCategory('local')!;
  const whatsapp = item.sample ? null : whatsappHref(item.phone, `Hello ${item.name}, I found you on Needora.`);
  return (
    <article className={styles.business}>
      <Link href={item.href} className={styles.businessPhoto} style={{ background: category.ground }} tabIndex={-1} aria-hidden="true">
        {item.image ? <img src={item.image} alt="" loading="lazy" /> : <img className={styles.artFallback} src={categoryArt(category.kind)} alt="" loading="lazy" />}
        {(disclose || item.sponsored) && <span className={styles.sponsored}>Sponsored</span>}
        {item.sample && <span className={styles.sample}>Sample</span>}
      </Link>
      <div className={styles.businessBody}>
        <h3>
          <Link href={item.href}>{item.name}</Link>
          {item.verified && <BadgeCheck size={18} aria-label="Verified business" />}
        </h3>
        <p className={styles.businessMeta}>
          {item.category}
          <span>
            <MapPin size={13} aria-hidden="true" /> {item.place}
            {item.distance !== null && `, ${item.distance < 10 ? item.distance.toFixed(1) : Math.round(item.distance)} km`}
          </span>
        </p>
        <p className={styles.businessFacts}>
          {item.rating ? (
            <span className={styles.rating}>
              <Star size={14} aria-hidden="true" /> {item.rating.toFixed(1)} <small>({item.reviews} {item.reviews === 1 ? 'review' : 'reviews'})</small>
            </span>
          ) : (
            <span>No reviews yet</span>
          )}
          {item.openState && <span data-open={item.openState.open}>{item.openState.label}</span>}
        </p>
        {item.offer && (
          <p className={styles.offer}>
            <Tag size={14} aria-hidden="true" /> {item.offer}
          </p>
        )}
        <div className={styles.cardActions}>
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
      </div>
    </article>
  );
}
