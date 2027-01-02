'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Briefcase, Store, Wrench, Package } from 'lucide-react';
import { useCity } from './hooks';
import TypedHeadline from './TypedHeadline';
import LiquidCursor from './LiquidCursor';
import SearchConsole from './SearchConsole';
import styles from './Home.module.css';

const POPULAR = ['Daily needs', 'Restaurants', 'Hospitals', 'Flexi printing', 'Education', 'Electronics', 'Beauty parlour'];
const WAYS = [
  { href: '/shops', label: 'Find shops', icon: Store },
  { href: '/services', label: 'Find services', icon: Wrench },
  { href: '/jobs', label: 'Find jobs', icon: Briefcase },
  { href: '/products', label: 'Browse products', icon: Package },
];

export default function HomeHero({ headline, description }: { headline?: string; description?: string }) {
  const city = useCity();
  const [query, setQuery] = useState('');
  return (
    <section aria-labelledby="home-title">
      <div className={styles.band}>
        <LiquidCursor />
        <div className={styles.hero}>
          <TypedHeadline first={headline || 'Everything you need. Right around you.'} />
          <p className={styles.heroAbout}>{description || 'Find nearby shops, services and products, and contact them directly.'}</p>
          <SearchConsole city={city} query={query} onQuery={setQuery} />
          <nav className={styles.popular} aria-label="Popular searches">
            <span>Popular:</span>
            {POPULAR.map((term) => <Link key={term} href={`/search?q=${encodeURIComponent(term)}`}>{term}</Link>)}
          </nav>
        </div>
        <svg className={styles.wave} viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden="true"><path d="M0 34C190 4 400 14 640 40S1130 74 1440 26V81H0Z" /></svg>
      </div>
      <nav className={styles.ways} aria-label="Start here">
        {WAYS.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href}><Icon size={19} aria-hidden="true" /> {label} <ArrowRight size={16} aria-hidden="true" /></Link>
        ))}
      </nav>
    </section>
  );
}
