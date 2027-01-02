'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { serviceImage } from '@/lib/catalog/pictures';
import { sameCategory, subcategoriesOf, subcategorySlug } from '@/lib/catalog/subcategories';
import { useSubcategories } from '@/hooks/useSubcategories';
import { useReducedMotion } from '../home/hooks';
import { SubcategoryIcon } from './SubcategoryRow';
import styles from './ServiceShelf.module.css';

/** A category to slide through: each of its services with a picture. */
export default function ServiceShelf({ category, listings }: { category: string; listings: Record<string, any>[] }) {
  const row = useRef<HTMLUListElement>(null);
  const [ends, setEnds] = useState({ start: true, end: true });
  const { saved } = useSubcategories();
  const still = useReducedMotion();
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
  }, [services]);
  const slide = (way: number) => row.current?.scrollBy({ left: way * row.current.clientWidth * 0.8, behavior: still ? 'auto' : 'smooth' });

  if (!services.length) return null;
  return (
    <div className={styles.shelf} role="group" aria-label={`Services in ${category}`}>
      <ul ref={row}>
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
    </div>
  );
}
