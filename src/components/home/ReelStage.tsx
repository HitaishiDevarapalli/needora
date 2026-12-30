'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Play, Send, ShoppingBag, Store } from 'lucide-react';
import { reelPath } from '@/lib/urls';
import ClipCover from '../reels/ClipCover';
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
/** Cards a second. */
const GLIDE = 0.3;
/** A video stands still in the middle for this long, because one that slides and grows while it plays looks shaky. */
const WATCH = 5;
const size = (away: number) => SIZES[Math.min(away, SIZES.length - 1)];
/** How far a card's middle is from the centre, in card widths. */
const MIDDLES = Array.from({ length: SIDE + 3 }, (_, away) => Array.from({ length: away }, (_none, step) => (size(step) + size(step + 1)) / 2).reduce((sum, part) => sum + part, 0));
/** Where a card belongs, also while it is between two places. */
const place = (away: number) => {
  const far = Math.min(Math.abs(away), SIDE + 1);
  const step = Math.floor(far);
  const part = far - step;
  return { x: Math.sign(away) * (MIDDLES[step] + (MIDDLES[step + 1] - MIDDLES[step]) * part), scale: size(step) + (size(step + 1) - size(step)) * part };
};
// Some listings posted a photo as their reel.
const clipOf = (reel: Reel) => (reel.videoUrl && !/\.(jpe?g|png|webp|avif)$/i.test(reel.videoUrl) ? reel.videoUrl : undefined);

function Card({ reel, slot, middle, playing, onChoose }: { reel: Reel; slot: number; middle: boolean; playing: boolean; onChoose: () => void }) {
  const clip = clipOf(reel);
  return (
    <Link
      href={reelPath(reel)} prefetch={false} draggable={false} className={styles.card} data-slot={slot}
      aria-label={`${clip ? 'Watch' : 'View'} ${reel.title}`} aria-hidden={!middle} tabIndex={middle ? undefined : -1}
      onClick={(event) => { if (!middle) { event.preventDefault(); onChoose(); } }}
    >
      {/* Seen until the video has a picture, and for good if it can't be played. */}
      {!reel.thumbnailUrl && <span className={styles.cover}><Store aria-hidden="true" /><b>{reel.merchantName || reel.title}</b></span>}
      {reel.thumbnailUrl && <img src={reel.thumbnailUrl} alt="" loading="lazy" draggable={false} />}
      {clip && !reel.thumbnailUrl && <ClipCover src={clip} />}
      {clip && playing && <Clip src={clip} />}
      {clip && <Play aria-hidden="true" />}
    </Link>
  );
}

/** The video itself, laid over its picture once it really plays, so nothing flashes. */
function Clip({ src }: { src: string }) {
  const [playing, setPlaying] = useState(false);
  return <video src={src} muted loop autoPlay playsInline preload="auto" tabIndex={-1} data-ready={playing || undefined} onTimeUpdate={(event) => { if (event.currentTarget.currentTime > 0.15) setPlaying(true); }} />;
}

/** Reels side by side, biggest in the middle, gliding round without an end. Pull the row to either side to go faster or back. */
export default function ReelStage({ reels, visible, reduced, onEnquire }: { reels: Reel[]; visible: boolean; reduced: boolean; onEnquire: (target: EnquiryTarget) => void }) {
  const router = useRouter();
  // Opens on a reel that has a picture ready.
  const [at, setAt] = useState(() => Math.max(0, reels.findIndex((reel) => reel.thumbnailUrl)));
  // One or two reels would sit next to themselves, so they don't fill the row.
  const sides = reels.length > 2 ? SIDE : Math.floor((reels.length - 1) / 2);
  const few = reels.length < 3;
  const [held, setHeld] = useState(false);
  const [cart, setCart] = useState<{ id: string; state: 'busy' | 'added' | 'failed' } | null>(null);
  const reelAt = (slot: number) => reels[((slot % reels.length) + reels.length) % reels.length];
  const shown = reelAt(at);
  const stage = useRef<HTMLDivElement>(null);
  // Where the row really is: 2.5 is halfway between the second and the third reel.
  const row = useRef({ at, goal: null as number | null, speed: 0, watched: NaN, left: 0 });
  // The slot whose video may play: only one that stands still.
  const [onAir, setOnAir] = useState<number | null>(null);
  const pull = useRef<{ x: number; from: number; last: number; time: number; moved: boolean } | null>(null);
  const resting = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const draw = useCallback(() => {
    const box = stage.current;
    if (!box) return;
    const width = (box.firstElementChild as HTMLElement | null)?.offsetWidth || 0;
    for (const card of box.children as unknown as HTMLElement[]) {
      const away = Number(card.dataset.slot) - row.current.at;
      const { x, scale } = place(away);
      card.style.transform = `translate3d(${x * width + away * 8}px, 0, 0) scale(${scale})`;
      card.style.opacity = String(Math.min(1, Math.max(0, sides + 1 - Math.abs(away))));
    }
  }, [sides]);
  // New cards take their place before they are painted.
  useLayoutEffect(draw);
  useEffect(() => {
    window.addEventListener('resize', draw);
    return () => { window.removeEventListener('resize', draw); clearTimeout(resting.current); };
  }, [draw]);

  useEffect(() => {
    if (!visible || reels.length < 2) return;
    let frame = 0, last = 0, still = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const step = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      const here = row.current;
      if (pull.current) still = 0;
      else if (here.goal !== null) {
        here.at += (here.goal - here.at) * (1 - Math.exp(-(reduced ? 60 : 6) * step));
        if (Math.abs(here.goal - here.at) < 0.002) { here.at = here.goal; here.goal = null; }
      } else {
        // A push runs out, and leaves the row gliding on.
        const near = Math.round(here.at + 0.1);
        const clip = clipOf(reels[((near % reels.length) + reels.length) % reels.length]);
        if (here.left > 0) {
          here.left -= step;
          return;
        }
        // Coming up to a video: stop exactly on it.
        if (clip && !few && !reduced && here.watched !== near && here.speed < 0.6 && here.at <= near && near - here.at < 0.1) {
          here.watched = near;
          here.left = WATCH;
          here.goal = near;
          return;
        }
        const rest = reduced || held || few ? 0 : GLIDE;
        here.speed = rest + (here.speed - rest) * Math.exp(-2.4 * step);
        here.at += here.speed * step;
        if ((few || reduced) && Math.abs(here.speed) < 0.05) {
          still += step;
          if (few && !reduced && !held && still > 3.5) { still = 0; here.goal = Math.round(here.at) + 1; }
          else if (Math.abs(here.at - Math.round(here.at)) > 0.002) here.goal = Math.round(here.at);
        }
      }
      draw();
      const middle = Math.round(here.at);
      setAt(middle);
      setOnAir(!pull.current && here.goal === null && here.at === middle ? middle : null);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [visible, reduced, held, few, reels, draw]);

  const go = (slot: number) => { row.current.goal = slot; row.current.speed = 0; row.current.left = 2.5; };
  const release = () => {
    const from = pull.current;
    if (from?.moved && performance.now() - from.time > 90) row.current.speed = 0;
    pull.current = null;
  };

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
      onFocus={(event) => event.target.matches(':focus-visible') && setHeld(true)} onBlur={() => setHeld(false)}
      onKeyDown={(event) => { if (event.key === 'ArrowRight') go(at + 1); if (event.key === 'ArrowLeft') go(at - 1); }}
    >
      <div
        ref={stage} className={styles.stage}
        onPointerDown={(event) => {
          if (event.button) return;
          row.current.goal = null;
          row.current.speed = 0;
          row.current.left = 0;
          pull.current = { x: event.clientX, from: row.current.at, last: event.clientX, time: performance.now(), moved: false };
        }}
        onPointerMove={(event) => {
          const from = pull.current;
          if (!from || reels.length < 2) return;
          // Let go outside the row: the end of the pull was never told.
          if (event.pointerType === 'mouse' && !event.buttons) return release();
          if (!from.moved && Math.abs(event.clientX - from.x) < 8) return;
          if (!from.moved) { from.moved = true; event.currentTarget.setPointerCapture(event.pointerId); }
          const width = (event.currentTarget.firstElementChild as HTMLElement).offsetWidth * 0.93;
          const now = performance.now();
          const speed = (from.last - event.clientX) / width / Math.max(0.008, (now - from.time) / 1000);
          row.current.speed = Math.max(-6, Math.min(6, row.current.speed * 0.5 + speed * 0.5));
          row.current.at = from.from + (from.x - event.clientX) / width;
          from.last = event.clientX;
          from.time = now;
        }}
        onPointerUp={(event) => {
          // A pull ends with a click; it must not open the reel.
          if (pull.current?.moved) event.currentTarget.addEventListener('click', (click) => { click.preventDefault(); click.stopPropagation(); }, { capture: true, once: true, signal: AbortSignal.timeout(80) });
          release();
        }}
        onPointerCancel={release}
      >
        {Array.from({ length: SIDE * 2 + 1 }, (_, index) => at + index - SIDE).map((slot) => (
          <Card key={slot} slot={slot} reel={reelAt(slot)} middle={slot === at} playing={visible && !reduced && (slot === onAir || reels.length === 1)} onChoose={() => go(slot)} />
        ))}
      </div>
      <div
        className={styles.about}
        // The buttons belong to the middle reel, so it waits while the mouse is on its way to them.
        onPointerMove={(event) => {
          if (event.pointerType !== 'mouse' || !(event.movementX || event.movementY)) return;
          // It runs out by itself; pulling it back would look like a jump.
          if (!held) setHeld(true);
          clearTimeout(resting.current);
          resting.current = setTimeout(() => setHeld(false), 4000);
        }}
        onPointerLeave={(event) => { if (event.pointerType === 'mouse') { clearTimeout(resting.current); setHeld(false); } }}
      >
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
