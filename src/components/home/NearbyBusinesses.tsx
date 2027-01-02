'use client';

import { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { List, Map as MapIcon } from 'lucide-react';
import ServiceIdeas from './ServiceIdeas';
import BusinessCard, { type Business } from './BusinessCard';
import styles from './Home.module.css';

const MapView = dynamic(() => import('../maps/GoogleMapsView'), { ssr: false, loading: () => <div className={`listing-skeleton ${styles.map}`} /> });

const FILTERS = [
  { id: 'all', label: 'All', test: () => true },
  { id: 'open', label: 'Open now', test: (b: Business) => Boolean(b.openState?.open) },
  { id: 'rated', label: 'Rated 4 and up', test: (b: Business) => (b.rating || 0) >= 4 },
  { id: 'offers', label: 'With offers', test: (b: Business) => Boolean(b.offer) },
];

const WORDS = {
  shop: { title: 'Shops', none: 'No shops listed yet', about: 'Approved shops will appear here as they join.', all: '/shops', join: '/partner/retailer' },
  service: { title: 'Local services', none: 'No services listed yet', about: 'Approved hospitals, parlours, tutors and more will appear here as they join.', all: '/services', join: '/partner/service' },
};

export default function NearbyBusinesses({ kind, items: everyone, city, coords, loading, error, onRetry, onEnquire }: {
  kind: Business['kind'];
  items: Business[];
  city: string;
  coords: { latitude: number; longitude: number } | null;
  loading: boolean;
  error: string;
  onRetry: () => void;
  onEnquire: (item: Business) => void;
}) {
  const words = WORDS[kind];
  const titleId = `nearby-${kind}`;
  const items = useMemo(() => everyone.filter((b) => b.kind === kind), [everyone, kind]);
  const [view, setView] = useState<'list' | 'map'>('list');
  const [filter, setFilter] = useState(FILTERS[0]);
  const area = city.split(',')[0].trim();
  const local = useMemo(() => items.filter((b) => `${b.city} ${b.place}`.toLowerCase().includes(area.toLowerCase())), [items, area]);
  const pool = local.length ? local : items;
  // Only offer filters that would return something.
  const filters = FILTERS.filter((f) => f.id === 'all' || pool.some(f.test));
  const chosen = filters.includes(filter) ? filter : FILTERS[0];
  const rows = pool.filter(chosen.test);
  const markers = rows
    .filter((b) => Number.isFinite(b.latitude) && Number.isFinite(b.longitude))
    .map((b) => ({ id: b.id, name: b.name, type: b.kind, category: b.category, city: b.place, latitude: b.latitude!, longitude: b.longitude!, distanceKm: b.distance ?? undefined, verified: b.verified, rating: b.rating ?? undefined, href: b.href }));

  return (
    <section className={styles.section} aria-labelledby={titleId}>
      <div className={styles.heading}>
        <div>
          <h2 id={titleId}>{local.length || !items.length ? `${words.title} in ${area}` : `${words.title} on Needora`}</h2>
          {!local.length && items.length > 0 && <p>Nothing is listed in {area} yet, so here is everyone we have.</p>}
        </div>
        {items.length > 0 && <div className={styles.segment} role="radiogroup" aria-label="View">
          <button type="button" role="radio" aria-checked={view === 'list'} onClick={() => setView('list')}><List size={16} /> List</button>
          <button type="button" role="radio" aria-checked={view === 'map'} onClick={() => setView('map')}><MapIcon size={16} /> Map</button>
        </div>}
      </div>
      {filters.length > 1 && (
        <div className={styles.filters} role="radiogroup" aria-label="Filter businesses">
          {filters.map((f) => (
            <button key={f.id} type="button" role="radio" aria-checked={chosen.id === f.id} onClick={() => setFilter(f)}>{f.label}</button>
          ))}
        </div>
      )}
      {loading && !items.length ? (
        <div data-kind={kind} className={styles.businessGrid} aria-busy="true" aria-label="Loading businesses">
          {[0, 1, 2, 3].map((n) => <div key={n} className="listing-skeleton" />)}
        </div>
      ) : error && !items.length ? (
        <div className={styles.empty} role="alert">
          <h3>We couldn’t load businesses</h3>
          <p>{error}</p>
          <button type="button" className="nd-button" onClick={onRetry}>Try again</button>
        </div>
      ) : !items.length && kind === 'service' ? (
        <>
          <div data-kind={kind} className={styles.businessGrid}><ServiceIdeas area={area} count={8} /></div>
          <Link className={styles.more} href={words.all}>View all {words.title.toLowerCase()}</Link>
        </>
      ) : !items.length ? (
        <div className={styles.empty}>
          <h3>{words.none}</h3>
          <p>{words.about}</p>
          <Link className="nd-button" href={words.join}>Be the first to list</Link>
        </div>
      ) : view === 'map' ? (
        markers.length ? (
          <MapView mode="directory" markers={markers} customerPosition={coords} heightClass={styles.map} />
        ) : (
          <div className={styles.empty}><h3>No map positions yet</h3><p>These businesses haven’t pinned their location. Switch to the list to see them.</p></div>
        )
      ) : (
        <>
          <div data-kind={kind} className={styles.businessGrid}>
            {rows.slice(0, 8).map((item) => <BusinessCard key={`${item.kind}-${item.id}`} item={item} onEnquire={onEnquire} />)}
            {kind === 'service' && chosen.id === 'all' && rows.length < 6 && <ServiceIdeas area={area} count={6 - rows.length} />}
          </div>
          <Link className={styles.more} href={words.all}>View all {words.title.toLowerCase()}</Link>
        </>
      )}
    </section>
  );
}
