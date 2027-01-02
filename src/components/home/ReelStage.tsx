'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Play, Send, ShoppingBag, Store } from 'lucide-react';
import { houseHref } from '@/lib/catalog/needoraReels';
import { reelPath } from '@/lib/urls';
import ClipCover, { coverMoment } from '../reels/ClipCover';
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
/** Seconds a photo stands still before the row moves on. Photos that creep and resize all the time shimmer. */
const REST = 2.4;
/** Seconds one move takes. */
const MOVE = 0.95;
/** Cards a second with the mouse at the very edge. */
const STEER = 1.7;
/** The middle part of the row where the mouse doesn't move it, so the big reel can be clicked. */
const CALM = 0.28;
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

function Card({ reel, slot, middle, aired, playing, onChoose }: { reel: Reel; slot: number; middle: boolean; aired: boolean; playing: boolean; onChoose: () => void }) {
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
      {clip && aired && <Clip src={clip} run={playing} />}
      {clip && <Play aria-hidden="true" />}
    </Link>
  );
}

/** The video itself, starting where its picture was taken and laid over its picture once it really plays, so nothing flashes. */
function Clip({ src, run }: { src: string; run: boolean }) {
  const [playing, setPlaying] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  // It keeps its last picture while the row moves; swapping it for the cover would be seen as a flash.
  useEffect(() => { if (run) void video.current?.play().catch(() => {}); else video.current?.pause(); }, [run]);
  return <video ref={video} src={src} muted loop playsInline preload="auto" tabIndex={-1} data-ready={playing || undefined} onLoadedMetadata={(event) => { event.currentTarget.currentTime = coverMoment(src); }} onTimeUpdate={(event) => { if (event.currentTarget.currentTime > coverMoment(src) + 0.1) setPlaying(true); }} />;
}

/** Reels side by side, biggest in the middle, moving round without an end. The mouse moves the row towards the side it is on; a finger pulls it. */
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
  const row = useRef({ at, move: null as { from: number; to: number; time: number; chosen?: boolean } | null, speed: 0, still: 0, steer: 0 });
  // The slot whose video may play: only one that stands still.
  const [onAir, setOnAir] = useState<number | null>(null);
  const [aired, setAired] = useState<number | null>(null);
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
    let frame = 0, last = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const step = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      const here = row.current;
      const before = here.at;
      const start = (to: number) => {
        here.move = { from: here.at, to, time: 0 };
        here.speed = 0;
        // At once, not with the next render: a video that plays while it slides looks shaky.
        stage.current?.querySelectorAll('video').forEach((video) => video.pause());
      };
      if (pull.current) here.still = 0;
      else if (here.move) {
        const { from, to } = here.move;
        here.move.time += step;
        const part = Math.min(1, here.move.time / (reduced ? 0.01 : MOVE));
        here.at = from + (to - from) * (part < 0.5 ? 4 * part ** 3 : 1 - (2 - 2 * part) ** 3 / 2);
        if (part === 1) { here.at = to; here.move = null; here.still = 0; }
      } else {
        const wish = here.steer && !few && !reduced ? here.steer * STEER : 0;
        here.speed = wish + (here.speed - wish) * Math.exp(-(wish ? 6 : 3.2) * step);
        if (wish || Math.abs(here.speed) > 0.25) { here.at += here.speed * step; here.still = 0; }
        else if (here.at !== Math.round(here.at)) start(Math.round(here.at + here.speed * 0.4));
        else {
          here.speed = 0;
          here.still += step;
          const clip = clipOf(reels[((here.at % reels.length) + reels.length) % reels.length]);
          if (!reduced && !held && here.still > (clip ? WATCH : REST)) start(here.at + 1);
        }
      }
      if (here.at !== before) draw();
      const middle = Math.round(here.at);
      setAt(middle);
      const stands = !pull.current && !here.move && here.at === middle;
      setOnAir(stands ? middle : null);
      if (stands && clipOf(reels[((middle % reels.length) + reels.length) % reels.length])) setAired(middle);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [visible, reduced, held, few, reels, draw]);

  const go = (slot: number) => Object.assign(row.current, { move: { from: row.current.at, to: slot, time: 0, chosen: true }, speed: 0, steer: 0 });
  // Two fingers sideways on a touchpad.
  useEffect(() => {
    const box = stage.current;
    if (!box || reels.length < 2) return;
    const roll = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      const here = row.current;
      here.move = null;
      here.steer = 0;
      here.at += event.deltaX / ((box.firstElementChild as HTMLElement).offsetWidth * 0.93);
      here.speed = Math.sign(event.deltaX) * 0.3;
      draw();
    };
    box.addEventListener('wheel', roll, { passive: false });
    return () => box.removeEventListener('wheel', roll);
  }, [reels.length, draw]);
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
          Object.assign(row.current, { move: null, speed: 0, steer: 0 });
          pull.current = { x: event.clientX, from: row.current.at, last: event.clientX, time: performance.now(), moved: false };
        }}
        onPointerMove={(event) => {
          const from = pull.current;
          if (!from && event.pointerType === 'mouse' && (event.movementX || event.movementY)) {
            const box = event.currentTarget.getBoundingClientRect();
            const side = ((event.clientX - box.left) / box.width) * 2 - 1;
            // A card that was just chosen gets to the middle first.
            if (!row.current.move?.chosen) row.current.steer = Math.abs(side) < CALM ? 0 : Math.sign(side) * ((Math.abs(side) - CALM) / (1 - CALM)) ** 0.8;
            if (row.current.steer && row.current.move) row.current.move = null;
          }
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
        onPointerLeave={() => { row.current.steer = 0; }}
      >
        {Array.from({ length: SIDE * 2 + 1 }, (_, index) => at + index - SIDE).map((slot) => (
          <Card key={slot} slot={slot} reel={reelAt(slot)} middle={slot === at} aired={!reduced && (slot === aired || reels.length === 1)} playing={visible && !reduced && (slot === onAir || reels.length === 1)} onChoose={() => go(slot)} />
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
          {houseHref(shown.id) && <Link href={houseHref(shown.id)!}><Store size={16} aria-hidden="true" /> See {shown.category}</Link>}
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
