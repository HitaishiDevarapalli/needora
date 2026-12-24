'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Film,
  MapPin,
  Search,
  Sparkles,
  ThumbsUp,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import {
  LATEST_MOVIES,
  MOVIE_THEATRES,
  type MovieItem,
} from '@/data/moviesData';
import { DEFAULT_CITY, getStoredCity } from '@/lib/preferences';

function buildUpcomingDates() {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return {
      key: d.toISOString().slice(0, 10),
      dayLabel: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : days[d.getDay()],
      dateNum: String(d.getDate()).padStart(2, '0'),
      month: months[d.getMonth()],
    };
  });
}

function MoviesBookingContent() {
  const searchParams = useSearchParams();
  const movieParam = searchParams.get('movie');

  const [city, setCity] = useState(DEFAULT_CITY);
  const [selectedSlug, setSelectedSlug] = useState(
    () => LATEST_MOVIES.find((m) => m.slug === movieParam)?.slug || LATEST_MOVIES[0].slug
  );
  const dates = useMemo(() => buildUpcomingDates(), []);
  const [selectedDate, setSelectedDate] = useState(dates[0].key);
  const [formatFilter, setFormatFilter] = useState<'All' | '2D' | '3D' | 'IMAX'>('All');
  const [periodFilter, setPeriodFilter] = useState<
    'All' | 'Morning' | 'Afternoon' | 'Evening' | 'Night'
  >('All');
  const [theatreQuery, setTheatreQuery] = useState('');

  useEffect(() => {
    setCity(getStoredCity());
  }, []);

  useEffect(() => {
    if (movieParam && LATEST_MOVIES.some((m) => m.slug === movieParam)) {
      setSelectedSlug(movieParam);
    }
  }, [movieParam]);

  const activeMovie =
    LATEST_MOVIES.find((m) => m.slug === selectedSlug) || LATEST_MOVIES[0];

  const filteredTheatres = useMemo(() => {
    const q = theatreQuery.trim().toLowerCase();
    return MOVIE_THEATRES.map((t) => ({
      ...t,
      shows: t.shows.filter((s) => {
        if (formatFilter !== 'All' && s.format !== formatFilter) return false;
        if (periodFilter !== 'All' && s.period !== periodFilter) return false;
        return true;
      }),
    })).filter((t) => {
      if (t.shows.length === 0) return false;
      if (!q) return true;
      return t.name.toLowerCase().includes(q) || t.area.toLowerCase().includes(q);
    });
  }, [formatFilter, periodFilter, theatreQuery]);

  return (
    <main className="flex-1 bg-white py-8 sm:py-10">
      <div className="premium-container space-y-8">
        {/* Breadcrumb + City + Booking History Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#546C68] hover:text-[#062B2A]"
          >
            <ArrowLeft size={15} /> Back to Home
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#062B2A]/15 bg-[#F5F8F6] px-3 py-1.5 text-xs font-semibold text-[#062B2A]">
              <MapPin size={13} className="text-[#0B7268]" />
              Showtimes in {city.split(',')[0]}
            </span>
          </div>
        </div>

        <p role="note" className="rounded-2xl border border-[#FFB627]/60 bg-[#FFF3D9] px-4 py-3 text-sm text-[#5B3E00]">
          These showtimes are examples and aren’t confirmed by the theatres. Ticket booking on Needora isn’t open yet, so please book with the theatre.
        </p>

        {/* Movie Details Header Card */}
        <section className="rounded-3xl border border-[#062B2A]/15 bg-white p-5 sm:p-7 shadow-sm">
          <div className="flex flex-col md:flex-row gap-6 items-start">
            <img
              src={activeMovie.poster}
              alt={activeMovie.title}
              className="h-60 w-40 rounded-2xl object-cover border border-[#062B2A]/15 shrink-0"
            />
            <div className="flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F8F6] border border-[#E3F1EC] px-2.5 py-0.5 text-xs font-bold text-[#062B2A]">
                  <ThumbsUp size={12} className="text-[#0B7268] fill-[#0B7268]" />
                  {activeMovie.ratingPct}% Liked
                </span>
                <span className="rounded-full border border-[#062B2A]/20 px-2.5 py-0.5 text-xs font-semibold text-[#062B2A]">
                  {activeMovie.certificate}
                </span>
                <span className="rounded-full border border-[#062B2A]/20 px-2.5 py-0.5 text-xs font-semibold text-[#546C68]">
                  {activeMovie.language} · {activeMovie.format}
                </span>
              </div>

              <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#2C4643]">
                {activeMovie.title}
              </h1>
              <p className="text-xs sm:text-sm text-[#546C68] max-w-2xl leading-relaxed">
                {activeMovie.synopsis}
              </p>

              <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#062B2A] pt-1">
                <span className="inline-flex items-center gap-1.5">
                  <Film size={14} className="text-[#0B7268]" /> {activeMovie.genre}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={14} className="text-[#0B7268]" /> {activeMovie.duration}
                </span>
              </div>

              {/* Quick Movie Switcher */}
              <div className="pt-3 border-t border-[#062B2A]/10">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#546C68] mb-2">
                  Switch Movie
                </p>
                <div className="flex flex-wrap gap-2">
                  {LATEST_MOVIES.map((m) => (
                    <button
                      key={m.slug}
                      type="button"
                      onClick={() => setSelectedSlug(m.slug)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                        m.slug === activeMovie.slug
                          ? 'bg-[#062B2A] text-white'
                          : 'border border-[#062B2A]/20 bg-white text-[#062B2A] hover:bg-[#F5F8F6]'
                      }`}
                    >
                      {m.title.replace(/\s*\([^)]*\)/, '')}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Justdial-style Date Strip + Filters */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#062B2A] mr-1">
                <Calendar size={14} className="text-[#0B7268]" /> Date:
              </span>
              {dates.map((d) => (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => setSelectedDate(d.key)}
                  className={`flex flex-col items-center rounded-xl border px-3.5 py-2 text-xs transition cursor-pointer shrink-0 ${
                    selectedDate === d.key
                      ? 'border-[#062B2A] bg-[#062B2A] text-white'
                      : 'border-[#062B2A]/15 bg-white text-[#2C4643] hover:border-[#0B7268] hover:bg-[#F5F8F6]'
                  }`}
                >
                  <span className="text-[10px] font-semibold uppercase opacity-80">
                    {d.dayLabel}
                  </span>
                  <span className="text-sm font-bold">
                    {d.dateNum} {d.month}
                  </span>
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#546C68]" />
              <input
                type="search"
                value={theatreQuery}
                onChange={(e) => setTheatreQuery(e.target.value)}
                placeholder="Search cinema or area..."
                className="w-full rounded-xl border border-[#062B2A]/20 bg-white pl-9 pr-3 py-2 text-xs text-[#2C4643] outline-none focus:border-[#062B2A]"
              />
            </div>
          </div>

          {/* Format + Time-of-day Filters */}
          <div className="flex flex-wrap items-center gap-2 border-y border-[#062B2A]/12 py-3 text-xs">
            <span className="font-bold text-[#062B2A] mr-1">Format:</span>
            {(['All', '2D', '3D', 'IMAX'] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setFormatFilter(fmt)}
                className={`rounded-full px-3 py-1 font-semibold cursor-pointer transition ${
                  formatFilter === fmt
                    ? 'bg-[#0B7268] text-white'
                    : 'bg-[#F5F8F6] text-[#062B2A] hover:bg-[#E3F1EC]'
                }`}
              >
                {fmt}
              </button>
            ))}

            <span className="font-bold text-[#062B2A] ml-2 mr-1">Showtime:</span>
            {(['All', 'Morning', 'Afternoon', 'Evening', 'Night'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriodFilter(p)}
                className={`rounded-full px-3 py-1 font-semibold cursor-pointer transition ${
                  periodFilter === p
                    ? 'bg-[#062B2A] text-white'
                    : 'border border-[#062B2A]/20 bg-white text-[#062B2A] hover:bg-[#F5F8F6]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </section>

        {/* Theatres & Showtimes List */}
        <section className="space-y-4">
          {filteredTheatres.length === 0 ? (
            <div className="rounded-2xl border border-[#062B2A]/15 bg-white p-8 text-center text-xs text-[#546C68]">
              No showtimes match the selected filters. Try choosing &ldquo;All&rdquo; formats or showtimes.
            </div>
          ) : (
            filteredTheatres.map((theatre) => (
              <div
                key={theatre.id}
                className="rounded-2xl border border-[#062B2A]/15 bg-white p-5 transition hover:border-[#0B7268]/50"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <h2 className="text-base font-bold text-[#2C4643]">{theatre.name}</h2>
                    <p className="text-xs text-[#546C68] flex items-center gap-1.5">
                      <MapPin size={13} className="text-[#0B7268]" /> {theatre.area}
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {theatre.amenities.map((am) => (
                        <span
                          key={am}
                          className="inline-flex items-center gap-1 rounded-md bg-[#F5F8F6] px-2 py-0.5 text-[10px] font-semibold text-[#062B2A]"
                        >
                          <Sparkles size={10} className="text-[#0B7268]" /> {am}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    {theatre.shows.map((show) => (
                      <div
                        key={show.id}
                        className="flex flex-col items-center rounded-xl border border-[#062B2A]/25 bg-white px-4 py-2 text-left"
                      >
                        <span className="text-xs font-bold text-[#062B2A]">
                          {show.time}
                        </span>
                        <span className="text-[10px] font-semibold text-[#546C68]">
                          {show.format} · ₹{show.price}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))
          )}
        </section>
      </div>

    </main>
  );
}

export default function MoviesPage() {
  return (
    <div className="min-h-screen bg-white text-[#2C4643] flex flex-col">
      <Header />
      <Suspense fallback={<div className="flex-1 p-10 text-center text-xs text-[#546C68]">Loading showtimes…</div>}>
        <MoviesBookingContent />
      </Suspense>
      <Footer />
    </div>
  );
}
