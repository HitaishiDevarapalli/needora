'use client';

import React, { useState } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import OneEventBanner from '@/components/OneEventBanner';
import { LOCAL_EVENTS } from '@/data/futuristicCatalog';
import { Calendar, MapPin, Ticket, CheckCircle2 } from 'lucide-react';

export default function EventsPage() {
  const [claimedIds, setClaimedIds] = useState<Record<string, boolean>>({});

  const toggleClaim = (id: string) => {
    setClaimedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      <main className="flex-1">
        <OneEventBanner />

        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="mb-8">
            <span className="inline-flex items-center gap-2 text-xs font-bold text-brand-600 uppercase tracking-wider">
              <Ticket className="w-4 h-4" /> All Access Local Experiences
            </span>
            <h1 className="font-display text-3xl font-bold text-navy-900 mt-1">
              Upcoming Neighborhood Events &amp; Partner Offers
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Claim zero-fee community event passes and store vouchers directly across your city.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {LOCAL_EVENTS.map((evt) => {
              const claimed = !!claimedIds[evt.id];
              return (
                <div
                  key={evt.id}
                  className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-card hover:shadow-glass transition-all flex flex-col sm:flex-row"
                >
                  <div className="sm:w-52 h-48 sm:h-auto relative shrink-0 bg-slate-100">
                    <img
                      src={evt.image}
                      alt={evt.title}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-[11px] font-bold text-navy-900">
                      {evt.category}
                    </span>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700 text-[11px] font-bold mb-2">
                        {evt.offerTag}
                      </span>
                      <h2 className="text-lg font-bold text-navy-900">{evt.title}</h2>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        {evt.description}
                      </p>

                      <div className="mt-3 space-y-1 text-xs text-slate-500">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-brand-500" />
                          <span>{evt.date}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-brand-500" />
                          <span>{evt.venue}</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-emerald-700">
                        {evt.passesLeft} All-Access passes left
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleClaim(evt.id)}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                          claimed
                            ? 'bg-emerald-600 text-white'
                            : 'bg-navy-900 hover:bg-brand-600 text-white'
                        }`}
                      >
                        {claimed && <CheckCircle2 className="w-3.5 h-3.5" />}
                        <span>{claimed ? 'Pass Claimed' : 'Get Free Pass'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
