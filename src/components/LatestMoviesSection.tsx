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
      className="border-b border-[#F4D9A0]/20 bg-gradient-to-b from-[#4A3A29] to-[#3E3021] py-12 sm:py-14 text-white"
    >
      <div className="premium-container">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <span className="block text-[11px] font-bold uppercase tracking-[0.2em] text-[#F4D9A0]">
              NOW SHOWING NEARBY
            </span>
            <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              Latest Movies &amp; Review
            </h2>
          </div>
          <Link
            href="/movies"
            aria-label="View all movies and showtimes"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#F4D9A0]/40 bg-white/10 text-[#F4D9A0] transition hover:border-[#F4D9A0] hover:bg-[#C8792C] hover:text-white"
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
                  className="relative aspect-[2/3] w-full overflow-hidden rounded-2xl border border-[#584632]/15 bg-[#FAF3E3] shadow-sm transition-all duration-200 group-hover:-translate-y-1 group-hover:border-[#C8792C] group-hover:shadow-[0_16px_30px_-18px_rgba(88,70,50,0.35)]"
                >
                  <img
                    src={movie.poster}
                    alt={movie.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-md bg-white/95 px-2 py-0.5 text-[11px] font-bold text-[#2D2116] shadow-sm border border-[#584632]/15">
                    <ThumbsUp size={11} className="text-[#C8792C] fill-[#C8792C]" />
                    {movie.ratingPct}%
                  </span>
                </Link>

                <Link
                  href={`/movies?movie=${movie.slug}`}
                  className="mt-2.5 inline-flex h-9 w-full items-center justify-center rounded-xl border border-[#584632]/35 bg-white text-xs font-bold text-[#584632] transition-colors hover:border-[#C8792C] hover:bg-[#584632] hover:text-white"
                >
                  Book Now
                </Link>

                <h3 className="mt-2.5 text-sm font-bold leading-snug text-[#2D2116] line-clamp-2">
                  <Link href={`/movies?movie=${movie.slug}`} className="hover:text-[#C8792C]">
                    {movie.title}
                  </Link>
                </h3>
                <p className="mt-1 text-xs font-medium text-[#6E5A47]">
                  {movie.language} · {movie.format}
                </p>
              </article>
            ))}
          </div>

          <button
            type="button"
            onClick={scrollNext}
            aria-label="Scroll more movies"
            className="hidden sm:flex absolute right-0 top-[34%] z-10 h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#584632]/20 bg-white text-[#584632] shadow-md transition hover:border-[#C8792C] hover:bg-[#584632] hover:text-white cursor-pointer"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </section>
  );
}
