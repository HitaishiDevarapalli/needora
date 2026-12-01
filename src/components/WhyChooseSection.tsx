'use client';

import React from 'react';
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

          {/* Right Column: Mobile Companion Preview & Fixed App Store Links */}
          <div className="lg:col-span-5 relative flex flex-col items-center justify-center">
            <div className="w-full max-w-sm bg-brand-50/70 border border-brand-100 rounded-2xl p-6 flex flex-col items-center">
              <div className="w-[240px] bg-slate-900 rounded-[36px] p-2.5 shadow-xl border-2 border-slate-800">
                <div className="w-16 h-3 bg-slate-800 rounded-full mx-auto mb-2.5" />

                <div className="bg-white rounded-[28px] overflow-hidden p-4 flex flex-col text-left space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <div className="w-6 h-6 rounded-lg bg-brand-600 flex items-center justify-center text-white text-xs font-bold">
                        N
                      </div>
                      <span className="text-xs font-bold text-slate-900">Needora</span>
                    </div>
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

                <div className="w-20 h-1 bg-slate-700 rounded-full mx-auto mt-2.5" />
              </div>

              <p className="text-xs font-semibold text-slate-700 mt-5 mb-3">
                Get the Needora mobile app
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3 w-full">
                <a
                  href="https://play.google.com/store/apps"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 px-4 py-2 rounded-xl bg-slate-900 text-white hover:bg-slate-800 transition-colors shadow-xs text-left"
                >
                  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                    <path d="M3.609 1.814L13.793 12 3.61 22.186c-.347-.318-.61-.798-.61-1.396V3.21c0-.598.263-1.078.61-1.396zM15.207 13.414l2.766 2.766-12.75 7.37c-.36.208-.737.242-1.05.132l11.034-10.268zm0-2.828L4.173.318C4.486.208 4.863.242 5.223.45l12.75 7.37-2.766 2.766zm1.414 1.414l3.757 2.174c1.096.634 1.096 1.674 0 2.308l-3.757 2.174-2.121-2.121 2.121-2.535z" />
                  </svg>
                  <div>
                    <div className="text-[9px] uppercase tracking-wider text-slate-400 leading-none">
                      GET IT ON
                    </div>
                    <div className="text-xs font-bold leading-tight">Google Play</div>
                  </div>
                </a>

                <a
                  href="https://www.apple.com/in/app-store/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 px-4 py-2 rounded-xl bg-slate-900 text-white hover:bg-slate-800 transition-colors shadow-xs text-left"
                >
                  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.63-.78 1.06-1.87.94-2.97-1 .04-2.14.65-2.81 1.43-.59.68-1.11 1.77-.97 2.83 1.11.09 2.22-.52 2.84-1.29z" />
                  </svg>
                  <div>
                    <div className="text-[9px] uppercase tracking-wider text-slate-400 leading-none">
                      Download on the
                    </div>
                    <div className="text-xs font-bold leading-tight">App Store</div>
                  </div>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
