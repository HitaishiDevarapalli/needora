import Link from 'next/link';
import { HOME_CATEGORIES, categoryArt } from './categories';
import styles from './Home.module.css';

export default function CategoryStreet() {
  return (
    <section className={styles.section} aria-labelledby="categories-title">
      <div className={styles.heading}>
        <h2 id="categories-title">Walk down any street</h2>
        <Link href="/categories">All categories</Link>
      </div>
      <ul className={styles.street}>
        {HOME_CATEGORIES.map((c) => (
          <li key={c.kind}>
            <Link href={c.href} style={{ background: c.ground }}>
              <div>
                <h3>{c.name}</h3>
                <p>{c.detail}</p>
              </div>
              <img src={categoryArt(c.kind)} alt="" width={480} height={480} loading="lazy" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
