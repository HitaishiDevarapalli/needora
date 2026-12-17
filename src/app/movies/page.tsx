'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Film,
  MapPin,
  Search,
  Sparkles,
  Ticket,
  ThumbsUp,
  X,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import {
  LATEST_MOVIES,
  MOVIE_THEATRES,
  type MovieItem,
  type TheatreListing,
  type TheatreShowtime,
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

const SEAT_ROWS = ['A', 'B', 'C', 'D', 'E', 'F'];
const SEATS_PER_ROW = 10;
const OCCUPIED_SEATS = new Set(['A4', 'A5', 'B6', 'C3', 'C4', 'D7', 'D8', 'E5']);

interface MovieTicketRecord {
  bookingId: string;
  movieTitle: string;
  moviePoster: string;
  theatre: string;
  area: string;
  showTime: string;
  format: string;
  dateLabel: string;
  seats: string[];
  total: number;
  bookedAt: string;
  paymentId?: string;
}

type RazorpayResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type RazorpayInstance = {
  open: () => void;
  on: (event: string, cb: () => void) => void;
};

type RazorpayCtor = new (opts: Record<string, unknown>) => RazorpayInstance;

function loadRazorpayCheckout(): Promise<void> {
  if ((window as unknown as { Razorpay?: RazorpayCtor }).Razorpay) {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Unable to load Razorpay payment gateway.'));
    document.body.appendChild(script);
  });
}

const MOVIE_BOOKINGS_KEY = 'needora_movie_bookings_v1';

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

  const [bookingShow, setBookingShow] = useState<{
    theatre: TheatreListing;
    show: TheatreShowtime;
  } | null>(null);
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [confirmedTicket, setConfirmedTicket] = useState<MovieTicketRecord | null>(null);
  const [bookingHistory, setBookingHistory] = useState<MovieTicketRecord[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [paying, setPaying] = useState(false);
  const [paymentError, setPaymentError] = useState('');

  useEffect(() => {
    setCity(getStoredCity());
    try {
      const saved = localStorage.getItem(MOVIE_BOOKINGS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setBookingHistory(parsed);
      }
    } catch {
      // Ignore storage errors
    }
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

  const toggleSeat = (seatId: string) => {
    if (OCCUPIED_SEATS.has(seatId)) return;
    setSelectedSeats((prev) =>
      prev.includes(seatId)
        ? prev.filter((s) => s !== seatId)
        : prev.length < 8
          ? [...prev, seatId]
          : prev
    );
  };

  const saveConfirmedTicket = (paymentId?: string) => {
    if (!bookingShow || selectedSeats.length === 0) return;
    const dateObj = dates.find((d) => d.key === selectedDate) || dates[0];
    const ticket: MovieTicketRecord = {
      bookingId: `NDM-${Math.floor(100000 + Math.random() * 900000)}`,
      movieTitle: activeMovie.title,
      moviePoster: activeMovie.poster,
      theatre: bookingShow.theatre.name,
      area: bookingShow.theatre.area,
      showTime: bookingShow.show.time,
      format: bookingShow.show.format,
      dateLabel: `${dateObj.dayLabel}, ${dateObj.dateNum} ${dateObj.month}`,
      seats: [...selectedSeats].sort(),
      total: selectedSeats.length * bookingShow.show.price,
      bookedAt: new Date().toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }),
      paymentId,
    };
    const nextHistory = [ticket, ...bookingHistory];
    setBookingHistory(nextHistory);
    try {
      localStorage.setItem(MOVIE_BOOKINGS_KEY, JSON.stringify(nextHistory));
    } catch {
      // Ignore storage errors
    }
    setConfirmedTicket(ticket);
    setBookingShow(null);
    setSelectedSeats([]);
    setPaymentError('');
    setPaying(false);
  };

  const confirmBooking = async () => {
    if (!bookingShow || selectedSeats.length === 0 || paying) return;
    setPaying(true);
    setPaymentError('');
    const totalAmount = selectedSeats.length * bookingShow.show.price;
    try {
      const createRes = await fetch('/api/movies/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          amountInr: totalAmount,
          movieTitle: activeMovie.title,
          theatre: bookingShow.theatre.name,
          showTime: bookingShow.show.time,
          seats: [...selectedSeats].sort(),
        }),
      });
      const order = await createRes.json();
      if (!createRes.ok) {
        throw new Error(order.error || 'Unable to start Razorpay checkout.');
      }

      await loadRazorpayCheckout();
      const Razorpay = (window as unknown as { Razorpay: RazorpayCtor }).Razorpay;
      const gateway = new Razorpay({
        key: order.keyId,
        order_id: order.gatewayOrderId,
        amount: order.amount,
        currency: order.currency || 'INR',
        name: 'Needora Movies',
        description: `${order.mode === 'test' ? 'TEST · ' : ''}${activeMovie.title} (${selectedSeats.join(', ')})`,
        theme: { color: '#584632' },
        handler: async (result: RazorpayResponse) => {
          try {
            const verifyRes = await fetch('/api/movies/checkout', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'verify', ...result }),
            });
            const verified = await verifyRes.json();
            if (!verifyRes.ok || !verified.paid) {
              throw new Error(verified.error || 'Payment verification failed.');
            }
            saveConfirmedTicket(verified.paymentId);
          } catch (err) {
            setPaying(false);
            setPaymentError(err instanceof Error ? err.message : 'Unable to verify payment.');
          }
        },
        modal: {
          ondismiss: () => {
            setPaying(false);
            setPaymentError('Payment was cancelled. Select seats and try again.');
          },
        },
      });
      gateway.on('payment.failed', () => {
        setPaying(false);
        setPaymentError('Razorpay payment failed. Please retry.');
      });
      gateway.open();
    } catch (err) {
      setPaying(false);
      setPaymentError(err instanceof Error ? err.message : 'Unable to open Razorpay checkout.');
    }
  };

  return (
    <main className="flex-1 bg-white py-8 sm:py-10">
      <div className="premium-container space-y-8">
        {/* Breadcrumb + City + Booking History Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6E5A47] hover:text-[#584632]"
          >
            <ArrowLeft size={15} /> Back to Home
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowHistory((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                showHistory
                  ? 'border-[#584632] bg-[#584632] text-white'
                  : 'border-[#584632]/25 bg-white text-[#584632] hover:bg-[#FAF3E3]'
              }`}
            >
              <Ticket size={13} />
              <span>Booking History ({bookingHistory.length})</span>
            </button>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#584632]/15 bg-[#FAF3E3] px-3 py-1.5 text-xs font-semibold text-[#584632]">
              <MapPin size={13} className="text-[#C8792C]" />
              Showtimes in {city.split(',')[0]}
            </span>
          </div>
        </div>

        {/* Movie Booking History Section */}
        {showHistory && (
          <section className="rounded-3xl border border-[#584632]/15 bg-[#FAF3E3]/45 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-xl font-bold text-[#2D2116]">
                  Movie Booking History
                </h2>
                <p className="text-xs text-[#6E5A47]">
                  Your confirmed M-Tickets and past showtime bookings
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowHistory(false)}
                className="rounded-full border border-[#584632]/20 bg-white px-3 py-1 text-xs font-bold text-[#584632] hover:bg-[#584632] hover:text-white cursor-pointer"
              >
                Hide
              </button>
            </div>
            {bookingHistory.length === 0 ? (
              <div className="rounded-2xl border border-[#584632]/15 bg-white p-6 text-center text-xs text-[#6E5A47]">
                No movie tickets booked yet. Select a showtime below to book your seats.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {bookingHistory.map((item) => (
                  <div
                    key={item.bookingId}
                    className="flex gap-3.5 rounded-2xl border border-[#584632]/15 bg-white p-4 shadow-sm"
                  >
                    <img
                      src={item.moviePoster}
                      alt={item.movieTitle}
                      className="h-20 w-14 rounded-xl object-cover border border-[#584632]/15 shrink-0"
                    />
                    <div className="flex-1 min-w-0 space-y-1 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-[#FAF3E3] px-2 py-0.5 text-[10px] font-bold text-[#C8792C]">
                          {item.bookingId}
                        </span>
                        <span className="text-[10px] font-bold text-emerald-700">Confirmed</span>
                      </div>
                      <h3 className="font-bold text-[#2D2116] truncate">{item.movieTitle}</h3>
                      <p className="text-[#584632] font-medium truncate">{item.theatre}</p>
                      <p className="text-[#6E5A47]">
                        {item.dateLabel} · {item.showTime} ({item.format})
                      </p>
                      <div className="flex items-center justify-between pt-1">
                        <span className="font-semibold text-[#2D2116]">
                          Seats: {item.seats.join(', ')}
                        </span>
                        <span className="font-extrabold text-[#584632]">
                          ₹{item.total.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Movie Details Header Card */}
        <section className="rounded-3xl border border-[#584632]/15 bg-white p-5 sm:p-7 shadow-sm">
          <div className="flex flex-col md:flex-row gap-6 items-start">
            <img
              src={activeMovie.poster}
              alt={activeMovie.title}
              className="h-60 w-40 rounded-2xl object-cover border border-[#584632]/15 shrink-0"
            />
            <div className="flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF3E3] border border-[#F4D9A0] px-2.5 py-0.5 text-xs font-bold text-[#584632]">
                  <ThumbsUp size={12} className="text-[#C8792C] fill-[#C8792C]" />
                  {activeMovie.ratingPct}% Liked
                </span>
                <span className="rounded-full border border-[#584632]/20 px-2.5 py-0.5 text-xs font-semibold text-[#584632]">
                  {activeMovie.certificate}
                </span>
                <span className="rounded-full border border-[#584632]/20 px-2.5 py-0.5 text-xs font-semibold text-[#6E5A47]">
                  {activeMovie.language} · {activeMovie.format}
                </span>
              </div>

              <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#2D2116]">
                {activeMovie.title}
              </h1>
              <p className="text-xs sm:text-sm text-[#6E5A47] max-w-2xl leading-relaxed">
                {activeMovie.synopsis}
              </p>

              <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#584632] pt-1">
                <span className="inline-flex items-center gap-1.5">
                  <Film size={14} className="text-[#C8792C]" /> {activeMovie.genre}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={14} className="text-[#C8792C]" /> {activeMovie.duration}
                </span>
              </div>

              {/* Quick Movie Switcher */}
              <div className="pt-3 border-t border-[#584632]/10">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#6E5A47] mb-2">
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
                          ? 'bg-[#584632] text-white'
                          : 'border border-[#584632]/20 bg-white text-[#584632] hover:bg-[#FAF3E3]'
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
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#584632] mr-1">
                <Calendar size={14} className="text-[#C8792C]" /> Date:
              </span>
              {dates.map((d) => (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => setSelectedDate(d.key)}
                  className={`flex flex-col items-center rounded-xl border px-3.5 py-2 text-xs transition cursor-pointer shrink-0 ${
                    selectedDate === d.key
                      ? 'border-[#584632] bg-[#584632] text-white'
                      : 'border-[#584632]/15 bg-white text-[#2D2116] hover:border-[#C8792C] hover:bg-[#FAF3E3]'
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
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6E5A47]" />
              <input
                type="search"
                value={theatreQuery}
                onChange={(e) => setTheatreQuery(e.target.value)}
                placeholder="Search cinema or area..."
                className="w-full rounded-xl border border-[#584632]/20 bg-white pl-9 pr-3 py-2 text-xs text-[#2D2116] outline-none focus:border-[#584632]"
              />
            </div>
          </div>

          {/* Format + Time-of-day Filters */}
          <div className="flex flex-wrap items-center gap-2 border-y border-[#584632]/12 py-3 text-xs">
            <span className="font-bold text-[#584632] mr-1">Format:</span>
            {(['All', '2D', '3D', 'IMAX'] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setFormatFilter(fmt)}
                className={`rounded-full px-3 py-1 font-semibold cursor-pointer transition ${
                  formatFilter === fmt
                    ? 'bg-[#C8792C] text-white'
                    : 'bg-[#FAF3E3] text-[#584632] hover:bg-[#F4D9A0]'
                }`}
              >
                {fmt}
              </button>
            ))}

            <span className="font-bold text-[#584632] ml-2 mr-1">Showtime:</span>
            {(['All', 'Morning', 'Afternoon', 'Evening', 'Night'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriodFilter(p)}
                className={`rounded-full px-3 py-1 font-semibold cursor-pointer transition ${
                  periodFilter === p
                    ? 'bg-[#584632] text-white'
                    : 'border border-[#584632]/20 bg-white text-[#584632] hover:bg-[#FAF3E3]'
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
            <div className="rounded-2xl border border-[#584632]/15 bg-white p-8 text-center text-xs text-[#6E5A47]">
              No showtimes match the selected filters. Try choosing &ldquo;All&rdquo; formats or showtimes.
            </div>
          ) : (
            filteredTheatres.map((theatre) => (
              <div
                key={theatre.id}
                className="rounded-2xl border border-[#584632]/15 bg-white p-5 transition hover:border-[#C8792C]/50"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <h2 className="text-base font-bold text-[#2D2116]">{theatre.name}</h2>
                    <p className="text-xs text-[#6E5A47] flex items-center gap-1.5">
                      <MapPin size={13} className="text-[#C8792C]" /> {theatre.area}
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {theatre.amenities.map((am) => (
                        <span
                          key={am}
                          className="inline-flex items-center gap-1 rounded-md bg-[#FAF3E3] px-2 py-0.5 text-[10px] font-semibold text-[#584632]"
                        >
                          <Sparkles size={10} className="text-[#C8792C]" /> {am}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2.5">
                    {theatre.shows.map((show) => (
                      <button
                        key={show.id}
                        type="button"
                        onClick={() => {
                          setBookingShow({ theatre, show });
                          setSelectedSeats([]);
                        }}
                        className="group flex flex-col items-center rounded-xl border border-[#584632]/25 bg-white px-4 py-2 text-left transition hover:border-[#C8792C] hover:bg-[#584632] hover:text-white cursor-pointer"
                      >
                        <span className="text-xs font-bold text-[#584632] group-hover:text-white">
                          {show.time}
                        </span>
                        <span className="text-[10px] font-semibold text-[#6E5A47] group-hover:text-[#F4D9A0]">
                          {show.format} · ₹{show.price}
                        </span>
                        <span
                          className={`mt-0.5 text-[9px] font-bold ${
                            show.status === 'Filling Fast'
                              ? 'text-[#C8792C] group-hover:text-[#F4D9A0]'
                              : 'text-emerald-700 group-hover:text-[#584632]'
                          }`}
                        >
                          {show.status}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ))
          )}
        </section>
      </div>

      {/* Interactive Seat Selection Modal */}
      {bookingShow && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Select movie seats"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-xl rounded-3xl border border-[#584632]/20 bg-white p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-serif text-xl font-bold text-[#2D2116]">
                  {activeMovie.title}
                </h3>
                <p className="text-xs text-[#6E5A47] mt-0.5">
                  {bookingShow.theatre.name} · {bookingShow.show.time} ({bookingShow.show.format}) · ₹
                  {bookingShow.show.price}/seat
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBookingShow(null)}
                aria-label="Close seat selection"
                className="rounded-full p-1.5 text-[#584632] hover:bg-[#FAF3E3] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Screen Indicator */}
            <div className="text-center space-y-1">
              <div className="mx-auto h-2 w-3/4 rounded-t-full bg-[#F4D9A0] border-t-2 border-[#C8792C]" />
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#6E5A47]">
                All eyes this way · Screen
              </p>
            </div>

            {/* Seat Map Grid */}
            <div className="space-y-2 overflow-x-auto py-1">
              {SEAT_ROWS.map((row) => (
                <div key={row} className="flex items-center justify-center gap-1.5">
                  <span className="w-5 text-[11px] font-bold text-[#584632]">{row}</span>
                  {Array.from({ length: SEATS_PER_ROW }, (_, idx) => {
                    const seatId = `${row}${idx + 1}`;
                    const occupied = OCCUPIED_SEATS.has(seatId);
                    const selected = selectedSeats.includes(seatId);
                    return (
                      <button
                        key={seatId}
                        type="button"
                        disabled={occupied}
                        onClick={() => toggleSeat(seatId)}
                        className={`h-7 w-7 rounded-lg text-[10px] font-bold transition ${
                          occupied
                            ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                            : selected
                              ? 'bg-[#C8792C] text-white border border-[#C8792C] cursor-pointer'
                              : 'border border-[#584632]/30 bg-white text-[#584632] hover:bg-[#FAF3E3] cursor-pointer'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>

            {/* Legend */}
            <div className="flex items-center justify-center gap-5 text-[11px] text-[#6E5A47]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3.5 w-3.5 rounded border border-[#584632]/30 bg-white" /> Available
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3.5 w-3.5 rounded bg-[#C8792C]" /> Selected
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3.5 w-3.5 rounded bg-gray-200" /> Sold
              </span>
            </div>

            {/* Footer Action */}
            {paymentError && (
              <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
                {paymentError}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#584632]/15 pt-4">
              <div className="text-xs">
                <p className="text-[#6E5A47]">
                  Selected:{' '}
                  <strong className="text-[#2D2116]">
                    {selectedSeats.length > 0 ? selectedSeats.sort().join(', ') : 'None'}
                  </strong>
                </p>
                <p className="text-sm font-extrabold text-[#584632]">
                  Total: ₹{(selectedSeats.length * bookingShow.show.price).toLocaleString('en-IN')}
                </p>
              </div>
              <button
                type="button"
                disabled={selectedSeats.length === 0 || paying}
                onClick={() => void confirmBooking()}
                className="inline-flex items-center gap-2 rounded-full bg-[#584632] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#C8792C] disabled:opacity-40 cursor-pointer transition"
              >
                <Ticket size={15} />
                <span>{paying ? 'Opening Razorpay…' : `Pay with Razorpay (${selectedSeats.length})`}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* In-Place Confirmed M-Ticket Modal */}
      {confirmedTicket && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Booking confirmed"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md rounded-3xl border border-[#584632]/20 bg-white p-6 shadow-2xl space-y-5 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FAF3E3] border border-[#F4D9A0] text-[#C8792C]">
              <CheckCircle2 size={30} />
            </div>
            <div className="space-y-1">
              <span className="inline-block rounded-full bg-[#FAF3E3] px-3 py-0.5 text-[11px] font-bold text-[#C8792C]">
                {confirmedTicket.bookingId}
              </span>
              <h3 className="font-serif text-2xl font-bold text-[#2D2116]">Booking Confirmed!</h3>
              <p className="text-xs text-[#6E5A47]">Your M-Ticket is saved in Booking History.</p>
            </div>

            <div className="rounded-2xl border border-[#584632]/15 bg-[#FAF3E3]/50 p-4 text-left text-xs space-y-1.5">
              <p className="text-sm font-bold text-[#2D2116]">{confirmedTicket.movieTitle}</p>
              <p className="text-[#584632] font-semibold">{confirmedTicket.theatre}</p>
              <p className="text-[#6E5A47]">
                {confirmedTicket.dateLabel} · {confirmedTicket.showTime} ({confirmedTicket.format})
              </p>
              <div className="flex items-center justify-between pt-2 border-t border-[#584632]/15">
                <span className="font-semibold text-[#2D2116]">
                  Seats: {confirmedTicket.seats.join(', ')}
                </span>
                <span className="text-sm font-extrabold text-[#584632]">
                  ₹{confirmedTicket.total.toLocaleString('en-IN')}
                </span>
              </div>
              {confirmedTicket.paymentId && (
                <p className="text-[11px] font-semibold text-[#C8792C] pt-1">
                  Paid via Razorpay · Ref {confirmedTicket.paymentId}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setConfirmedTicket(null);
                  setShowHistory(true);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="flex-1 rounded-full border border-[#584632]/30 bg-white py-2.5 text-xs font-bold text-[#584632] hover:bg-[#FAF3E3] cursor-pointer"
              >
                View History ({bookingHistory.length})
              </button>
              <button
                type="button"
                onClick={() => setConfirmedTicket(null)}
                className="flex-1 rounded-full bg-[#584632] py-2.5 text-xs font-bold text-white hover:bg-[#C8792C] cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default function MoviesPage() {
  return (
    <div className="min-h-screen bg-white text-[#2D2116] flex flex-col">
      <Header />
      <Suspense fallback={<div className="flex-1 p-10 text-center text-xs text-[#6E5A47]">Loading showtimes…</div>}>
        <MoviesBookingContent />
      </Suspense>
      <Footer />
    </div>
  );
}
