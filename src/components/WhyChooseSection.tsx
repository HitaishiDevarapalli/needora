'use client';

import React from 'react';
import NeedoraLogo from '@/components/NeedoraLogo';
import {
  ShieldCheck,
  MessageCircle,
  BadgeIndianRupee,
  Clock,
  Search,
  Utensils,
  ShoppingBag,
  CalendarCheck2,
} from 'lucide-react';

export default function WhyChooseSection() {
  const features = [
    {
      title: 'Verified Local Providers',
      desc: 'Checked business addresses, phone numbers, and real customer reviews.',
      icon: ShieldCheck,
      iconClass: 'bg-brand-50 text-brand-600 border-brand-100',
    },
    {
      title: 'Zero Middleman Fees',
      desc: 'Connect directly with shops and professionals — no hidden markups.',
      icon: BadgeIndianRupee,
      iconClass: 'bg-accent-50 text-accent-600 border-accent-100',
    },
    {
      title: 'Direct WhatsApp Alerts',
      desc: 'Merchants receive instant SMS and WhatsApp alerts for faster replies.',
      icon: MessageCircle,
      iconClass: 'bg-accent-50 text-accent-600 border-accent-100',
    },
    {
      title: 'Fast Neighborhood Reach',
      desc: 'Filter pros right in your locality for same-day visits or pickups.',
      icon: Clock,
      iconClass: 'bg-brand-50 text-brand-600 border-brand-100',
    },
  ];

  return (
    <section
      id="why-choose"
      className="py-16 bg-white overflow-hidden border-t border-slate-100"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Column */}
          <div className="lg:col-span-7 flex flex-col">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mb-3">
              Why neighborhoods trust Needora
            </h2>
            <p className="text-sm sm:text-base text-slate-600 max-w-xl mb-8 leading-relaxed">
              Built for direct, transparent connections between local families and trusted neighborhood businesses.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {features.map((feat) => {
                const IconComponent = feat.icon;
                return (
                  <div
                    key={feat.title}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-start gap-4"
                  >
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border ${feat.iconClass}`}
                    >
                      <IconComponent className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm sm:text-base font-bold text-slate-900 mb-1">
                        {feat.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {feat.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Needora Website Preview & Direct Web Access */}
          <div className="lg:col-span-5 relative flex flex-col items-center justify-center">
            <div className="w-full max-w-sm bg-brand-50/70 border border-brand-100 rounded-2xl p-6 flex flex-col items-center">
              <div className="w-full max-w-[280px] bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden">
                {/* Browser Top Bar */}
                <div className="bg-slate-900 px-3 py-2 flex items-center gap-2">
                  <div className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-rose-400" />
                    <span className="w-2 h-2 rounded-full bg-amber-400" />
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  </div>
                  <div className="flex-1 bg-slate-800 rounded-md px-2 py-0.5 text-[10px] text-slate-300 truncate text-center">
                    needora-theta.vercel.app
                  </div>
                </div>

                <div className="p-4 flex flex-col text-left space-y-3">
                  <div className="flex items-center justify-between">
                    <NeedoraLogo variant="light" size="sm" className="!h-6" />
                    <span className="w-2 h-2 rounded-full bg-accent-500" />
                  </div>

                  <div className="text-xs font-bold text-slate-800 leading-tight">
                    Find trusted local services near you
                  </div>

                  <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-[11px] text-slate-400">
                    <Search className="w-3 h-3 text-slate-400" />
                    <span>Search nearby pros...</span>
                  </div>

                  <div className="grid grid-cols-4 gap-2 pt-1 text-center">
                    <div className="flex flex-col items-center">
                      <div className="w-8 h-8 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
                        <Utensils className="w-4 h-4" />
                      </div>
                      <span className="text-[10px] text-slate-600 mt-1 font-medium">
                        Food
                      </span>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="w-8 h-8 rounded-xl bg-accent-50 text-accent-600 flex items-center justify-center">
                        <ShoppingBag className="w-4 h-4" />
                      </div>
                      <span className="text-[10px] text-slate-600 mt-1 font-medium">
                        Shops
                      </span>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="w-8 h-8 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
                        <CalendarCheck2 className="w-4 h-4" />
                      </div>
                      <span className="text-[10px] text-slate-600 mt-1 font-medium">
                        Services
                      </span>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center text-xs font-bold">
                        +
                      </div>
                      <span className="text-[10px] text-slate-600 mt-1 font-medium">
                        More
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <p className="text-xs font-semibold text-slate-700 mt-5 mb-3 text-center">
                Works instantly on any browser — no app install needed
              </p>

              <div className="flex flex-wrap items-center justify-center gap-2.5 w-full">
                <a
                  href="/explore"
                  className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-brand-600 text-white hover:bg-brand-700 transition-colors shadow-xs text-xs font-bold"
                >
                  Explore Services
                </a>
                <a
                  href="/listing"
                  className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-800 hover:bg-slate-50 transition-colors shadow-xs text-xs font-bold"
                >
                  List Business Free
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
