'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Play } from 'lucide-react';
import { withHouseReels } from '@/lib/catalog/needoraReels';
import { serviceImage } from '@/lib/catalog/pictures';
import { sameCategory, subcategoriesOf, subcategorySlug } from '@/lib/catalog/subcategories';
import { useSubcategories } from '@/hooks/useSubcategories';
import type { StoredVideo } from '@/lib/storage';
import { useReducedMotion } from '../home/hooks';
import ClipCover from '../reels/ClipCover';
import ReelViewer from '../reels/ReelViewer';
import { isClip } from '../reels/reels';
import { SubcategoryIcon } from './SubcategoryRow';
import styles from './ServiceShelf.module.css';

type Reel = StoredVideo & { reelType?: string };
// Asked for once, however often another category is chosen.
let asked: Promise<Reel[]> | undefined;
const allReels = () => (asked ??= fetch('/api/videos', { cache: 'no-store' }).then((response) => (response.ok ? response.json() : null)).then((body) => (body && !body.previewMode ? body.data || [] : [])).catch(() => { asked = undefined; return []; }));

/** A category to slide through: reels from its businesses, then each of its services with a picture. */
export default function ServiceShelf({ category, listings }: { category: string; listings: Record<string, any>[] }) {
  const row = useRef<HTMLUListElement>(null);
  const [all, setAll] = useState<Reel[]>([]);
  const [open, setOpen] = useState('');
  const [ends, setEnds] = useState({ start: true, end: true });
  const { saved } = useSubcategories();
  const still = useReducedMotion();
  useEffect(() => { let live = true; void allReels().then((list) => live && setAll(list)); return () => { live = false; }; }, []);
  const reels = useMemo(() => withHouseReels(all).filter((reel) => sameCategory(category, reel.category || '')), [all, category]);
  const services = useMemo(() => subcategoriesOf(category, saved), [category, saved]);

  useEffect(() => { if (row.current) row.current.scrollLeft = 0; }, [category]);
  useEffect(() => {
    const box = row.current;
    if (!box) return;
    const look = () => setEnds({ start: box.scrollLeft < 8, end: box.scrollLeft + box.clientWidth > box.scrollWidth - 8 });
    look();
    box.addEventListener('scroll', look, { passive: true });
    window.addEventListener('resize', look);
    return () => { box.removeEventListener('scroll', look); window.removeEventListener('resize', look); };
  }, [reels, services]);
  const slide = (way: number) => row.current?.scrollBy({ left: way * row.current.clientWidth * 0.8, behavior: still ? 'auto' : 'smooth' });

  if (!services.length && !reels.length) return null;
  return (
    <div className={styles.shelf} role="group" aria-label={`${category}: reels and services`}>
      <ul ref={row}>
        {reels.map((reel) => (
          <li key={reel.id}>
            <button type="button" onClick={() => setOpen(reel.id)} aria-label={`Watch ${reel.title}`}>
              <span className={styles.photo}>
                {reel.thumbnailUrl || !isClip(reel.videoUrl) ? <img src={reel.thumbnailUrl || reel.videoUrl} alt="" loading="lazy" /> : <ClipCover src={reel.videoUrl} />}
                {isClip(reel.videoUrl) && <Play aria-hidden="true" />}
              </span>
              <b>{reel.title}</b><small>{reel.merchantName}</small>
            </button>
          </li>
        ))}
        {services.map((service) => {
          const { src } = serviceImage(category, service, listings);
          return (
            <li key={service.slug}>
              <Link href={`/categories/${subcategorySlug(category)}/${service.slug}`}>
                <span className={styles.photo}>{src ? <img src={src} alt="" loading="lazy" /> : <SubcategoryIcon name={service.icon} />}</span>
                <b>{service.name}</b>
              </Link>
            </li>
          );
        })}
      </ul>
      {!(ends.start && ends.end) && (
        <div className={styles.arrows}>
          <button type="button" aria-label="Back" disabled={ends.start} onClick={() => slide(-1)}><ChevronLeft /></button>
          <button type="button" aria-label="Next" disabled={ends.end} onClick={() => slide(1)}><ChevronRight /></button>
        </div>
      )}
      {open && <ReelViewer reels={reels} startId={open} onClose={() => setOpen('')} />}
    </div>
  );
}
