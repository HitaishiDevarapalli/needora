'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import NeedoraReelCarousel from '../NeedoraReelCarousel';
import { rankReels, readTaste } from '@/lib/reelTaste';
import { useOnScreen, useReducedMotion } from './hooks';
import type { EnquiryTarget } from './EnquiryDialog';
import ReelStage, { type Reel } from './ReelStage';
import styles from './Home.module.css';
import stage from './ReelStage.module.css';

export default function HomeReels({ onEnquire }: { onEnquire: (t: EnquiryTarget) => void }) {
  const { ref, visible, seen } = useOnScreen<HTMLElement>('200px');
  const reduced = useReducedMotion();
  const [reels, setReels] = useState<Reel[] | null>(null);
  useEffect(() => {
    if (!seen) return;
    let live = true;
    fetch('/api/videos?preview=1', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : { data: [] }))
      .then((body) => live && setReels(body.previewMode ? [] : rankReels(body.data || [], readTaste())))
      .catch(() => live && setReels([]));
    return () => {
      live = false;
    };
  }, [seen]);

  return (
    <section ref={ref} className={styles.reels} aria-labelledby="reels-title">
      <div className={styles.inner}>
        <div className={styles.heading}>
          <div>
            <h2 id="reels-title">Needora Reels</h2>
            <p>{!reels || reels.length ? 'See the shop, the work and the people before you go.' : 'Sample clips for now. Reels from local businesses will appear here as they’re posted.'}</p>
          </div>
          <Link href="/reels">Watch full screen</Link>
        </div>
      </div>
      {reels && reels.length > 0 && <ReelStage reels={reels} visible={visible} reduced={reduced} onEnquire={onEnquire} />}
      {reels && !reels.length && <NeedoraReelCarousel />}
      {!reels && <div className={stage.waiting} aria-hidden="true"><i /><i /><i /></div>}
    </section>
  );
}
