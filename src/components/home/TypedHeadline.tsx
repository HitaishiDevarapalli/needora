'use client';

import { useEffect, useState } from 'react';
import styles from './Home.module.css';

const CAPTIONS = ['Find a good shop close to home.', 'Need a doctor or a beauty parlour?', 'Call or message the shop directly.', 'See what is on around you.'];
const TYPE = 55;
const CLEAR = 28;
const HOLD = 2600;

/** The home page title: it types a line, clears it, then types the next one. */
export default function TypedHeadline({ first }: { first: string }) {
  const lines = [first, ...CAPTIONS];
  const [line, setLine] = useState(0);
  // The full first line is there from the start, so nobody waits for it.
  const [length, setLength] = useState(first.length);
  const [clearing, setClearing] = useState(false);
  const text = lines[line % lines.length];

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const full = !clearing && length >= text.length;
    const timer = setTimeout(() => {
      if (full) setClearing(true);
      else if (!clearing) setLength(length + 1);
      else if (length > 0) setLength(length - 1);
      else { setClearing(false); setLine(line + 1); }
    }, full ? HOLD : clearing ? CLEAR : TYPE);
    return () => clearTimeout(timer);
  }, [clearing, length, line, text]);

  return (
    <h1 id="home-title" className={styles.typed}>
      <span className="sr-only">{first}</span>
      {/* Every line is laid out unseen, so the page below never moves. */}
      {lines.map((caption) => <span key={caption} aria-hidden="true" className={styles.typedSpace}>{caption}</span>)}
      <span aria-hidden="true">{text.slice(0, length)}<i className={styles.caret} /></span>
    </h1>
  );
}
