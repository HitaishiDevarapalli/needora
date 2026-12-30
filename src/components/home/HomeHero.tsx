'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, MapPin, Store, Wrench, Package } from 'lucide-react';
import { useCity } from './hooks';
import SearchConsole from './SearchConsole';
import styles from './Home.module.css';

const POPULAR = ['Electrician', 'Plumber', 'AC repair', 'Mobile shop', 'Salon', 'Home cleaning'];
const WAYS = [
  { href: '/shops', label: 'Find shops', icon: Store },
  { href: '/services', label: 'Find services', icon: Wrench },
  { href: '/products', label: 'Browse products', icon: Package },
];

export default function HomeHero({ headline, description }: { headline?: string; description?: string }) {
  const city = useCity();
  const [query, setQuery] = useState('');
  return (
    <section className={styles.hero} aria-labelledby="home-title">
      <button type="button" className={styles.heroPlace} aria-haspopup="dialog" onClick={() => window.dispatchEvent(new Event('needora_open_location'))}>
        <MapPin size={16} aria-hidden="true" /> Local discovery in <b>{city.split(',')[0]}</b>
      </button>
      <h1 id="home-title">
        {headline ? <span>{headline}</span> : <><span>Everything you need.</span> <span>Right around you.</span></>}
      </h1>
      <p className={styles.heroAbout}>{description || 'Find nearby shops, services and products, and contact them directly.'}</p>
      <SearchConsole city={city} query={query} onQuery={setQuery} />
      <nav className={styles.popular} aria-label="Popular searches">
        <span>Popular:</span>
        {POPULAR.map((term) => <Link key={term} href={`/search?q=${encodeURIComponent(term)}`}>{term}</Link>)}
      </nav>
      <nav className={styles.ways} aria-label="Start here">
        {WAYS.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href}><Icon size={19} aria-hidden="true" /> {label} <ArrowRight size={16} aria-hidden="true" /></Link>
        ))}
      </nav>
    </section>
  );
}
