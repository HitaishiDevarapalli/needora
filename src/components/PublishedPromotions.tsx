'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DEFAULT_CITY } from '@/lib/preferences';
import { ArrowUpRight, TicketPercent } from 'lucide-react';

/** Banners by Needora, campaigns by partners for the customer's city, and offer codes. */
export default function PublishedPromotions({ city = '' }: { city?: string }) {
  const [data, setData] = useState<{
    banners: Record<string, any>[];
    offers: Record<string, any>[];
    campaigns: Record<string, any>[];
  }>({ banners: [], offers: [], campaigns: [] });

  useEffect(() => {
    let active = true;
    const load = () => {
      if (document.visibilityState !== 'visible') return;
      void fetch('/api/marketplace/promotions', { cache: 'no-store' })
        .then(async (response) => {
          if (!response.ok) throw new Error('Unavailable');
          return response.json();
        })
        .then((body) => {
          if (active) setData(body.previewMode ? { banners: [], offers: [], campaigns: [] } : { campaigns: [], ...body });
        })
        .catch(() => {
          if (active) setData({ banners: [], offers: [], campaigns: [] });
        });
    };
    load();
    const timer = setInterval(load, 300000);
    window.addEventListener('focus', load);
    window.addEventListener('storage', load);
    window.addEventListener('needora_portal_sync', load);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener('focus', load);
      window.removeEventListener('storage', load);
      window.removeEventListener('needora_portal_sync', load);
    };
  }, []);

  // Without a chosen place there is nothing to match, so every campaign shows.
  const here = city === DEFAULT_CITY ? '' : city.split(',')[0].trim().toLowerCase();
  const campaigns = data.campaigns.filter((row) => !here || !row.city || here.includes(row.city.trim().toLowerCase()) || row.city.trim().toLowerCase().includes(here));
  const banners = [...data.banners, ...campaigns];
  if (!banners.length && !data.offers.length) return null;

  return (
    <div className="mt-8">
      <div className="premium-container">
        <div className="section-heading">
          <div>
            <span className="eyebrow">LOCAL OFFERS</span>
            <h2>A little more to discover.</h2>
          </div>
          <Link className="text-arrow" href="/offers">
            Current offers <ArrowUpRight size={17} />
          </Link>
        </div>

        {banners.length > 0 && (
          <div className="mb-8 grid gap-6 md:grid-cols-2">
            {banners.map((row) => (
              <article
                key={row.id}
                className="overflow-hidden rounded-3xl border border-[rgba(6,43,42,0.16)] bg-white shadow-sm transition hover:border-[#062B2A]/40"
              >
                {row.image_url && (
                  <img
                    src={row.image_url}
                    alt=""
                    className="h-52 w-full object-cover"
                    loading="lazy"
                  />
                )}
                <div className="p-6 md:p-8">
                  {row.business && <p className="mb-2 text-sm text-[#546C68]">Sponsored by {row.business}</p>}
                  <h3 className="font-serif text-2xl font-semibold text-[#062B2A]">
                    {row.headline}
                  </h3>
                  {row.subtext && (
                    <p className="mt-3 text-sm leading-relaxed text-[#546C68]">{row.subtext}</p>
                  )}
                  {row.cta_href && (
                    <Link className="text-arrow mt-5" href={row.cta_href}>
                      {row.cta_label || 'Explore'} <ArrowUpRight size={16} />
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}

        {data.offers.length > 0 && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {data.offers.map((row) => (
              <article
                key={row.id}
                className="rounded-2xl border border-[rgba(6,43,42,0.16)] bg-white p-6 shadow-sm transition hover:border-[#062B2A]/40"
              >
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#F5F8F6] text-[#062B2A]">
                  <TicketPercent size={22} />
                </div>
                <h3 className="mt-4 font-serif text-xl font-semibold text-[#062B2A]">
                  {row.title}
                </h3>
                <p className="mt-2 text-sm text-[#546C68] tabular-nums">
                  {row.discount_type === 'percentage'
                    ? `${row.discount_value}%`
                    : `₹${row.discount_value}`}{' '}
                  off · minimum ₹{row.min_order_inr}
                </p>
                <p className="mt-3 inline-block rounded-lg border border-[#062B2A]/20 bg-[#F5F8F6] px-3 py-1 font-mono text-xs font-bold tracking-widest text-[#062B2A]">
                  {row.code}
                </p>
                <p className="mt-3 text-xs text-[#546C68]">
                  {row.retailer_id ? 'Selected store only. ' : ''}
                  {row.valid_until
                    ? `Valid until ${new Date(row.valid_until).toLocaleDateString('en-IN')}. `
                    : ''}
                  Eligibility checked at checkout.
                </p>
                <Link
                  href={row.retailer_id ? `/shops/${row.retailer_id}` : '/products'}
                  className="text-arrow mt-4"
                >
                  Browse eligible products <ArrowUpRight size={15} />
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
