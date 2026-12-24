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
      className="border-b border-[#E3F1EC]/20 bg-gradient-to-b from-[#0A3B39] to-[#062B2A] py-12 sm:py-14 text-white"
    >
      <div className="premium-container">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <span className="block text-[11px] font-bold uppercase tracking-[0.2em] text-[#E3F1EC]">
              NOW SHOWING NEARBY
            </span>
            <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              Latest Movies &amp; Review
            </h2>
          </div>
          <Link
            href="/movies"
            aria-label="View all movies and showtimes"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E3F1EC]/40 bg-white/10 text-[#E3F1EC] transition hover:border-[#E3F1EC] hover:bg-[#0B7268] hover:text-white"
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
                  className="relative aspect-[2/3] w-full overflow-hidden rounded-2xl border border-[#062B2A]/15 bg-[#F5F8F6] shadow-sm transition-all duration-200 group-hover:-translate-y-1 group-hover:border-[#0B7268] group-hover:shadow-[0_16px_30px_-18px_rgba(6,43,42,0.35)]"
                >
                  <img
                    src={movie.poster}
                    alt={movie.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-md bg-white/95 px-2 py-0.5 text-[11px] font-bold text-[#2C4643] shadow-sm border border-[#062B2A]/15">
                    <ThumbsUp size={11} className="text-[#0B7268] fill-[#0B7268]" />
                    {movie.ratingPct}%
                  </span>
                </Link>

                <Link
                  href={`/movies?movie=${movie.slug}`}
                  className="mt-2.5 inline-flex h-9 w-full items-center justify-center rounded-xl border border-[#E3F1EC]/50 bg-[#0B7268] text-xs font-bold text-white transition-colors hover:bg-[#E3F1EC] hover:text-[#2C4643]"
                >
                  Book Now
                </Link>

                <h3 className="mt-2.5 text-sm font-bold leading-snug text-white line-clamp-2">
                  <Link href={`/movies?movie=${movie.slug}`} className="text-white hover:text-[#E3F1EC]">
                    {movie.title}
                  </Link>
                </h3>
                <p className="mt-1 text-xs font-medium text-[#E3F1EC]/85">
                  {movie.language} · {movie.format}
                </p>
              </article>
            ))}
          </div>

          <button
            type="button"
            onClick={scrollNext}
            aria-label="Scroll more movies"
            className="hidden sm:flex absolute right-0 top-[34%] z-10 h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#062B2A]/20 bg-white text-[#062B2A] shadow-md transition hover:border-[#0B7268] hover:bg-[#062B2A] hover:text-white cursor-pointer"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </section>
  );
}
