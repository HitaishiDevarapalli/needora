'use client';

import React, { useEffect, useState } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import PageHead from '@/components/ui/PageHead';
import { Calendar, MapPin, CheckCircle2 } from 'lucide-react';

export default function EventsPage() {
  const [claimedIds, setClaimedIds] = useState<Record<string, boolean>>({});
  const [events, setEvents] = useState<any[]>([]);

  useEffect(() => {
    fetch('/api/discovery', { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => {
        if (json.dbConnected && Array.isArray(json.events)) {
          setEvents(json.events.map((row: any) => ({ ...row, startDate: row.starts_at, bannerUrl: row.banner_url })));
        }
      })
      .catch(() => {});
  }, []);

  const [error, setError] = useState('');
  const toggleClaim = async (id: string) => {
    if (claimedIds[id]) return;
    try {
      const event = events.find(row => row.id === id);
      const response = await fetch('/api/account/data?resource=tickets', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subject: 'Event interest: ' + event.title, description: 'Please send me registration details for event ' + id + '.' }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Unable to register interest.');
      setClaimedIds(previous => ({ ...previous, [id]: true }));
    } catch (error) { setError(error instanceof Error ? error.message : 'Unable to register interest.'); }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0C2422]">
      <Header />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <PageHead title="Events" text="Fairs, exhibitions and community events near you." />

        {error && <p role="alert" className="mb-4 text-[#546C68]">{error}</p>}
        {!events.length && <p className="rounded-2xl bg-[#F5F8F6] px-6 py-12 text-center text-[#546C68]">No events right now. Please check again soon.</p>}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {events.map((evt) => {
            const claimed = !!claimedIds[evt.id];
            return (
              <div
                key={evt.id}
                className="bg-white rounded-2xl border border-[#DAE5E1] overflow-hidden shadow-2xs hover:shadow-card transition-all flex flex-col sm:flex-row"
              >
                <div className="sm:w-48 h-48 sm:h-auto relative shrink-0 bg-slate-100">
                  <img
                    src={
                      evt.bannerUrl ||
                      evt.image ||
                      'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&auto=format&fit=crop&q=80'
                    }
                    alt={evt.title}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded bg-white/95 text-[11px] font-bold text-navy-900">
                    {evt.category}
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    {evt.offerTag && (
                      <span className="inline-block px-2.5 py-0.5 rounded bg-brand-50 text-brand-700 text-[11px] font-bold mb-2">
                        {evt.offerTag}
                      </span>
                    )}
                    <h2 className="text-lg font-bold text-navy-900">{evt.title}</h2>
                    <p className="text-[15px] text-slate-600 mt-1 leading-relaxed">
                      {evt.description}
                    </p>
                    <div className="mt-3 space-y-1 text-[15px] text-slate-500">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-brand-500" />
                        <span>
                          {evt.date || (evt.startDate ? new Date(evt.startDate).toLocaleDateString() : 'Upcoming')}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-brand-500" />
                        <span>
                          {evt.venue}, {evt.city}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#546C68]">
                      {evt.passesLeft ? `${evt.passesLeft} passes available` : 'Open Entry'}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleClaim(evt.id)}
                      className={`inline-flex items-center gap-1.5 min-h-11 px-4 rounded-xl text-[15px] font-semibold transition-colors cursor-pointer ${
                        claimed
                          ? 'bg-[#E3F1EC] text-[#095A54]'
                          : 'bg-[#0B7268] hover:bg-[#095A54] text-white'
                      }`}
                    >
                      {claimed && <CheckCircle2 className="w-3.5 h-3.5" />}
                      <span>{claimed ? 'Interest sent' : 'I’m interested'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>
      <Footer />
    </div>
  );
}
