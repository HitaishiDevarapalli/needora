'use client';

import { useState } from 'react';
import Link from 'next/link';
import { categoryImage } from '@/lib/catalog/pictures';
import ServiceShelf from '../marketplace/ServiceShelf';
import { HOME_CATEGORIES } from './categories';
import styles from './Home.module.css';

/** Every category with its picture. The chosen one shows its reels and services below. */
export default function CategoryStreet({ listings }: { listings: Record<string, any>[] }) {
  const [chosen, setChosen] = useState(HOME_CATEGORIES[0]);
  return (
    <section className={styles.section} aria-labelledby="categories-title">
      <div className={styles.heading}>
        <h2 id="categories-title">Browse categories</h2>
        <Link href={chosen.href}>See all in {chosen.name}</Link>
      </div>
      <ul className={styles.tiles}>
        {HOME_CATEGORIES.map((category) => {
          const { kind, icon: Icon, name, short } = category;
          const image = categoryImage(name);
          return (
            <li key={kind}>
              <button type="button" aria-pressed={kind === chosen.kind} onClick={() => setChosen(category)}>
                {image ? <img src={image} alt="" loading="lazy" /> : <Icon size={26} strokeWidth={1.6} aria-hidden="true" />}
                <span>{short}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <ServiceShelf category={chosen.name} listings={listings} />
    </section>
  );
}
