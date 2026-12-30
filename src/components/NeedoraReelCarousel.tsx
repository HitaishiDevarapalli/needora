'use client';

import { cleanSlug } from '@/lib/urls';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronDown, ChevronLeft, ChevronRight, Eye, Play, ShoppingBag } from 'lucide-react';
import NEEDORA_REELS, { type NeedoraReelItem, type NeedoraReelSprite } from '@/data/needoraReels';
import styles from './NeedoraReelCarousel.module.css';

type SpriteReel = NeedoraReelItem & { sprite: NeedoraReelSprite };

const SPRITE_REELS: SpriteReel[] = NEEDORA_REELS.filter(
  (reel): reel is SpriteReel => Boolean(reel.sprite)
).sort((a, b) => a.sprite.index - b.sprite.index);

const VIDEO_URL = SPRITE_REELS[0]?.videoUrl ?? '';
const POSTER_URL = SPRITE_REELS[0]?.thumbnailUrl ?? '';

type LiveMeta = {
  productId?: string;
  productSlug?: string;
  title?: string;
  price?: number;
  mrp?: number;
  imageUrl?: string | null;
  views?: number;
  reelHref?: string;
};

function formatViews(views: number): string {
  if (views >= 1000) return `${(views / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(views);
}

export default function NeedoraReelCarousel({
  products = [],
}: {
  products?: Record<string, unknown>[];
}) {
  const router = useRouter();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const canvasRefs = useRef<(HTMLCanvasElement | null)[]>([]);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const [liveMap, setLiveMap] = useState<Record<string, LiveMeta>>({});
  const [addingId, setAddingId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  // Hydrate with real products (passed from PremiumHome) and product reels from /api/videos
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const videosRes = await fetch('/api/videos?preview=1', { cache: 'no-store' }).catch(() => null);
        const videosJson = videosRes?.ok ? await videosRes.json().catch(() => null) : null;
        const rawVideos = Array.isArray(videosJson?.data) ? videosJson.data : [];
        // Keep product videos only when the API provides reelType
        const productVideos = rawVideos.filter(
          (v: Record<string, unknown>) => !v?.reelType || v.reelType === 'product'
        );

        const productById = new Map<string, Record<string, unknown>>();
        for (const p of products) {
          if (p && typeof p.id === 'string') productById.set(p.id, p);
        }

        const nextMap: Record<string, LiveMeta> = {};
        SPRITE_REELS.forEach((reel, idx) => {
          const vid = productVideos[idx] as Record<string, unknown> | undefined;
          const linkedProduct =
            vid && typeof vid.productId === 'string' ? productById.get(vid.productId) : undefined;
          const fallbackProduct = !linkedProduct && products.length > 0
            ? products[idx % products.length]
            : undefined;
          const prod = linkedProduct || fallbackProduct;
          const price = prod ? Number(prod.price) : NaN;
          const mrp = prod
            ? Number(prod.mrp || prod.compareAtPrice || prod.originalPrice || 0)
            : NaN;
          const views =
            vid && typeof vid.views === 'number' && vid.views > 0 ? vid.views : undefined;
          const img =
            prod && typeof prod.imageUrl === 'string'
              ? prod.imageUrl
              : prod && typeof prod.thumbnailUrl === 'string'
              ? prod.thumbnailUrl
              : prod && Array.isArray(prod.images) && typeof prod.images[0] === 'string'
              ? prod.images[0]
              : null;

          nextMap[reel.id] = {
            productId: prod && typeof prod.id === 'string' ? prod.id : undefined,
            productSlug: prod && typeof prod.slug === 'string' ? prod.slug : undefined,
            title:
              (prod && typeof prod.name === 'string' ? prod.name : undefined) ||
              (vid && typeof vid.title === 'string' ? vid.title : undefined),
            price: Number.isFinite(price) && price > 0 ? price : undefined,
            mrp: Number.isFinite(mrp) && mrp > 0 ? mrp : undefined,
            imageUrl: img,
            views,
            reelHref:
              vid && typeof vid.id === 'string' ? `/reels/${vid.id}` : `/reels?reel=${reel.id}`,
          };
        });

        if (active) setLiveMap(nextMap);
      } catch {
        // Keep clean curated product reel cards
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [products]);

  // Single-decode shared sprite video painted cleanly to each vertical card canvas
  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (preference.matches || !VIDEO_URL) return;

    const video = document.createElement('video');
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = 'none';

    const contexts = canvasRefs.current.map((c) => (c ? c.getContext('2d', { alpha: false }) : null));
    let visible = false;
    let frameId: number | null = null;
    let rafId = 0;
    let lastTime = -1;

    const rVFC = video as HTMLVideoElement & {
      requestVideoFrameCallback?: (cb: () => void) => number;
      cancelVideoFrameCallback?: (id: number) => void;
    };

    const paint = () => {
      if (video.readyState < 2 || !video.videoWidth || preference.matches) return;
      const sw = video.videoWidth / 5;
      const sh = video.videoHeight / 2;
      SPRITE_REELS.forEach((_, i) => {
        const ctx = contexts[i];
        const card = cardRefs.current[i];
        if (!ctx || !card) return;
        try {
          ctx.drawImage(video, (i % 5) * sw, Math.floor(i / 5) * sh, sw, sh, 0, 0, 256, 360);
          card.classList.add(styles.ready);
        } catch {
          // Keep poster visible if canvas draw fails
        }
      });
      lastTime = video.currentTime;
    };

    const queue = () => {
      if (!visible || document.hidden || preference.matches) return;
      if (rVFC.requestVideoFrameCallback) {
        if (frameId !== null) return;
        frameId = rVFC.requestVideoFrameCallback(() => {
          frameId = null;
          paint();
          queue();
        });
      } else if (!rafId) {
        const tick = () => {
          rafId = 0;
          if (!visible || document.hidden) return;
          if (video.currentTime !== lastTime) paint();
          rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
      }
    };

    const sync = () => {
      const shouldRun = visible && !document.hidden && !preference.matches;
      if (shouldRun) {
        if (!video.src) video.src = VIDEO_URL;
        video
          .play()
          .then(() => queue())
          .catch(() => {});
        queue();
      } else {
        video.pause();
        if (frameId !== null && rVFC.cancelVideoFrameCallback) {
          rVFC.cancelVideoFrameCallback(frameId);
          frameId = null;
        }
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      }
    };

    video.addEventListener('loadeddata', () => {
      paint();
      queue();
    });
    document.addEventListener('visibilitychange', sync);
    preference.addEventListener('change', sync);

    const observer =
      'IntersectionObserver' in window
        ? new IntersectionObserver(
            (entries) => {
              visible = Boolean(entries[0]?.isIntersecting);
              sync();
            },
            { threshold: 0.1 }
          )
        : null;

    if (observer) observer.observe(wrapper);
    else {
      visible = true;
      sync();
    }

    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', sync);
      preference.removeEventListener('change', sync);
      if (frameId !== null && rVFC.cancelVideoFrameCallback) rVFC.cancelVideoFrameCallback(frameId);
      if (rafId) cancelAnimationFrame(rafId);
      video.pause();
      video.removeAttribute('src');
      video.load();
    };
  }, []);

  const scrollByCards = (direction: -1 | 1) => {
    scrollerRef.current?.scrollBy({ left: direction * 464, behavior: 'smooth' });
  };

  const handleAddToCart = async (meta: LiveMeta) => {
    if (!meta.productId || addingId) return;
    setAddingId(meta.productId);
    setNotice('');
    try {
      const response = await fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'add', productId: meta.productId, quantity: 1 }),
      });
      if (response.status === 401) {
        router.push(`/login?next=${encodeURIComponent(`/products/${cleanSlug(meta.productSlug || meta.productId)}`)}`);
        return;
      }
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(body?.error || 'Could not add this item to your cart.');
      setNotice(`${meta.title || 'Item'} added to your cart.`);
      window.dispatchEvent(new Event('needora_cart_update'));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not add this item to your cart.');
    } finally {
      setAddingId(null);
    }
  };

  return (
    <div ref={wrapperRef} className={styles.wrapper}>
      {notice && (
        <p role="status" className={styles.notice}>
          {notice}
        </p>
      )}

      <div className={styles.viewport}>
        <button
          type="button"
          onClick={() => scrollByCards(-1)}
          aria-label="Scroll reels left"
          className={`${styles.navArrow} ${styles.navPrev}`}
        >
          <ChevronLeft size={18} />
        </button>

        <div ref={scrollerRef} className={styles.scroller} aria-label="Local video reels">
          {SPRITE_REELS.map((reel, index) => {
            const meta = liveMap[reel.id] || {};
            const href = meta.reelHref || `/reels?reel=${reel.id}`;
            const displayTitle = meta.title || reel.title;
            const hasPrice = typeof meta.price === 'number' && meta.price > 0;
            const hasDiscount =
              hasPrice && typeof meta.mrp === 'number' && meta.mrp > (meta.price as number);
            const discountPct = hasDiscount
              ? Math.round((((meta.mrp as number) - (meta.price as number)) / (meta.mrp as number)) * 100)
              : 0;
            const posterPos = `${(index % 5) * 25}% ${Math.floor(index / 5) * 100}%`;

            return (
              <article
                key={reel.id}
                ref={(el) => {
                  cardRefs.current[index] = el;
                }}
                className={styles.card}
              >
                <Link href={href} className={styles.mediaLink} aria-label={`Watch ${displayTitle}`}>
                  <div
                    className={styles.poster}
                    style={{
                      backgroundImage: `url("${POSTER_URL}")`,
                      backgroundPosition: posterPos,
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
                  <span className={styles.scrim} aria-hidden="true" />

                  <div className={styles.badges}>
                    {discountPct > 0 ? (
                      <span className={styles.discountBadge}>{discountPct}% OFF</span>
                    ) : meta.productId ? (
                      <span className={styles.discountBadge}>PRODUCT</span>
                    ) : null}
                    {meta.views && (
                      <span className={styles.viewsBadge}>
                        <Eye size={11} />
                        {formatViews(meta.views)}
                      </span>
                    )}
                  </div>

                  <span className={styles.playIcon} aria-hidden="true">
                    <Play size={16} fill="currentColor" />
                  </span>

                  <div className={styles.productOverlay}>
                    <div className={styles.thumb}>
                      {meta.imageUrl ? (
                        <img src={meta.imageUrl} alt="" />
                      ) : (
                        <div
                          className={styles.thumbBg}
                          style={{
                            backgroundImage: `url("${POSTER_URL}")`,
                            backgroundPosition: posterPos,
                          }}
                        />
                      )}
                    </div>
                    <div className={styles.meta}>
                      <h3 className={styles.title}>{displayTitle}</h3>
                      <p className={styles.sub}>
                        {hasPrice ? (
                          <>
                            <span>₹{(meta.price as number).toLocaleString('en-IN')}</span>
                            {hasDiscount && (
                              <span className={styles.mrp}>
                                ₹{(meta.mrp as number).toLocaleString('en-IN')}
                              </span>
                            )}
                          </>
                        ) : (
                          <span className={styles.categoryText}>{reel.category}</span>
                        )}
                      </p>
                    </div>
                  </div>
                </Link>

                <div className={styles.actionBar}>
                  {meta.productId ? (
                    <button
                      type="button"
                      className={styles.actionMain}
                      disabled={addingId === meta.productId}
                      onClick={() => void handleAddToCart(meta)}
                    >
                      <ShoppingBag size={13} />
                      <span>{addingId === meta.productId ? 'Adding…' : 'Add to cart'}</span>
                    </button>
                  ) : (
                    <Link href="/products" className={styles.actionMain}>
                      <ShoppingBag size={13} />
                      <span>See products</span>
                    </Link>
                  )}
                  <Link
                    href={href}
                    className={styles.actionSide}
                    aria-label={`Open ${displayTitle}`}
                  >
                    <ChevronDown size={15} />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => scrollByCards(1)}
          aria-label="Scroll reels right"
          className={`${styles.navArrow} ${styles.navNext}`}
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
}
