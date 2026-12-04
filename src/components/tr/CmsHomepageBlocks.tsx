'use client';

import React from 'react';
import Link from 'next/link';
import { Scale, Tag, Calendar, Sparkles, ArrowRight, Smartphone, CheckCircle2 } from 'lucide-react';
import { useCms } from '@/context/CmsContext';
import { RevealOnScroll } from '@/components/ui/MotionPrimitives';
import NeedoraLogo from '@/components/NeedoraLogo';

export function CmsTopPromoStrip() {
  const { cms, isPreviewMode } = useCms();
  return (
    <div className="bg-[#101A43] text-white text-xs py-2 px-4 border-b border-[#18275B]">
      <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-medium">
          {isPreviewMode && (
            <span className="rounded bg-[#FF681E] px-2 py-0.5 text-[10px] font-extrabold uppercase">
              CMS DRAFT PREVIEW
            </span>
          )}
          <span>{cms.promoBannerText}</span>
        </div>
        <Link
          href={cms.promoBannerHref || '/offers'}
          className="inline-flex items-center gap-1 font-bold text-[#FF681E] hover:underline"
        >
          View Offers <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}

export function CmsDiscoveryExtensionSections() {
  const { cms } = useCms();
  const isEnabled = (key: string) => {
    const found = cms.sections.find((s) => s.key === key);
    return found ? found.enabled : true;
  };

  return (
    <>
      {/* 6. Compare Local Prices Strip */}
      {isEnabled('compare_prices') && (
        <RevealOnScroll>
          <section className="py-12 px-4 bg-[#F0EEFF]">
            <div className="mx-auto max-w-7xl rounded-3xl border border-[#E8EAF0] bg-white p-7 md:p-10 flex flex-col md:flex-row items-center justify-between gap-6 shadow-sm">
              <div className="max-w-xl">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F0EEFF] px-3 py-1 text-xs font-bold text-[#101A43]">
                  <Scale className="h-3.5 w-3.5 text-[#FF681E]" /> COMPARE LOCAL PRICES
                </span>
                <h2 className="mt-3 font-display text-2xl md:text-3xl font-extrabold text-[#101A43]">
                  Compare Multiple Local Sellers Side-by-Side
                </h2>
                <p className="mt-2 text-sm text-[#70778A]">
                  Check real store warranties, delivery times, and lowest verified neighbourhood prices before visiting or ordering.
                </p>
              </div>
              <Link
                href="/compare"
                className="shrink-0 inline-flex items-center gap-2 rounded-xl bg-[#101A43] hover:bg-[#18275B] px-6 py-3.5 text-sm font-bold text-white"
              >
                <Scale className="h-4 w-4 text-[#FF681E]" /> Compare Prices Now
              </Link>
            </div>
          </section>
        </RevealOnScroll>
      )}

      {/* 8 & 9. Trending Offers & Upcoming Local Events */}
      {(isEnabled('trending_offers') || isEnabled('upcoming_events')) && (
        <RevealOnScroll>
          <section className="py-12 px-4 bg-[#F7F8FC]">
            <div className="mx-auto max-w-7xl grid gap-6 md:grid-cols-2">
              {isEnabled('trending_offers') && (
                <div className="rounded-3xl border border-[#E8EAF0] bg-white p-7 flex flex-col justify-between shadow-sm">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase text-[#FF681E]">
                      <Tag className="h-4 w-4" /> Trending Local Offers
                    </span>
                    <h3 className="mt-2 font-display text-2xl font-extrabold text-[#101A43]">
                      Use Code NEEDORA10 &amp; Save Locally
                    </h3>
                    <p className="mt-1.5 text-xs text-[#70778A]">
                      Verified coupons across electronics, home services, beauty salons &amp; lifestyle stores.
                    </p>
                  </div>
                  <Link
                    href="/offers"
                    className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#101A43] hover:text-[#FF681E]"
                  >
                    Browse All Offers &amp; Coupons <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              )}

              {isEnabled('upcoming_events') && (
                <div className="rounded-3xl border border-[#E8EAF0] bg-white p-7 flex flex-col justify-between shadow-sm">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase text-[#16865C]">
                      <Calendar className="h-4 w-4" /> Upcoming Local Events
                    </span>
                    <h3 className="mt-2 font-display text-2xl font-extrabold text-[#101A43]">
                      Mega Electronics &amp; Local Bazaar Expo
                    </h3>
                    <p className="mt-1.5 text-xs text-[#70778A]">
                      Discover live store showcases, workshops &amp; spot festive discounts happening near your city.
                    </p>
                  </div>
                  <Link
                    href="/events/vijayawada-2026"
                    className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#101A43] hover:text-[#FF681E]"
                  >
                    Reserve Free Pass <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              )}
            </div>
          </section>
        </RevealOnScroll>
      )}

      {/* 11 & 13. Recommended For You & Responsive Experience Promo */}
      {isEnabled('mobile_promo') && (
        <RevealOnScroll>
          <section className="py-12 px-4 bg-white">
            <div className="mx-auto max-w-7xl rounded-3xl bg-[#101A43] text-white p-8 md:p-10 flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="space-y-3 max-w-xl">
                <NeedoraLogo variant="dark" size="lg" />
                <h2 className="font-display text-2xl md:text-3xl font-extrabold">
                  {cms.heroHeadline}
                </h2>
                <p className="text-xs md:text-sm text-slate-300">{cms.heroDescription}</p>
                <div className="flex flex-wrap gap-4 pt-1 text-xs font-semibold text-emerald-300">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4" /> Verified Shops
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4" /> Service Booking
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4" /> Dora AI Search
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/dashboard/customer"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#FF681E] hover:bg-[#F15A16] px-5 py-3 text-xs font-bold text-white"
                >
                  <Smartphone className="h-4 w-4" /> Customer Hub
                </Link>
                <Link
                  href="/how-it-works"
                  className="inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 px-5 py-3 text-xs font-bold text-white"
                >
                  How Needora Works
                </Link>
              </div>
            </div>
          </section>
        </RevealOnScroll>
      )}
    </>
  );
}
