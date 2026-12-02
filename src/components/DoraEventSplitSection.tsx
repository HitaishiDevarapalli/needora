'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Calendar, ArrowRight, Store, Wrench, ShieldCheck } from 'lucide-react';
import { LOCAL_EVENTS } from '@/data/futuristicCatalog';

export default function DoraEventSplitSection() {
  const [liveEvents, setLiveEvents] = useState<any[]>([]);

  useEffect(() => {
    fetch('/api/discovery', { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => {
        if (json.dbConnected && Array.isArray(json.events)) {
          setLiveEvents(json.events);
        }
      })
      .catch(() => {});
  }, []);

  const displayedEvents = (liveEvents.length > 0 ? liveEvents : LOCAL_EVENTS).slice(0, 2);

  return (
    <section className="py-10 bg-white border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Published Local Events Column */}
          <div className="lg:col-span-7 bg-slate-50/70 rounded-2xl border border-slate-200/80 p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-navy-900">
                  Upcoming Local Events
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Community showcases, exhibitions, and verified store offers
                </p>
              </div>
              <Link
                href="/events"
                className="inline-flex items-center gap-1 text-xs font-semibold text-navy-900 hover:text-brand-600"
              >
                <span>All Events</span>
                <ArrowRight className="w-3.5 h-3.5 text-brand-500" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {displayedEvents.map((evt) => (
                <Link
                  key={evt.id}
                  href="/events"
                  className="bg-white rounded-xl border border-slate-200/80 p-4 hover:border-navy-300 hover:shadow-xs transition-all space-y-2"
                >
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-brand-600">
                    <Calendar className="w-3 h-3" />
                    {evt.category}
                  </span>
                  <h3 className="text-sm font-bold text-navy-900 line-clamp-1">{evt.title}</h3>
                  <p className="text-xs text-slate-500 line-clamp-1">
                    {evt.venue}, {evt.city}
                  </p>
                  {evt.offerTag && (
                    <span className="inline-block px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-semibold">
                      {evt.offerTag}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          </div>

          {/* Separated Partner Programs Entry */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-6 flex flex-col justify-between space-y-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5" /> Partner With Needora
              </span>
              <h2 className="font-display text-lg sm:text-xl font-bold text-navy-900 mt-1">
                Grow Your Store or Service Practice
              </h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Apply using your existing Needora customer account &mdash; no duplicate registration needed.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Link
                href="/partner/retailer"
                className="p-3.5 rounded-xl border border-slate-200 hover:border-brand-400 hover:bg-brand-50/40 transition-colors space-y-1"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-navy-900">
                  <Store className="w-4 h-4 text-brand-500" />
                  <span>Retailer Partner</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  List shop, inventory &amp; receive orders.
                </p>
              </Link>

              <Link
                href="/partner/service"
                className="p-3.5 rounded-xl border border-slate-200 hover:border-navy-400 hover:bg-slate-50 transition-colors space-y-1"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-navy-900">
                  <Wrench className="w-4 h-4 text-navy-700" />
                  <span>Service Partner</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Receive matched local requests &amp; agreements.
                </p>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
