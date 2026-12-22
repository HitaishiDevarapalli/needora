'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { ChevronRight, ThumbsUp } from 'lucide-react';
import { LATEST_MOVIES } from '@/data/moviesData';

export default function LatestMoviesSection() {
  const railRef = useRef<HTMLDivElement>(null);

  const scrollNext = () => {
    const rail = railRef.current;
    if (!rail) return;
    const atEnd = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 8;
    rail.scrollTo({
      left: atEnd ? 0 : rail.scrollLeft + rail.clientWidth * 0.75,
      behavior: 'smooth',
    });
  };

  return (
    <section
      aria-label="Latest Movies and Review"
      className="border-b border-[#EAF3FF]/20 bg-gradient-to-b from-[#142C50] to-[#0B1830] py-12 sm:py-14 text-white"
    >
      <div className="premium-container">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <span className="block text-[11px] font-bold uppercase tracking-[0.2em] text-[#EAF3FF]">
              NOW SHOWING NEARBY
            </span>
            <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              Latest Movies &amp; Review
            </h2>
          </div>
          <Link
            href="/movies"
            aria-label="View all movies and showtimes"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#EAF3FF]/40 bg-white/10 text-[#EAF3FF] transition hover:border-[#EAF3FF] hover:bg-[#2563EB] hover:text-white"
          >
            <ChevronRight size={18} />
          </Link>
        </div>

        <div className="relative">
          <div
            ref={railRef}
            className="flex gap-5 overflow-x-auto pb-2 no-scrollbar scroll-smooth"
          >
            {LATEST_MOVIES.map((movie) => (
              <article
                key={movie.slug}
                className="group w-[205px] sm:w-[225px] shrink-0 flex flex-col"
              >
                <Link
                  href={`/movies?movie=${movie.slug}`}
                  className="relative aspect-[2/3] w-full overflow-hidden rounded-2xl border border-[#0B1830]/15 bg-[#F5F8FC] shadow-sm transition-all duration-200 group-hover:-translate-y-1 group-hover:border-[#2563EB] group-hover:shadow-[0_16px_30px_-18px_rgba(11, 24, 48,0.35)]"
                >
                  <img
                    src={movie.poster}
                    alt={movie.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-md bg-white/95 px-2 py-0.5 text-[11px] font-bold text-[#334155] shadow-sm border border-[#0B1830]/15">
                    <ThumbsUp size={11} className="text-[#2563EB] fill-[#2563EB]" />
                    {movie.ratingPct}%
                  </span>
                </Link>

                <Link
                  href={`/movies?movie=${movie.slug}`}
                  className="mt-2.5 inline-flex h-9 w-full items-center justify-center rounded-xl border border-[#EAF3FF]/50 bg-[#2563EB] text-xs font-bold text-white transition-colors hover:bg-[#EAF3FF] hover:text-[#334155]"
                >
                  Book Now
                </Link>

                <h3 className="mt-2.5 text-sm font-bold leading-snug text-white line-clamp-2">
                  <Link href={`/movies?movie=${movie.slug}`} className="text-white hover:text-[#EAF3FF]">
                    {movie.title}
                  </Link>
                </h3>
                <p className="mt-1 text-xs font-medium text-[#EAF3FF]/85">
                  {movie.language} · {movie.format}
                </p>
              </article>
            ))}
          </div>

          <button
            type="button"
            onClick={scrollNext}
            aria-label="Scroll more movies"
            className="hidden sm:flex absolute right-0 top-[34%] z-10 h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#0B1830]/20 bg-white text-[#0B1830] shadow-md transition hover:border-[#2563EB] hover:bg-[#0B1830] hover:text-white cursor-pointer"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </section>
  );
}
