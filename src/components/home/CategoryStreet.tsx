import Link from 'next/link';
import { ArrowRight, LayoutGrid } from 'lucide-react';
import { HOME_CATEGORIES, categoryArt } from './categories';
import styles from './Home.module.css';

export default function CategoryStreet() {
  return (
    <section className={styles.section} aria-labelledby="categories-title">
      <div className={styles.heading}>
        <h2 id="categories-title">Browse categories</h2>
        <Link href="/categories">View all</Link>
      </div>
      <ul className={styles.tiles}>
        {HOME_CATEGORIES.map((c) => (
          <li key={c.kind}>
            <Link href={c.href}>
              <img src={categoryArt(c.kind)} alt="" width={480} height={480} loading="lazy" />
              <span>{c.short}<ArrowRight size={16} aria-hidden="true" /></span>
            </Link>
          </li>
        ))}
        <li>
          <Link href="/categories" className={styles.allTile}>
            <LayoutGrid size={30} aria-hidden="true" />
            <span>All categories<ArrowRight size={16} aria-hidden="true" /></span>
          </Link>
        </li>
      </ul>
    </section>
  );
}
