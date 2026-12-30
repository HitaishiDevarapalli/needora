'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Play, Send, ShoppingBag, Store } from 'lucide-react';
import { reelPath } from '@/lib/urls';
import type { EnquiryTarget } from './EnquiryDialog';
import styles from './ReelStage.module.css';

export interface Reel {
  id: string;
  title: string;
  category?: string;
  productId?: string | null;
  merchantId?: string;
  merchantName?: string;
  reelType?: string;
  videoUrl?: string | null;
  thumbnailUrl?: string | null;
}

/** Card sizes from the middle outwards. */
const SIZES = [1, 0.86, 0.76, 0.68];
const SIDE = 6;
const size = (away: number) => SIZES[Math.min(Math.abs(away), SIZES.length - 1)];
/** How far a card's middle is from the centre, in card widths. */
const middle = (away: number) => {
  let sum = 0;
  for (let step = 1; step <= Math.abs(away); step += 1) sum += (size(step - 1) + size(step)) / 2;
  return Math.sign(away) * sum;
};
// Some listings posted a photo as their reel.
const clipOf = (reel: Reel) => (reel.videoUrl && !/\.(jpe?g|png|webp|avif)$/i.test(reel.videoUrl) ? reel.videoUrl : undefined);

function Card({ reel, away, hidden, playing, onChoose }: { reel: Reel; away: number; hidden: boolean; playing: boolean; onChoose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const clip = clipOf(reel);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (playing) void video.current?.play().catch(() => undefined);
    else video.current?.pause();
  }, [playing]);
  return (
    <Link
      href={reelPath(reel)} prefetch={false} draggable={false} className={styles.card}
      aria-label={`${clip ? 'Watch' : 'View'} ${reel.title}`} aria-hidden={away !== 0} tabIndex={away ? -1 : undefined} data-hidden={hidden || undefined}
      style={{ '--x': middle(away), '--d': away, '--s': size(away) } as React.CSSProperties}
      onClick={(event) => { if (away) { event.preventDefault(); onChoose(); } }}
    >
      {/* Seen until the video has a picture, and for good if it can't be played. */}
      {!reel.thumbnailUrl && <span className={styles.cover}><Store aria-hidden="true" /><b>{reel.merchantName || reel.title}</b></span>}
      {reel.thumbnailUrl && <img src={reel.thumbnailUrl} alt="" loading="lazy" draggable={false} />}
      {/* Only the middle reel is downloaded in full; one without a cover shows its first frame. */}
      {clip && (playing || !reel.thumbnailUrl) && <video ref={video} src={`${clip}#t=0.1`} muted loop playsInline preload="metadata" data-ready={ready || undefined} onLoadedData={() => setReady(true)} />}
      {clip && <Play aria-hidden="true" />}
    </Link>
  );
}

/** Reels side by side, biggest in the middle, going round without an end. */
export default function ReelStage({ reels, visible, reduced, onEnquire }: { reels: Reel[]; visible: boolean; reduced: boolean; onEnquire: (target: EnquiryTarget) => void }) {
  const router = useRouter();
  // Opens on a reel that has a picture ready.
  const [at, setAt] = useState(() => Math.max(0, reels.findIndex((reel) => reel.thumbnailUrl)));
  // One or two reels would sit next to themselves, so they don't fill the row.
  const sides = reels.length > 2 ? SIDE : Math.floor((reels.length - 1) / 2);
  const [held, setHeld] = useState(false);
  const [cart, setCart] = useState<{ id: string; state: 'busy' | 'added' | 'failed' } | null>(null);
  const swipe = useRef<{ x: number; moved: boolean } | null>(null);
  const reelAt = (slot: number) => reels[((slot % reels.length) + reels.length) % reels.length];
  const shown = reelAt(at);
  const moving = visible && !held && !reduced;

  useEffect(() => {
    if (!moving) return;
    const timer = setInterval(() => { if (!document.hidden) setAt((now) => now + 1); }, 2800);
    return () => clearInterval(timer);
  }, [moving, at]);

  const addToCart = async () => {
    const id = shown.id;
    setCart({ id, state: 'busy' });
    const response = await fetch('/api/cart', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'add', productId: shown.productId, quantity: 1 }),
    }).catch(() => null);
    if (response?.status === 401) return router.push(`/login?next=${encodeURIComponent(`/products/${shown.productId}`)}`);
    setCart({ id, state: response?.ok ? 'added' : 'failed' });
    if (response?.ok) window.dispatchEvent(new Event('needora_cart_update'));
  };
  const cartState = cart?.id === shown.id ? cart.state : 'idle';

  return (
    <div
      onPointerEnter={(event) => event.pointerType === 'mouse' && setHeld(true)} onPointerLeave={(event) => event.pointerType === 'mouse' && setHeld(false)}
      // The row can appear under a resting mouse, which never counts as entering it.
      onPointerMove={(event) => event.pointerType === 'mouse' && setHeld(true)}
      onFocus={(event) => event.target.matches(':focus-visible') && setHeld(true)} onBlur={() => setHeld(false)}
      onKeyDown={(event) => { if (event.key === 'ArrowRight') setAt(at + 1); if (event.key === 'ArrowLeft') setAt(at - 1); }}
    >
      <div
        className={styles.stage}
        onPointerDown={(event) => { swipe.current = { x: event.clientX, moved: false }; }}
        onPointerMove={(event) => {
          const from = swipe.current;
          if (!from || from.moved || Math.abs(event.clientX - from.x) < 40) return;
          from.moved = true;
          const next = event.clientX < from.x ? 1 : -1;
          setAt((now) => now + next);
        }}
        onPointerCancel={() => { swipe.current = null; }}
        onPointerLeave={() => { swipe.current = null; }}
        // A swipe ends with a click; it must not open the reel.
        onClickCapture={(event) => { if (swipe.current?.moved) { event.preventDefault(); event.stopPropagation(); } swipe.current = null; }}
      >
        {Array.from({ length: SIDE * 2 + 1 }, (_, index) => at + index - SIDE).map((slot) => (
          <Card key={slot} reel={reelAt(slot)} away={slot - at} hidden={Math.abs(slot - at) > sides} playing={visible && !reduced && slot === at} onChoose={() => setAt(slot)} />
        ))}
      </div>
      <div className={styles.about}>
        <h3>{shown.title}</h3>
        <p>{shown.merchantName}</p>
        <div className={styles.actions}>
          <Link href={reelPath(shown)}><Play size={16} aria-hidden="true" /> {clipOf(shown) ? 'Watch' : 'View'}</Link>
          {shown.merchantId && (shown.productId ? (
            <button type="button" disabled={cartState === 'busy'} onClick={() => void addToCart()} aria-live="polite">
              <ShoppingBag size={16} aria-hidden="true" /> {cartState === 'added' ? 'Added' : cartState === 'failed' ? 'Try again' : cartState === 'busy' ? 'Adding…' : 'Add to cart'}
            </button>
          ) : shown.reelType !== 'service' && <Link href={`/shops/${shown.merchantId}`}><Store size={16} aria-hidden="true" /> Visit</Link>)}
          {shown.merchantId && (
            <button type="button" onClick={() => onEnquire({ businessId: shown.merchantId!, businessName: shown.merchantName || 'this business', about: `your reel “${shown.title}”` })}>
              <Send size={16} aria-hidden="true" /> Enquire
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
