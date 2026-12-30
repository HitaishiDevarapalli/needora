'use client';

import { cleanSlug } from '@/lib/urls';
import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, ChevronLeft, ChevronRight, Truck } from 'lucide-react';

interface DealItem {
  id: string;
  slug: string;
  name: string;
  category: string;
  price: number;
  originalPrice: number;
  discountPct: number;
  image: string;
  city: string;
  isFoodOrGrocery: boolean;
}

const FALLBACK_DEALS: DealItem[] = [
  {
    id: '33333333-3333-4333-8333-333333333003',
    slug: 'studio-anc-wireless-headphones',
    name: 'Acoustic Pro ANC Wireless Headphones',
    category: 'Electronics',
    price: 8990,
    originalPrice: 12990,
    discountPct: 31,
    image: '/images/catalog/electronics-headphones.jpg',
    city: 'Nidamanuru',
    isFoodOrGrocery: false,
  },
  {
    id: '33333333-3333-4333-8333-333333333001',
    slug: 'daikin-inverter-split-ac-1-5-ton',
    name: 'Daikin 1.5 Ton 5-Star Inverter Split AC',
    category: 'Electronics',
    price: 42990,
    originalPrice: 58400,
    discountPct: 26,
    image: '/images/catalog/electronics-daikin-ac.webp',
    city: 'Nidamanuru',
    isFoodOrGrocery: false,
  },
  {
    id: '33333333-3333-4333-8333-333333333002',
    slug: 'sony-55-inch-4k-bravia-smart-tv',
    name: 'Sony Bravia 55" 4K Ultra HD Google TV',
    category: 'Electronics',
    price: 54990,
    originalPrice: 74900,
    discountPct: 27,
    image: '/images/catalog/electronics-smart-tv.jpg',
    city: 'Nidamanuru',
    isFoodOrGrocery: false,
  },
  {
    id: '33333333-3333-4333-8333-333333333004',
    slug: 'nidamanuru-organic-harvest-basket',
    name: 'Weekly Organic Farm Harvest Basket (6 kg)',
    category: 'Groceries',
    price: 590,
    originalPrice: 720,
    discountPct: 18,
    image: '/images/catalog/grocery-organic-basket.webp',
    city: 'Nidamanuru',
    isFoodOrGrocery: true,
  },
  {
    id: '33333333-3333-4333-8333-333333333005',
    slug: 'guntur-spices-and-millets-combo',
    name: 'Guntur Spice & Foxtail Millet Pantry Pack',
    category: 'Groceries',
    price: 840,
    originalPrice: 990,
    discountPct: 15,
    image: '/images/catalog/grocery-spices-grains.webp',
    city: 'Nidamanuru',
    isFoodOrGrocery: true,
  },
  {
    id: '33333333-3333-4333-8333-333333333006',
    slug: 'royal-andhra-dum-biryani-family-pack',
    name: 'Royal Andhra Dum Biryani Family Handi',
    category: 'Restaurants',
    price: 780,
    originalPrice: 880,
    discountPct: 11,
    image: '/images/catalog/dining-dum-biryani.webp',
    city: 'Vijayawada',
    isFoodOrGrocery: true,
  },
];

function buildFallbackDeals(): DealItem[] {
  return FALLBACK_DEALS;
}

export default function HotDealsShowcase({
  products = [],
  loading = false,
}: {
  products?: Record<string, any>[];
  loading?: boolean;
}) {
  const router = useRouter();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});
  const [notice, setNotice] = useState('');

  const deals = useMemo<DealItem[]>(() => {
    const mapped: DealItem[] = products
      .filter((p) => p && (p.id || p.slug))
      .map((p) => {
        const price = Number(p.price ?? p.base_price ?? 0);
        const mrp = Number(p.originalPrice ?? p.mrp ?? price);
        const discountPct = mrp > price && price > 0 ? Math.round(((mrp - price) / mrp) * 100) : 0;
        const cat = String(p.category || '');
        const rawImg = typeof p.image === 'string' && p.image.trim() ? p.image.trim() : '';
        const img = rawImg || '/images/catalog/grocery-spices-grains.webp';
        return {
          id: String(p.id),
          slug: String(p.slug || p.id),
          name: String(p.name || p.product_name || 'Local Find'),
          category: cat,
          price,
          originalPrice: mrp,
          discountPct,
          image: img,
          city: String(p.shopCity || 'Nidamanuru'),
          isFoodOrGrocery: /grocer|restaurant|food|spice|coffee/i.test(cat),
        };
      });

    const fallback = buildFallbackDeals().filter(
      (f) => !mapped.some((m) => m.id === f.id || m.slug === f.slug)
    );
    const combined = [...mapped, ...fallback].filter((d) => d.price > 0);
    combined.sort((a, b) => b.discountPct - a.discountPct);
    return combined.slice(0, 10);
  }, [products]);

  const scrollTrack = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction * Math.max(260, el.clientWidth * 0.72),
      behavior: 'smooth',
    });
  };

  const handleAddToCart = async (item: DealItem) => {
    if (addingId) return;
    setAddingId(item.id);
    setNotice('');
    try {
      const response = await fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add',
          productId: item.id,
          quantity: 1,
        }),
      });
      if (response.status === 401) {
        router.push(`/login?next=${encodeURIComponent('/products/' + cleanSlug(item.slug))}`);
        return;
      }
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(data?.error || 'Could not add item to bag.');
      }
      setAddedIds((prev) => ({ ...prev, [item.id]: true }));
      setNotice(`Added "${item.name}" to your shopping bag.`);
      window.dispatchEvent(new Event('needora_cart_update'));
      window.setTimeout(() => {
        setAddedIds((prev) => ({ ...prev, [item.id]: false }));
      }, 2200);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to add item right now.');
    } finally {
      setAddingId(null);
    }
  };

  return (
    <section
      aria-labelledby="hot-deals-heading"
      className="bg-white py-10 sm:py-12 border-b border-[#062B2A]/12"
    >
      <div className="premium-container">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-[#0B7268]">
              LOWEST PRICE OFFERS
            </span>
            <h2
              id="hot-deals-heading"
              className="mt-1 font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-[#2C4643]"
            >
              Hot Deals from Our Store
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#546C68]">
              Crazy deals, trusted sellers, grab them before they&apos;re gone.
            </p>
          </div>

          <Link
            href="/products"
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#062B2A] hover:text-[#0B7268] transition-colors"
          >
            <span>View All</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>

        {notice && (
          <p
            role="status"
            className="mb-4 rounded-xl border border-[#062B2A]/15 bg-[#F5F8F6] px-4 py-2 text-xs font-semibold text-[#062B2A]"
          >
            {notice}
          </p>
        )}

        <div className="relative">
          <button
            type="button"
            onClick={() => scrollTrack(-1)}
            aria-label="Scroll hot deals left"
            className="hidden sm:flex absolute -left-4 top-[42%] z-10 h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#062B2A]/20 bg-white text-[#062B2A] shadow-md transition hover:border-[#0B7268] hover:bg-[#F5F8F6] cursor-pointer"
          >
            <ChevronLeft size={18} />
          </button>

          <button
            type="button"
            onClick={() => scrollTrack(1)}
            aria-label="Scroll hot deals right"
            className="hidden sm:flex absolute -right-4 top-[42%] z-10 h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#062B2A]/20 bg-white text-[#062B2A] shadow-md transition hover:border-[#0B7268] hover:bg-[#F5F8F6] cursor-pointer"
          >
            <ChevronRight size={18} />
          </button>

          <div
            ref={trackRef}
            className="flex gap-4 overflow-x-auto no-scrollbar scroll-smooth pb-2 snap-x snap-mandatory"
          >
            {loading && !deals.length
              ? Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="w-[215px] sm:w-[222px] shrink-0 rounded-2xl border border-[#062B2A]/12 bg-[#F5F8F6]/40 p-3 animate-pulse"
                  >
                    <div className="aspect-square rounded-xl bg-[#F5F8F6]" />
                    <div className="mt-3 h-4 w-4/5 rounded bg-[#F5F8F6]" />
                    <div className="mt-2 h-4 w-1/2 rounded bg-[#F5F8F6]" />
                  </div>
                ))
              : deals.map((item) => {
                  const isAdded = Boolean(addedIds[item.id]);
                  const isBusy = addingId === item.id;
                  return (
                    <article
                      key={item.id}
                      className="group w-[208px] sm:w-[220px] shrink-0 snap-start rounded-2xl border border-[#062B2A]/15 bg-white p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0B7268]/50 hover:shadow-[0_14px_30px_-18px_rgba(6,43,42,0.35)] flex flex-col"
                    >
                      <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-[#062B2A]/10 bg-[#F5F8F6]/45">
                        {item.isFoodOrGrocery && (
                          <span
                            title="Vegetarian / Fresh pantry"
                            className="absolute left-2 top-2 z-10 inline-flex h-4 w-4 items-center justify-center rounded-[3px] border border-[#2E487D] bg-white"
                          >
                            <span className="h-2 w-2 rounded-full bg-[#2E487D]" />
                          </span>
                        )}

                        {item.discountPct > 0 && (
                          <div className="absolute right-2 top-0 z-10">
                            <div
                              className="bg-[#0B7268] px-2 pt-1.5 pb-2.5 text-center text-[11px] font-extrabold leading-tight text-white shadow-sm"
                              style={{
                                clipPath:
                                  'polygon(0 0, 100% 0, 100% 100%, 82% 86%, 64% 100%, 48% 86%, 32% 100%, 16% 86%, 0 100%)',
                              }}
                            >
                              {item.discountPct}%
                            </div>
                          </div>
                        )}

                        <Link
                          href={`/products/${cleanSlug(item.slug)}`}
                          className="block h-full w-full"
                          aria-label={item.name}
                        >
                          <img
                            src={item.image}
                            alt={item.name}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        </Link>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleAddToCart(item)}
                          className={`absolute bottom-2 right-2 z-10 inline-flex items-center gap-1 rounded-full px-3.5 py-1 text-[11px] font-bold tracking-wide text-white shadow-md transition cursor-pointer disabled:opacity-60 ${
                            isAdded
                              ? 'bg-[#2E487D]'
                              : 'bg-[#062B2A] hover:bg-[#0B7268]'
                          }`}
                        >
                          {isAdded ? (
                            <>
                              <Check size={12} strokeWidth={3} />
                              <span>ADDED</span>
                            </>
                          ) : isBusy ? (
                            <span>...</span>
                          ) : (
                            <span>ADD</span>
                          )}
                        </button>
                      </div>

                      <div className="mt-3 flex flex-1 flex-col justify-between">
                        <Link
                          href={`/products/${cleanSlug(item.slug)}`}
                          className="line-clamp-2 text-[13px] font-semibold leading-snug text-[#2C4643] hover:text-[#0B7268] transition-colors min-h-[2.45rem]"
                        >
                          {item.name}
                        </Link>

                        <div className="mt-2">
                          <div className="flex items-baseline gap-2">
                            <span className="text-[15px] font-extrabold text-[#2C4643] tabular-nums">
                              ₹{item.price.toLocaleString('en-IN')}
                            </span>
                            {item.originalPrice > item.price && (
                              <span className="text-xs text-[#546C68]/70 line-through tabular-nums">
                                ₹{item.originalPrice.toLocaleString('en-IN')}
                              </span>
                            )}
                          </div>

                          <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#062B2A]">
                            <Truck size={14} className="shrink-0 text-[#0B7268]" />
                            <span className="truncate">Free Local Delivery · {item.city}</span>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
          </div>
        </div>
      </div>
    </section>
  );
}
