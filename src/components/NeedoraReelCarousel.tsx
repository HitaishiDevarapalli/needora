'use client';

import { useEffect, useRef } from 'react';
import NEEDORA_REELS, { type NeedoraReelItem, type NeedoraReelSprite } from '@/data/needoraReels';
import styles from './NeedoraReelCarousel.module.css';

type SpriteReel = NeedoraReelItem & { sprite: NeedoraReelSprite };

const SPRITE_REELS: SpriteReel[] = NEEDORA_REELS.filter(
  (reel): reel is SpriteReel => Boolean(reel.sprite)
).sort((a, b) => a.sprite.index - b.sprite.index);

const VIDEO_URL = SPRITE_REELS[0]?.videoUrl ?? '';
const POSTER_URL = SPRITE_REELS[0]?.thumbnailUrl ?? '';

const wrap = (v: number, n: number) => ((v % n) + n) % n;

function roundedQuad(points: [number, number][], r: number): string {
  const near = (a: [number, number], b: [number, number]): [number, number] => {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const t = d > 0 ? Math.min(r / d, 0.45) : 0;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  };
  const start = near(points[0], points[3]);
  let path = `M${start[0].toFixed(2)},${start[1].toFixed(2)}`;
  for (let i = 0; i < 4; i++) {
    const p = points[i];
    const a = near(p, points[(i + 3) % 4]);
    const b = near(p, points[(i + 1) % 4]);
    path += `L${a[0].toFixed(2)},${a[1].toFixed(2)}Q${p[0].toFixed(2)},${p[1].toFixed(2)} ${b[0].toFixed(2)},${b[1].toFixed(2)}`;
  }
  return path + 'Z';
}

export default function NeedoraReelCarousel() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const spaceRef = useRef<HTMLDivElement | null>(null);
  const messageRef = useRef<HTMLSpanElement | null>(null);
  const cardRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const canvasRefs = useRef<(HTMLCanvasElement | null)[]>([]);

  useEffect(() => {
    const stage = stageRef.current;
    const track = trackRef.current;
    const space = spaceRef.current;
    const message = messageRef.current;
    if (!stage || !track || !space) return;

    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const video = document.createElement('video');
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = 'none';

    let mobile = window.innerWidth <= 820;
    let unit = 1;
    let offset = 0;
    let velocity = 0;
    let dragging = false;
    let pointerId: number | null = null;
    let lastX = 0;
    let lastMove = 0;
    let lastTime: number | null = null;
    let raf = 0;
    let visible = false;
    let paused = false;
    let pointerStartX = 0;
    let moved = false;
    let suppressClickUntil = 0;
    let clock: Animation | null = null;
    let videoFrame: number | null = null;
    let lastVideoTime = -1;

    const pitch = () => (mobile ? 142 : 196);
    const cardEls = cardRefs.current;
    const canvasEls = canvasRefs.current;
    const contexts = canvasEls.map((canvas) =>
      canvas ? canvas.getContext('2d', { alpha: false }) : null
    );

    const render = () => {
      const center = mobile ? 320 : 720;
      const radius = mobile ? 340 : 706;
      const step = pitch();
      const total = step * SPRITE_REELS.length;
      const baseCy = mobile ? 190 : 210;

      for (let i = 0; i < SPRITE_REELS.length; i++) {
        const el = cardEls[i];
        if (!el) continue;
        const t = wrap(i * step + offset + total / 2, total) - total / 2;
        const x = center + t * (1 + 0.083 * Math.pow(t / radius, 2));
        const d = Math.abs(x - center) / radius;
        const w = (mobile ? 118 : 170) + (mobile ? 20 : 48) * d * d;
        const left = x - w / 2;
        const right = x + w / 2;
        const edgeHeight = (e: number) =>
          (mobile ? 270 : 280) + (mobile ? 45 : 92) * Math.pow(Math.abs(e - center) / radius, 2.6);
        const lh = edgeHeight(left);
        const rh = edgeHeight(right);
        const h = Math.max(lh, rh);
        const cy = baseCy - 12 * d * d;

        el.style.width = `${w}px`;
        el.style.height = `${h}px`;
        el.style.transform = `translate3d(${left}px,${cy - h / 2}px,0)`;
        el.style.clipPath = `path('${roundedQuad(
          [
            [0, (h - lh) / 2],
            [w, (h - rh) / 2],
            [w, (h + rh) / 2],
            [0, (h + lh) / 2],
          ],
          15
        )}')`;
      }
    };

    const resize = () => {
      mobile = window.innerWidth <= 820;
      const width = stage.clientWidth || window.innerWidth;
      unit = mobile ? width / 640 : width / 1440;
      const stageHeight = mobile ? 250 : Math.max(280, Math.round(420 * unit));
      track.style.setProperty('--scale', String(unit));
      track.style.setProperty('--stage-height', `${stageHeight}px`);
      render();
    };

    const isActive = () => visible && !document.hidden && !paused && !preference.matches;

    const paintVideo = () => {
      if (video.readyState < 2 || !video.videoWidth || preference.matches) return;
      const sw = video.videoWidth / 5;
      const sh = video.videoHeight / 2;
      for (let i = 0; i < SPRITE_REELS.length; i++) {
        const ctx = contexts[i];
        const el = cardEls[i];
        if (!ctx || !el) continue;
        try {
          ctx.drawImage(video, (i % 5) * sw, Math.floor(i / 5) * sh, sw, sh, 0, 0, 256, 360);
          el.classList.add(styles.ready);
        } catch {
          // Keep poster visible if drawing fails
        }
      }
      lastVideoTime = video.currentTime;
    };

    const rVFC = (
      video as HTMLVideoElement & {
        requestVideoFrameCallback?: (cb: () => void) => number;
        cancelVideoFrameCallback?: (id: number) => void;
      }
    );

    const queueVideoFrame = () => {
      if (videoFrame !== null || !isActive() || !rVFC.requestVideoFrameCallback) return;
      videoFrame = rVFC.requestVideoFrameCallback(() => {
        videoFrame = null;
        if (isActive()) {
          paintVideo();
          queueVideoFrame();
        }
      });
    };

    const tick = (timestamp: number) => {
      raf = 0;
      if (!isActive()) return;
      const now = clock ? Number(clock.currentTime || 0) : timestamp;
      const dt = lastTime === null ? 0 : Math.max(0, Math.min(0.1, (now - lastTime) / 1000));
      lastTime = now;

      if (!dragging) {
        offset += (-50 + velocity) * dt;
        velocity *= Math.pow(0.05, dt);
      }
      render();
      if (!rVFC.requestVideoFrameCallback && video.currentTime !== lastVideoTime) {
        paintVideo();
      }
      raf = requestAnimationFrame(tick);
    };

    const setPlayback = () => {
      const run = isActive();
      if (run && !clock && document.documentElement.animate) {
        clock = document.documentElement.animate([{ opacity: 1 }, { opacity: 1 }], {
          duration: 1e9,
          fill: 'both',
        });
      }
      if (clock) {
        if (run) clock.play();
        else clock.pause();
      }
      if (run) {
        if (!video.src && VIDEO_URL) video.src = VIDEO_URL;
        video
          .play()
          .then(() => {
            if (isActive()) queueVideoFrame();
            else video.pause();
          })
          .catch(() => {});
        queueVideoFrame();
        if (!raf) raf = requestAnimationFrame(tick);
      } else {
        video.pause();
        if (videoFrame !== null && rVFC.cancelVideoFrameCallback) {
          rVFC.cancelVideoFrameCallback(videoFrame);
          videoFrame = null;
        }
        if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
          lastTime = null;
        }
      }
    };

    const onLoadedData = () => {
      paintVideo();
      queueVideoFrame();
    };
    const onError = () => {
      cardEls.forEach((el) => el?.classList.remove(styles.ready));
    };

    video.addEventListener('loadeddata', onLoadedData);
    video.addEventListener('error', onError);

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      dragging = true;
      pointerId = e.pointerId;
      velocity = 0;
      lastX = e.clientX;
      pointerStartX = e.clientX;
      moved = false;
      suppressClickUntil = 0;
      lastMove = performance.now();
      track.classList.add(styles.dragging);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== pointerId) return;
      if (!moved && Math.abs(e.clientX - pointerStartX) > 6) {
        moved = true;
        track.setPointerCapture(e.pointerId);
      }
      const now = performance.now();
      const dx = (e.clientX - lastX) / Math.max(unit, 0.001);
      offset += dx;
      velocity = 0.55 * velocity + (0.45 * dx) / Math.max(0.008, (now - lastMove) / 1000);
      lastX = e.clientX;
      lastMove = now;
      render();
    };

    const release = (e: PointerEvent) => {
      if (e.pointerId !== pointerId) return;
      if (moved) {
        suppressClickUntil = performance.now() + 350;
      }
      if (performance.now() - lastMove > 100) velocity = 0;
      velocity = Math.max(-1800, Math.min(1800, velocity));
      dragging = false;
      pointerId = null;
      track.classList.remove(styles.dragging);
    };

    const onPointerLeave = (e: PointerEvent) => {
      if (!moved) release(e);
    };
    const onPointerCancel = (e: PointerEvent) => {
      velocity = 0;
      release(e);
    };

    const onClick = (e: MouseEvent) => {
      if (e.detail !== 0 && performance.now() < suppressClickUntil) {
        e.preventDefault();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        offset += (e.key === 'ArrowRight' ? -1 : 1) * pitch();
        velocity = 0;
        render();
      } else if (e.code === 'Space') {
        e.preventDefault();
        paused = !paused;
        if (message) {
          message.textContent = paused ? 'Carousel motion paused.' : 'Carousel motion playing.';
        }
        setPlayback();
      }
    };

    const onPreferenceChange = () => {
      if (preference.matches) {
        cardEls.forEach((el) => el?.classList.remove(styles.ready));
        velocity = 0;
      }
      setPlayback();
      render();
    };

    track.addEventListener('pointerdown', onPointerDown);
    track.addEventListener('pointermove', onPointerMove);
    track.addEventListener('pointerup', release);
    track.addEventListener('pointerleave', onPointerLeave);
    track.addEventListener('pointercancel', onPointerCancel);
    track.addEventListener('lostpointercapture', release);
    track.addEventListener('click', onClick);
    track.addEventListener('keydown', onKeyDown);
    preference.addEventListener('change', onPreferenceChange);
    document.addEventListener('visibilitychange', setPlayback);

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(stage);
    resize();

    let intersectionObserver: IntersectionObserver | null = null;
    if ('IntersectionObserver' in window) {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          visible = Boolean(entries[0]?.isIntersecting);
          setPlayback();
        },
        { threshold: 0.1 }
      );
      intersectionObserver.observe(stage);
    } else {
      visible = true;
      setPlayback();
    }

    return () => {
      resizeObserver.disconnect();
      intersectionObserver?.disconnect();
      track.removeEventListener('pointerdown', onPointerDown);
      track.removeEventListener('pointermove', onPointerMove);
      track.removeEventListener('pointerup', release);
      track.removeEventListener('pointerleave', onPointerLeave);
      track.removeEventListener('pointercancel', onPointerCancel);
      track.removeEventListener('lostpointercapture', release);
      track.removeEventListener('click', onClick);
      track.removeEventListener('keydown', onKeyDown);
      preference.removeEventListener('change', onPreferenceChange);
      document.removeEventListener('visibilitychange', setPlayback);
      video.removeEventListener('loadeddata', onLoadedData);
      video.removeEventListener('error', onError);
      if (raf) cancelAnimationFrame(raf);
      if (clock) clock.cancel();
      if (videoFrame !== null && rVFC.cancelVideoFrameCallback) {
        rVFC.cancelVideoFrameCallback(videoFrame);
      }
      video.pause();
      video.removeAttribute('src');
      video.load();
    };
  }, []);

  return (
    <div ref={stageRef} className={styles.stage}>
      <div
        ref={trackRef}
        className={styles.track}
        role="region"
        aria-label="Local reels video carousel. Drag or use left and right arrow keys to browse. Press Space to pause or resume motion."
        tabIndex={0}
      >
        <div ref={spaceRef} className={styles.cardSpace}>
          {SPRITE_REELS.map((reel, index) => (
            <a
              key={reel.id}
              ref={(el) => {
                cardRefs.current[index] = el;
              }}
              href={`/reels?reel=${reel.id}`}
              draggable={false}
              className={styles.card}
              aria-label={`Watch ${reel.title}`}
            >
              <div
                className={styles.poster}
                style={{
                  backgroundImage: `url("${POSTER_URL}")`,
                  backgroundPosition: `${(index % 5) * 25}% ${Math.floor(index / 5) * 100}%`,
                }}
              />
              <canvas
                ref={(el) => {
                  canvasRefs.current[index] = el;
                }}
                width={256}
                height={360}
                className={styles.tile}
              />
              <span className={styles.playDot} aria-hidden="true">
                <svg viewBox="0 0 12 14">
                  <path fill="currentColor" d="M1 1v12l10-6Z" />
                </svg>
              </span>
            </a>
          ))}
        </div>
      </div>
      <span ref={messageRef} className={styles.srOnly} aria-live="polite" />
    </div>
  );
}
