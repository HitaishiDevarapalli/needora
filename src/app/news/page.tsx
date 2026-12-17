'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, Newspaper } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import type { NewsArticleItem } from '@/app/api/news/route';

const CATEGORIES = ['All', 'Business', 'Technology', 'Local & Cities', 'Entertainment'] as const;

export default function NewsPage() {
  const [articles, setArticles] = useState<NewsArticleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');

  useEffect(() => {
    fetch('/api/news')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data?.articles)) setArticles(data.articles);
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered =
    category === 'All' ? articles : articles.filter((a) => a.category === category);

  return (
    <div className="min-h-screen bg-white text-[#2D2116] flex flex-col">
      <Header />
      <main className="flex-1 py-10">
        <div className="premium-container space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6E5A47] hover:text-[#584632]"
              >
                <ArrowLeft size={15} /> Back to Home
              </Link>
              <h1 className="mt-2 font-serif text-3xl font-semibold text-[#2D2116]">
                Today&apos;s News
              </h1>
            </div>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                    category === cat
                      ? 'bg-[#584632] text-white'
                      : 'border border-[#584632]/20 bg-white text-[#584632] hover:bg-[#FAF3E3]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-64 rounded-2xl border border-[#584632]/10 bg-[#FAF3E3]/40 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filtered.map((item) => (
                <a
                  key={item.id}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group overflow-hidden rounded-2xl border border-[#584632]/15 bg-white shadow-sm transition hover:-translate-y-1 hover:border-[#C8792C] flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[16/9] w-full overflow-hidden bg-[#FAF3E3]">
                      <img
                        src={item.image}
                        alt={item.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-4 space-y-2">
                      <span className="inline-block rounded-full bg-[#FAF3E3] px-2.5 py-0.5 text-[10px] font-bold text-[#C8792C]">
                        {item.category}
                      </span>
                      <h2 className="text-sm font-bold leading-snug text-[#2D2116] group-hover:text-[#C8792C]">
                        {item.title}
                      </h2>
                    </div>
                  </div>
                  <div className="flex items-center justify-between px-4 pb-4 text-xs text-[#6E5A47]">
                    <span className="font-semibold flex items-center gap-1.5">
                      <Newspaper size={14} className="text-[#584632]" /> {item.source}
                    </span>
                    <ArrowUpRight size={15} className="text-[#C8792C]" />
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
