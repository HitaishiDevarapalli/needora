'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Calendar, MapPin, Navigation } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import PageHead from '@/components/ui/PageHead';
import { EVENT_PICTURE, eventOver, eventPrice, eventWhen } from '@/lib/eventText';

export default function EventsPage() {
  const [events, setEvents] = useState<any[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/discovery')
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const body = await response.json();
        setEvents(body.dbConnected && Array.isArray(body.events) ? body.events : []);
      })
      .catch(() => setError('Events could not be loaded. Please refresh the page.'));
  }, []);

  const upcoming = (events || []).filter((event) => !eventOver(event));
  const past = (events || []).filter((event) => eventOver(event)).reverse().slice(0, 6);
  const row = (event: any, over = false) => {
    const place = [event.venue, event.city].filter(Boolean).join(', ');
    return (
      <li key={event.id} className="grid gap-5 py-7 sm:grid-cols-[260px_1fr_auto] sm:items-center sm:gap-8">
        <Link href={'/events/' + (event.slug || event.id)} tabIndex={-1} aria-hidden="true">
          <img src={event.banner_url || EVENT_PICTURE} alt="" className="aspect-[16/10] w-full rounded-[10px] object-cover" />
        </Link>
        <div className="min-w-0">
          <h2 className="text-[22px] font-bold leading-snug"><Link href={'/events/' + (event.slug || event.id)} className="hover:text-[#0B7268]">{event.title}</Link></h2>
          <p className="mt-1 line-clamp-2 text-[#546C68]">{event.description}</p>
          <p className="mt-3 flex items-start gap-2"><Calendar className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#0B7268]" aria-hidden="true" /> {eventWhen(event.starts_at, event.ends_at)}</p>
          <p className="mt-1.5 flex items-start gap-2"><MapPin className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#0B7268]" aria-hidden="true" /> {place}</p>
        </div>
        <div className="flex items-center justify-between gap-5 sm:flex-col sm:items-end">
          <strong className={over ? 'text-lg text-[#546C68]' : 'text-lg'}>{over ? 'Event is over' : eventPrice(event.price_inr)}</strong>
          {!over && (
            <div className="flex flex-wrap justify-end gap-2.5 sm:flex-col-reverse sm:items-stretch">
              {place && <a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(place)}&travelmode=driving`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-[10px] border border-[#CFDDD8] px-4 font-semibold hover:border-[#0B7268]"><Navigation className="h-[18px] w-[18px] text-[#0B7268]" aria-hidden="true" /> Directions</a>}
              <Link href={'/events/' + (event.slug || event.id)} className="inline-flex min-h-[46px] items-center justify-center rounded-[10px] bg-[#0B7268] px-6 font-semibold text-white hover:bg-[#095A54]">Register</Link>
            </div>
          )}
        </div>
      </li>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0C2422]">
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <PageHead title="Events" text="Fairs, exhibitions and community events near you." />
        {error && <p role="alert" className="text-[#B42318]">{error}</p>}
        {!events && !error && <p role="status" className="text-[#546C68]">Loading events…</p>}
        {events && !upcoming.length && <p className="border-t border-[#DAE5E1] py-12 text-[#546C68]">No events coming up right now. Please check again soon.</p>}
        <ul className="divide-y divide-[#DAE5E1] border-t border-[#DAE5E1]">
          {upcoming.map((event) => row(event))}
        </ul>
        {past.length > 0 && (
          <section className="mt-12" aria-labelledby="past-title">
            <h2 id="past-title" className="mb-5 text-xl font-bold">Past events</h2>
            <ul className="divide-y divide-[#DAE5E1] border-t border-[#DAE5E1]">{past.map((event) => row(event, true))}</ul>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}
