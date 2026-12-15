'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, TicketPercent } from 'lucide-react';

export default function PublishedPromotions() {
  const [data, setData] = useState<{
    banners: Record<string, any>[];
    offers: Record<string, any>[];
  }>({ banners: [], offers: [] });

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
          if (active) setData(body);
        })
        .catch(() => {
          if (active) setData({ banners: [], offers: [] });
        });
    };
    load();
    const timer = setInterval(load, 30000);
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

  if (!data.banners.length && !data.offers.length) return null;

  return (
    <section className="border-y border-[#E5E7EB] bg-white py-14 md:py-20">
      <div className="premium-container">
        <div className="section-heading">
          <div>
            <span className="eyebrow">CURATED COMMUNITY PRIVILEGES</span>
            <h2>A little more to discover.</h2>
          </div>
          <Link className="text-arrow" href="/offers">
            Current offers <ArrowUpRight size={17} />
          </Link>
        </div>

        {data.banners.length > 0 && (
          <div className="mb-8 grid gap-6 md:grid-cols-2">
            {data.banners.map((row) => (
              <article
                key={row.id}
                className="overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white shadow-sm transition hover:border-[#000080]/40"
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
                  <h3 className="font-serif text-2xl font-semibold text-[#111827]">
                    {row.headline}
                  </h3>
                  {row.subtext && (
                    <p className="mt-3 text-sm leading-relaxed text-[#525B6B]">{row.subtext}</p>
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
                className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-sm transition hover:border-[#000080]/40"
              >
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF0FA] text-[#000080]">
                  <TicketPercent size={22} />
                </div>
                <h3 className="mt-4 font-serif text-xl font-semibold text-[#111827]">
                  {row.title}
                </h3>
                <p className="mt-2 text-sm text-[#525B6B] tabular-nums">
                  {row.discount_type === 'percentage'
                    ? `${row.discount_value}%`
                    : `₹${row.discount_value}`}{' '}
                  off · minimum ₹{row.min_order_inr}
                </p>
                <p className="mt-3 inline-block rounded-lg border border-[#000080]/20 bg-[#EEF0FA] px-3 py-1 font-mono text-xs font-bold tracking-widest text-[#000080]">
                  {row.code}
                </p>
                <p className="mt-3 text-xs text-[#6B7280]">
                  {row.retailer_id ? 'Selected store only. ' : ''}
                  {row.valid_until
                    ? `Valid until ${new Date(row.valid_until).toLocaleDateString('en-IN')}. `
                    : ''}
                  Eligibility checked at checkout.
                </p>
                <Link
                  href={row.retailer_id ? `/businesses/${row.retailer_id}` : '/products'}
                  className="text-arrow mt-4"
                >
                  Browse eligible products <ArrowUpRight size={15} />
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
