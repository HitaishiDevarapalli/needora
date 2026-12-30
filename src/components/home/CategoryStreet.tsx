import Link from 'next/link';
import { LayoutGrid } from 'lucide-react';
import { HOME_CATEGORIES } from './categories';
import styles from './Home.module.css';

export default function CategoryStreet() {
  return (
    <section className={styles.section} aria-labelledby="categories-title">
      <div className={styles.heading}>
        <h2 id="categories-title">Browse categories</h2>
        <Link href="/categories">View all</Link>
      </div>
      <ul className={styles.tiles}>
        {HOME_CATEGORIES.map(({ kind, icon: Icon, short, href }) => (
          <li key={kind}>
            <Link href={href}><Icon size={26} strokeWidth={1.6} aria-hidden="true" /><span>{short}</span></Link>
          </li>
        ))}
        <li>
          <Link href="/categories"><LayoutGrid size={26} strokeWidth={1.6} aria-hidden="true" /><span>All categories</span></Link>
        </li>
      </ul>
    </section>
  );
}
