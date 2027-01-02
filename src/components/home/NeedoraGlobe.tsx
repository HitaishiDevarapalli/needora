'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import LiquidCursor from './LiquidCursor';
import styles from './NeedoraGlobe.module.css';

/** Local shops and services as one connected globe. It loads only when someone scrolls near it. */
export default function NeedoraGlobe() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [plain, setPlain] = useState(false);

  useEffect(() => {
    const target = canvas.current;
    if (!target) return;
    let gone = false;
    let end: (() => void) | null = null;
    const watcher = new IntersectionObserver(async (entries) => { const entry = entries[entries.length - 1];
      if (!entry.isIntersecting) return;
      watcher.disconnect();
      try {
        const photos = new Image();
        photos.src = '/images/hero/globe.webp';
        const [{ startGlobe }] = await Promise.all([import('./globeScene'), photos.decode()]);
        if (gone) return;
        end = startGlobe(target, photos, window.matchMedia('(prefers-reduced-motion: reduce)').matches, () => setPlain(true));
        if (!end) setPlain(true);
      } catch { if (!gone) setPlain(true); }
    }, { rootMargin: '700px 0px' });
    watcher.observe(target);
    return () => { gone = true; watcher.disconnect(); end?.(); };
  }, []);

  return (
    <section className={styles.section} aria-labelledby="globe-title">
      <LiquidCursor />
      <div className={styles.inner}>
        <div className={styles.globe} data-plain={plain || undefined}>
          <canvas ref={canvas} role="img" aria-label="A globe of photos of local shops, food, products and home services, joined by lines. Drag to turn it." />
        </div>
        <div className={styles.words}>
          <h2 id="globe-title">Your neighbourhood, connected</h2>
          <p>Restaurants, hospitals, parlours, schools and jobs near you are all on Needora. Find who you need and talk to them directly.</p>
          <div className={styles.actions}>
            <Link href="/shops">Find shops <ArrowRight aria-hidden="true" /></Link>
            <Link href="/sell">List your business</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
