'use client';

import { reelPath } from '@/lib/urls';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Play, Send, ShoppingBag, Store } from 'lucide-react';
import NeedoraReelCarousel from '../NeedoraReelCarousel';
import { useOnScreen, useReducedMotion } from './hooks';
import type { EnquiryTarget } from './EnquiryDialog';
import styles from './Home.module.css';

interface Reel {
  id: string;
  title: string;
  productId?: string | null;
  merchantId?: string;
  merchantName?: string;
  reelType?: string;
  videoUrl?: string;
  thumbnailUrl?: string;
}

function ReelCard({ reel, playing, onPlay, onEnquire }: { reel: Reel; playing: boolean; onPlay: () => void; onEnquire: (t: EnquiryTarget) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  // Some listings posted a photo as their reel.
  const clip = reel.videoUrl && !/\.(jpe?g|png|webp|avif)$/i.test(reel.videoUrl) ? reel.videoUrl : undefined;
  const router = useRouter();
  const [cart, setCart] = useState<'idle' | 'busy' | 'added' | 'failed'>('idle');
  const addToCart = async () => {
    setCart('busy');
    const response = await fetch('/api/cart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'add', productId: reel.productId, quantity: 1 }),
    }).catch(() => null);
    if (response?.status === 401) return router.push(`/login?next=${encodeURIComponent(`/products/${reel.productId}`)}`);
    setCart(response?.ok ? 'added' : 'failed');
    if (response?.ok) window.dispatchEvent(new Event('needora_cart_update'));
  };
  useEffect(() => {
    if (playing) void video.current?.play().catch(() => undefined);
    else video.current?.pause();
  }, [playing]);
  return (
    <article className={styles.reel} onPointerEnter={onPlay}>
      <Link href={reelPath(reel)} aria-label={`${clip ? 'Watch' : 'View'} ${reel.title}`}>
        {reel.thumbnailUrl && <img src={reel.thumbnailUrl} alt="" loading="lazy" />}
        {/* Only the reel being looked at is downloaded; one without a cover shows its first frame. */}
        {clip && (playing || !reel.thumbnailUrl) && <video ref={video} src={clip} muted loop playsInline preload="metadata" />}
        {clip && <Play size={20} aria-hidden="true" />}
        <strong>{reel.title}</strong>
        <span>{reel.merchantName}</span>
      </Link>
      {reel.merchantId && (
        <div>
          {reel.productId ? (
            <button type="button" disabled={cart === 'busy'} onClick={() => void addToCart()} aria-live="polite">
              <ShoppingBag size={15} /> {cart === 'added' ? 'Added' : cart === 'failed' ? 'Try again' : cart === 'busy' ? 'Adding…' : 'Add to cart'}
            </button>
          ) : reel.reelType !== 'service' && <Link href={`/shops/${reel.merchantId}`}><Store size={15} /> Visit</Link>}
          <button type="button" onClick={() => onEnquire({ businessId: reel.merchantId!, businessName: reel.merchantName || 'this business', about: `your reel “${reel.title}”` })}>
            <Send size={15} /> Enquire
          </button>
        </div>
      )}
    </article>
  );
}

export default function HomeReels({ onEnquire }: { onEnquire: (t: EnquiryTarget) => void }) {
  const { ref, visible, seen } = useOnScreen<HTMLElement>('200px');
  const reduced = useReducedMotion();
  const [reels, setReels] = useState<Reel[] | null>(null);
  const [active, setActive] = useState(0);
  useEffect(() => {
    if (!seen) return;
    let live = true;
    fetch('/api/videos?preview=1', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : { data: [] }))
      .then((body) => live && setReels(body.previewMode ? [] : body.data || []))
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
            <p>{reels?.length ? 'See the shop, the work and the people before you go.' : 'Sample clips for now. Reels from local businesses will appear here as they’re posted.'}</p>
          </div>
          <Link href="/reels">Watch full screen</Link>
        </div>
        {reels?.length ? (
          <div className={styles.reelRow}>
            {reels.map((reel, i) => <ReelCard key={reel.id} reel={reel} playing={visible && !reduced && active === i} onPlay={() => setActive(i)} onEnquire={onEnquire} />)}
          </div>
        ) : null}
      </div>
      {reels && !reels.length && <NeedoraReelCarousel />}
      {!reels && <div className={styles.reelsWaiting} />}
    </section>
  );
}
