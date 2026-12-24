'use client';

import { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { Mic, Sparkles } from 'lucide-react';
import { extractQueryConstraints } from '@/lib/dora/intelligence';
import { openDora } from '../ui/Controls';
import { matchCategory } from './categories';
import { useCan3d, useOnScreen, useReducedMotion } from './hooks';
import styles from './Home.module.css';

const DoraScene = dynamic(() => import('./three/DoraScene'), { ssr: false });

const EXAMPLES = [
  { lang: 'en', label: 'English', text: 'AC repair under ₹500 near Benz Circle today' },
  { lang: 'te', label: 'తెలుగు', text: 'నిడమానూరు దగ్గర ₹500 లోపు ఏసీ రిపేర్' },
  { lang: 'hi', label: 'हिंदी', text: 'विजयवाड़ा में भरोसेमंद बिजली मिस्त्री' },
];
const KIND = { all: 'Anything nearby', shops: 'A shop', products: 'A product', services: 'A service' } as const;

export default function MeetDora({ city }: { city: string }) {
  const [text, setText] = useState(EXAMPLES[0].text);
  const [beat, setBeat] = useState('0');
  const reduced = useReducedMotion();
  const can3d = useCan3d();
  const { ref, visible, seen } = useOnScreen<HTMLDivElement>('240px');

  // The same parser Dora's server uses, running on whatever is in the box.
  const understood = useMemo(() => {
    const c = extractQueryConstraints(text);
    const place = (c.cityHint || '').toLowerCase().split(' ');
    const subject = c.subjectWords.filter((w) => !place.includes(w) && !['today', 'now', 'urgent'].includes(w)).join(' ');
    return {
      subject: subject ? subject.replace(/\bac\b/, 'AC').replace(/^./, (l) => l.toUpperCase()) : null,
      kind: KIND[c.preferredKind],
      place: c.cityHint || `${city.split(',')[0]} (your area)`,
      budget: c.maxPriceInr ? `Up to ₹${c.maxPriceInr.toLocaleString('en-IN')}` : 'Not mentioned',
      wants: [c.urgentOnly && 'Available today', c.verifiedOnly && 'Verified only'].filter(Boolean).join(', ') || 'Not mentioned',
      building: matchCategory(subject)?.kind || 'local',
    };
  }, [text, city]);

  return (
    <section className={styles.dora} aria-labelledby="dora-title">
      <div className={`${styles.inner} ${styles.doraGrid}`}>
        <div ref={ref} className={styles.doraStage} aria-hidden="true">
          {can3d === false && <img src="/images/categories/dora.webp" alt="" loading="lazy" />}
          {can3d && seen && <DoraScene kind={understood.building} beat={`${beat}-${understood.building}`} still={reduced} paused={!visible} />}
        </div>
        <div>
          <h2 id="dora-title">Meet Dora. Your Intelligent Local Discovery Assistant.</h2>
          <p>Say it the way you’d say it to a neighbour, in English, Telugu or Hindi. Change the sentence and see what she picks up.</p>
          <div className={styles.examples} role="group" aria-label="Example requests">
            {EXAMPLES.map((e) => (
              <button key={e.lang} type="button" lang={e.lang} aria-pressed={text === e.text} onClick={() => { setText(e.text); setBeat(e.lang); }}>
                {e.label}
              </button>
            ))}
          </div>
          <form
            className={styles.doraAsk}
            onSubmit={(event) => {
              event.preventDefault();
              openDora(text);
            }}
          >
            <input aria-label="Your request" value={text} maxLength={200} onChange={(event) => setText(event.target.value)} />
            <button type="button" aria-label="Speak to Dora" title="Speak to Dora" onClick={() => window.dispatchEvent(new CustomEvent('needora_open_dora', { detail: { voice: true } }))}>
              <Mic size={18} />
            </button>
            <button type="submit"><Sparkles size={17} /> Ask Dora</button>
          </form>
          <dl className={styles.understood} aria-live="polite">
            <div><dt>Looking for</dt><dd>{understood.subject || understood.kind}</dd></div>
            <div><dt>Where</dt><dd>{understood.place}</dd></div>
            <div><dt>Budget</dt><dd>{understood.budget}</dd></div>
            <div><dt>Needs</dt><dd>{understood.wants}</dd></div>
          </dl>
          <p className={styles.promise}>Dora ranks by relevance, distance, ratings and availability. Paid placements are always labelled, and she tells you when she doesn’t know something.</p>
        </div>
      </div>
    </section>
  );
}
