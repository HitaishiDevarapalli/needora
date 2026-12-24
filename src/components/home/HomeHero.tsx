'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { BuildingKind } from './three/neighbourhoodKit';
import { HOME_CATEGORIES, matchCategory } from './categories';
import { useCan3d, useCity, useOnScreen, useReducedMotion, useWide } from './hooks';
import SearchConsole from './SearchConsole';
import styles from './Home.module.css';

const HeroScene = dynamic(() => import('./three/HeroScene'), { ssr: false });
const TOUR: BuildingKind[] = ['food', 'health', 'home', 'electronics', 'education', 'shopping', 'auto', 'beauty'];

export default function HomeHero({ counts, headline, description }: { counts: Partial<Record<BuildingKind, number>>; headline?: string; description?: string }) {
  const city = useCity();
  const reduced = useReducedMotion();
  const wide = useWide();
  const can3d = useCan3d();
  const { ref, visible } = useOnScreen<HTMLElement>();
  const label = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<BuildingKind>('food');
  const [touched, setTouched] = useState(false);
  const [query, setQuery] = useState('');
  const [ready, setReady] = useState(false);

  // Until someone interacts, the pin quietly visits a few neighbours.
  useEffect(() => {
    if (touched || reduced || !visible || !ready) return;
    const timer = setInterval(() => setActive((kind) => TOUR[(TOUR.indexOf(kind) + 1) % TOUR.length]), 4200);
    return () => clearInterval(timer);
  }, [touched, reduced, visible, ready]);

  const select = useCallback((kind: BuildingKind) => {
    setTouched(true);
    setActive(kind);
  }, []);
  const search = (value: string) => {
    setQuery(value);
    const match = matchCategory(value);
    if (match) select(match.kind);
  };

  const current = HOME_CATEGORIES.find((c) => c.kind === active)!;
  const count = counts[active] || 0;
  return (
    <section ref={ref} className={styles.hero} aria-labelledby="home-title">
      <div className={styles.stage} aria-hidden="true">
        {can3d === false && (
          <picture>
            <source media="(min-width: 1000px)" srcSet="/images/categories/hero-wide.webp" />
            <img src="/images/categories/hero-phone.webp" alt="" />
          </picture>
        )}
        {can3d && (
          <HeroScene active={active} onSelect={select} labelRef={label} still={reduced} wide={wide} paused={!visible} onReady={() => setReady(true)} />
        )}
        <div ref={label} className={styles.pinLabel}>
          <Link href={current.href} tabIndex={-1}>
            <strong>{current.short}</strong>
            <span>{count ? `${count} listed` : 'Browse'}</span>
            <ArrowUpRight size={14} />
          </Link>
        </div>
      </div>
      <div className={styles.heroCopy}>
        <h1 id="home-title">
          {headline ? <span>{headline}</span> : <><span>Everything You Need.</span> <span>Right Around You.</span></>}
        </h1>
        <p>
          {description || 'Discover trusted local businesses, explore products, find services and connect with opportunities — all through one intelligent platform.'}
        </p>
        <SearchConsole city={city} query={query} onQuery={search} />
      </div>
      <nav className={styles.rail} aria-label="Find a category on the hill">
        {HOME_CATEGORIES.map((c) => (
          <Link
            key={c.kind}
            href={c.href}
            data-active={c.kind === active || undefined}
            onPointerEnter={(event) => event.pointerType === 'mouse' && select(c.kind)}
            onFocus={() => select(c.kind)}
          >
            {c.short}
          </Link>
        ))}
      </nav>
    </section>
  );
}
