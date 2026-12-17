'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, X } from 'lucide-react';
import NEEDORA_REELS, { type NeedoraReelItem, type NeedoraReelSprite } from '@/data/needoraReels';
import ReelSpritePlayer from './ReelSpritePlayer';
import styles from './NeedoraReelSlide.module.css';

type SpriteReel = NeedoraReelItem & { sprite: NeedoraReelSprite };

const SPRITE_REELS: SpriteReel[] = NEEDORA_REELS.filter(
  (reel): reel is SpriteReel => Boolean(reel.sprite)
).sort((a, b) => a.sprite.index - b.sprite.index);

const wrapIndex = (index: number) => (index + SPRITE_REELS.length) % SPRITE_REELS.length;

export default function NeedoraReelSlide() {
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const frontRef = useRef<HTMLDivElement | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const closeTouchRef = useRef<{ x: number; y: number } | null>(null);
  const lastCursorStepRef = useRef<{ x: number; time: number } | null>(null);
  const originRectRef = useRef<{ left: number; top: number; width: number; height: number } | null>(
    null
  );

  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const activeReel = activeIndex === null ? null : SPRITE_REELS[activeIndex];
  const stepReel = (delta: number) =>
    setActiveIndex((prev) => (prev === null ? null : wrapIndex(prev + delta)));

  useEffect(() => {
    const iframe = frameRef.current;
    const notifyReady = () => {
      iframe?.contentWindow?.postMessage({ type: 'needora-viewer-ready' }, window.location.origin);
    };

    function handleMessage(event: MessageEvent) {
      if (!iframe || event.origin !== window.location.origin || event.source !== iframe.contentWindow) {
        return;
      }
      const data = event.data as
        | {
            type?: string;
            index?: number;
            left?: number;
            top?: number;
            width?: number;
            height?: number;
          }
        | undefined;
      if (data?.type === 'needora-viewer-request') {
        notifyReady();
        return;
      }
      if (
        data?.type !== 'needora-viewer-open' ||
        typeof data.index !== 'number' ||
        !Number.isInteger(data.index) ||
        !SPRITE_REELS[data.index] ||
        ![data.left, data.top, data.width, data.height].every(
          (val): val is number => typeof val === 'number' && Number.isFinite(val)
        )
      ) {
        return;
      }
      const rect = iframe.getBoundingClientRect();
      originRectRef.current = {
        left: rect.left + data.left!,
        top: rect.top + data.top!,
        width: data.width!,
        height: data.height!,
      };
      setActiveIndex(data.index);
    }

    window.addEventListener('message', handleMessage);
    notifyReady();
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const isOpen = activeIndex !== null;

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const front = frontRef.current;
    if (!isOpen || !dialog || !front) return;

    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    if (!dialog.open) {
      dialog.showModal();
    }

    const origin = originRectRef.current;
    if (origin && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const target = front.getBoundingClientRect();
      const dx = origin.left + origin.width / 2 - target.left - target.width / 2;
      const dy = origin.top + origin.height / 2 - target.top - target.height / 2;
      front.animate(
        [
          {
            transform: `translate3d(${dx}px,${dy}px,0) scale(${origin.width / target.width},${origin.height / target.height})`,
          },
          { transform: 'none' },
        ],
        { duration: 440, easing: 'cubic-bezier(.18,.76,.21,1)' }
      );
    }

    const frameWindow = frameRef.current?.contentWindow;
    return () => {
      document.documentElement.style.overflow = prevOverflow;
      if (dialog.open) {
        dialog.close();
      }
      frameWindow?.postMessage({ type: 'needora-viewer-close' }, window.location.origin);
    };
  }, [isOpen]);

  return (
    <section
      id="local-in-motion"
      className={styles.slide}
      aria-label="Discover local life with Needora"
    >
      <iframe
        ref={frameRef}
        className={styles.frame}
        src="/needora-local-reels.html"
        title="Needora — your neighbourhood in motion"
        loading="lazy"
        allow="autoplay"
      />

      <dialog
        ref={dialogRef}
        className={styles.viewer}
        aria-label="Needora Reels"
        onCancel={(event) => {
          event.preventDefault();
          setActiveIndex(null);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) setActiveIndex(null);
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
            event.preventDefault();
            stepReel(event.key === 'ArrowRight' ? 1 : -1);
          }
        }}
      >
        {activeIndex !== null && activeReel?.sprite && (
          <>
            <div className={styles.top}>
              <strong>Needora Reels</strong>
              <button
                type="button"
                aria-label="Close reel"
                onClick={() => setActiveIndex(null)}
                onTouchStart={(event) => {
                  const touch = event.touches[0];
                  closeTouchRef.current =
                    event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
                }}
                onTouchCancel={() => {
                  closeTouchRef.current = null;
                }}
                onTouchEnd={(event) => {
                  const start = closeTouchRef.current;
                  closeTouchRef.current = null;
                  const end = event.changedTouches[0];
                  if (!start || Math.hypot(end.clientX - start.x, end.clientY - start.y) > 12) {
                    return;
                  }
                  event.preventDefault();
                  setActiveIndex(null);
                }}
              >
                <X />
              </button>
            </div>

            <div
              className={styles.deck}
              onPointerMove={(event) => {
                if (event.pointerType === 'touch') return;
                const now = performance.now();
                const prev = lastCursorStepRef.current;
                if (!prev) {
                  lastCursorStepRef.current = { x: event.clientX, time: now };
                  return;
                }
                const dx = event.clientX - prev.x;
                if (Math.abs(dx) >= 64 && now - prev.time >= 240) {
                  lastCursorStepRef.current = { x: event.clientX, time: now };
                  stepReel(dx > 0 ? 1 : -1);
                }
              }}
              onPointerLeave={() => {
                lastCursorStepRef.current = null;
              }}
              onWheel={(event) => {
                const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
                if (Math.abs(delta) > 12) {
                  const now = performance.now();
                  const prev = lastCursorStepRef.current;
                  if (!prev || now - prev.time >= 220) {
                    lastCursorStepRef.current = { x: event.clientX, time: now };
                    stepReel(delta > 0 ? 1 : -1);
                  }
                }
              }}
            >
              {[-2, -1, 1, 2].map((offset) => {
                const reel = SPRITE_REELS[wrapIndex(activeIndex + offset)];
                const { sprite } = reel;
                return (
                  <button
                    key={offset}
                    type="button"
                    className={styles.side}
                    data-step={offset}
                    aria-label={'Watch ' + reel.title}
                    onClick={() => stepReel(offset)}
                    style={{
                      backgroundImage: `url("${reel.thumbnailUrl}")`,
                      backgroundPosition: `${((sprite.index % sprite.columns) * 100) / (sprite.columns - 1)}% ${(100 * Math.floor(sprite.index / sprite.columns)) / (sprite.rows - 1)}%`,
                    }}
                  />
                );
              })}

              <div
                className={styles.front}
                ref={frontRef}
                onTouchStart={(event) => {
                  const touch = event.touches[0];
                  swipeStartRef.current = { x: touch.clientX, y: touch.clientY };
                }}
                onTouchCancel={() => {
                  swipeStartRef.current = null;
                }}
                onTouchEnd={(event) => {
                  const start = swipeStartRef.current;
                  swipeStartRef.current = null;
                  if (!start) return;
                  const dx = event.changedTouches[0].clientX - start.x;
                  const dy = event.changedTouches[0].clientY - start.y;
                  if (Math.abs(dx) > Math.max(38, Math.abs(dy))) {
                    stepReel(dx < 0 ? 1 : -1);
                  }
                }}
              >
                <div key={activeReel.id} className={styles.clip} data-reel-id={activeReel.id}>
                  <ReelSpritePlayer
                    silent
                    src={activeReel.videoUrl}
                    poster={activeReel.thumbnailUrl}
                    sprite={activeReel.sprite}
                  />
                </div>
                <div className={styles.caption} aria-live="polite">
                  <span>{activeReel.category}</span>
                  <strong>{activeReel.title}</strong>
                  <Link href={'/reels?reel=' + activeReel.id}>
                    Open in Reels <ArrowUpRight size={16} />
                  </Link>
                </div>
              </div>
            </div>

            <div className={styles.controls}>
              <span>
                {String(activeIndex + 1).padStart(2, '0')} / {SPRITE_REELS.length} · Move cursor to browse
              </span>
            </div>
          </>
        )}
      </dialog>
    </section>
  );
}
