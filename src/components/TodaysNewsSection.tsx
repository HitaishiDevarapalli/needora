'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, Newspaper } from 'lucide-react';
import type { NewsArticleItem } from '@/app/api/news/route';

export default function TodaysNewsSection() {
  const railRef = useRef<HTMLDivElement>(null);
  const [articles, setArticles] = useState<NewsArticleItem[]>([]);

  useEffect(() => {
    let active = true;
    fetch('/api/news')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.articles)) {
          setArticles(data.articles);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const scrollNext = () => {
    const rail = railRef.current;
    if (!rail) return;
    const atEnd = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 8;
    rail.scrollTo({
      left: atEnd ? 0 : rail.scrollLeft + rail.clientWidth * 0.75,
      behavior: 'smooth',
    });
  };

  if (articles.length === 0) return null;

  return (
    <section
      aria-label="Today's News"
      className="border-b border-[#0B1830]/12 bg-[#F9FBFF] py-12 sm:py-14"
    >
      <div className="premium-container">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <span className="block text-[11px] font-bold uppercase tracking-[0.2em] text-[#2563EB]">
              TODAY&apos;S HEADLINES
            </span>
            <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-[#334155]">
              News
            </h2>
          </div>
          <Link
            href="/news"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#0B1830] hover:text-[#2563EB] transition-colors"
          >
            <span>Explore more</span>
            <ChevronRight size={15} />
          </Link>
        </div>

        <div className="relative">
          <div
            ref={railRef}
            className="flex gap-5 overflow-x-auto pb-2 no-scrollbar scroll-smooth"
          >
            {articles.map((item) => (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group w-[270px] sm:w-[295px] shrink-0 overflow-hidden rounded-2xl border border-[#0B1830]/15 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-[#2563EB] hover:shadow-[0_16px_30px_-18px_rgba(11, 24, 48,0.28)] flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[16/9] w-full overflow-hidden bg-[#F5F8FC]">
                    <img
                      src={item.image}
                      alt={item.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <h3 className="px-4 pt-3.5 text-sm font-bold leading-snug text-[#334155] line-clamp-2 group-hover:text-[#2563EB] transition-colors">
                    {item.title}
                  </h3>
                </div>
                <div className="flex items-center justify-between px-4 pb-3.5 pt-3 text-xs text-[#64748B]">
                  <span className="font-semibold truncate">{item.source}</span>
                  <Newspaper size={15} className="text-[#0B1830] shrink-0" />
                </div>
              </a>
            ))}
          </div>

          <button
            type="button"
            onClick={scrollNext}
            aria-label="Scroll more news"
            className="hidden sm:flex absolute right-0 top-1/2 z-10 h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#0B1830]/20 bg-white text-[#0B1830] shadow-md transition hover:border-[#2563EB] hover:bg-[#0B1830] hover:text-white cursor-pointer"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </section>
  );
}
