'use client';

import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Search,
  Mic,
  MapPin,
  Store,
  Play,
  Handshake,
  ChevronDown,
  ArrowRight,
} from 'lucide-react';
import {
  DEFAULT_CITY,
  getPopularChipsForCity,
  getStoredCity,
  setStoredCity,
  CITIES_LIST,
} from '@/lib/preferences';

const Hero3DScene = dynamic(() => import('@/components/three/Hero3DScene'), {
  ssr: false,
  loading: () => null,
});

interface HeroProps {
  onSearchSubmit: (query: string, city?: string) => void;
  onOpenVoiceSearch: () => void;
}

export default function Hero({ onSearchSubmit, onOpenVoiceSearch }: HeroProps) {
  const [query, setQuery] = useState('');
  const [city, setCity] = useState(DEFAULT_CITY);

  useEffect(() => {
    setCity(getStoredCity());
    const handleCityChange = (e: Event) => {
      const custom = e as CustomEvent<string>;
      setCity(custom.detail || getStoredCity());
    };
    window.addEventListener('needora_city_change', handleCityChange);
    return () => window.removeEventListener('needora_city_change', handleCityChange);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit(query, city);
  };

  const handleCitySelect = (val: string) => {
    setCity(val);
    setStoredCity(val);
  };

  const chips = getPopularChipsForCity(city).slice(0, 3);

  return (
    <section className="relative bg-white overflow-hidden pt-8 pb-12 sm:pt-12 sm:pb-16 lg:pt-14 lg:pb-20">
      {/* Soft warm-peach & sky organic ambient blobs matching reference */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 w-[620px] h-[620px] rounded-full bg-gradient-to-br from-brand-50 via-orange-50/60 to-accent-50/70 blur-3xl opacity-80"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-32 -left-24 w-[360px] h-[360px] rounded-full bg-accent-50/60 blur-3xl opacity-70"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* LEFT COLUMN */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
            className="lg:col-span-6 space-y-6"
          >
            {/* Eyebrow */}
            <div className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-navy-800/80 tracking-wide">
              <span className="w-6 h-[2.5px] rounded-full bg-brand-500 inline-block" />
              <span>Discover &bull; Connect &bull; Grow</span>
            </div>

            {/* Bold Navy & Orange Headline with signature curved orange stroke */}
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[56px] font-bold tracking-tight text-navy-900 leading-[1.08]">
              Discover Everything{' '}
              <span className="relative inline-block text-brand-500">
                Around You.
                <svg
                  className="absolute -bottom-2 left-0 w-full h-3 text-brand-400/90"
                  viewBox="0 0 260 14"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M3 10.5C65 3.5 170 2 257 9.5"
                    stroke="currentColor"
                    strokeWidth="4.2"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 max-w-xl leading-relaxed">
              Explore local shops, products and services with the power of Needora.
            </p>

            {/* Combined Pill Search Bar (Query + Mic + Location + Orange Search CTA) */}
            <form
              onSubmit={handleSubmit}
              className="flex flex-col sm:flex-row items-stretch sm:items-center bg-white rounded-2xl sm:rounded-full p-2 border border-slate-200/80 shadow-glass focus-within:border-brand-400 focus-within:ring-4 focus-within:ring-brand-500/10 transition-all gap-2 sm:gap-0"
            >
              {/* Search Query + Voice */}
              <div className="flex items-center flex-1 min-w-0 px-3">
                <Search className="w-4 h-4 text-slate-400 shrink-0 mr-2.5" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search for shops, products or ask Dora..."
                  aria-label="Search for shops, products, and services"
                  className="w-full py-2 text-sm text-navy-900 placeholder:text-slate-400 bg-transparent focus:outline-none min-w-0"
                />
                <button
                  type="button"
                  onClick={onOpenVoiceSearch}
                  aria-label="Voice search"
                  className="p-2 rounded-full text-slate-500 hover:text-brand-600 hover:bg-brand-50 transition-colors cursor-pointer shrink-0"
                >
                  <Mic className="w-4 h-4" />
                </button>
              </div>

              <div className="hidden sm:block w-px h-7 bg-slate-200 mx-1" />

              {/* City selector + Orange circular/pill submit */}
              <div className="flex items-center justify-between gap-2 pl-3 sm:pl-2 pr-0.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <MapPin className="w-4 h-4 text-brand-500 shrink-0" />
                  <select
                    value={city}
                    onChange={(e) => handleCitySelect(e.target.value)}
                    aria-label="Choose city"
                    className="bg-transparent text-xs sm:text-sm font-semibold text-navy-900 focus:outline-none cursor-pointer truncate max-w-[130px]"
                  >
                    {CITIES_LIST.map((c) => (
                      <option key={c} value={c}>
                        {c.split(',')[0]}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  aria-label="Search"
                  className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-brand-500 hover:bg-brand-600 text-white shadow-glow transition-all cursor-pointer shrink-0 group"
                >
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-0.5 transition-transform" />
                </button>
              </div>
            </form>

            {/* Quick Category Pills matching Reference */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {chips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => onSearchSubmit(chip, city)}
                  className="px-4 py-1.5 rounded-full bg-white hover:bg-brand-50 border border-slate-200/90 hover:border-brand-300 text-xs font-medium text-navy-800 shadow-2xs transition-all cursor-pointer"
                >
                  {chip}
                </button>
              ))}
              <Link
                href="/categories"
                className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-white hover:bg-brand-50 border border-slate-200/90 text-xs font-semibold text-navy-800 transition-all"
              >
                <span>More</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </Link>
            </div>
          </motion.div>

          {/* RIGHT COLUMN: Curved Golden Cityscape + Interactive 3D Floating Objects + Glass Badges */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, ease: 'easeOut', delay: 0.1 }}
            className="lg:col-span-6 relative flex items-center justify-center"
          >
            <div className="relative w-full max-w-[560px] aspect-[4/3] sm:aspect-[16/12]">
              {/* Soft curved organic background frame */}
              <div className="absolute inset-4 rounded-[40px] bg-gradient-to-br from-brand-100/80 via-white to-accent-100/70 blur-xl" />

              {/* Main Rounded Cityscape Showcase Card */}
              <div className="relative w-full h-full rounded-[38px] overflow-hidden border-[6px] border-white shadow-[0_24px_60px_-15px_rgba(13,27,62,0.18)] bg-brand-50">
                <img
                  src="/images/hero-cityscape.jpg"
                  alt="Hyperlocal neighborhood view on Needora"
                  className="w-full h-full object-cover scale-[1.03]"
                />
                {/* Soft sunlit edge mist */}
                <div className="absolute inset-0 bg-gradient-to-t from-navy-900/20 via-transparent to-white/20 pointer-events-none" />

                {/* Interactive R3F Floating 3D Objects with mouse parallax */}
                <Hero3DScene />

                {/* Pulsing Location Radar Pin */}
                <div className="absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 pointer-events-none z-10">
                  <span className="absolute -inset-6 rounded-full border border-white/60 animate-ping opacity-45" />
                  <span className="absolute -inset-3 rounded-full bg-brand-500/25 backdrop-blur-xs" />
                  <div className="relative w-10 h-10 rounded-full bg-white shadow-lg flex items-center justify-center">
                    <MapPin className="w-5 h-5 text-brand-500 fill-brand-500/20" />
                  </div>
                </div>
              </div>

              {/* Floating Glass Badge 1: Local Shops Nearby (Top Left) */}
              <Link
                href="/shops"
                className="animate-float-slow glass-badge absolute -top-2 sm:top-2 left-2 sm:-left-4 z-20 rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5 hover:scale-105 transition-transform"
              >
                <div className="w-9 h-9 rounded-xl bg-brand-500 text-white flex items-center justify-center shadow-sm">
                  <Store className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-navy-900 leading-tight">Local Shops</div>
                  <div className="text-[11px] text-slate-500 leading-tight">Nearby</div>
                </div>
              </Link>

              {/* Floating Glass Badge 2: Explore Reels (Top Right) */}
              <Link
                href="/videos"
                style={{ animationDelay: '0.8s' }}
                className="animate-float-slow glass-badge absolute top-8 sm:top-12 right-1 sm:-right-4 z-20 rounded-2xl px-3.5 py-2.5 flex items-center gap-2 hover:scale-105 transition-transform"
              >
                <div className="w-7 h-7 rounded-lg bg-navy-900 text-white flex items-center justify-center">
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                </div>
                <span className="text-xs font-bold text-navy-900">Explore Reels</span>
              </Link>

              {/* Floating Glass Badge 3: Find Service Experts (Bottom Right) */}
              <Link
                href="/services"
                style={{ animationDelay: '1.5s' }}
                className="animate-float-slow glass-badge absolute -bottom-2 sm:bottom-3 right-2 sm:-right-4 z-20 rounded-2xl px-4 py-2.5 flex items-center gap-2.5 hover:scale-105 transition-transform"
              >
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 flex items-center justify-center">
                  <Handshake className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-navy-900 leading-tight">Find</div>
                  <div className="text-[11px] font-semibold text-slate-600 leading-tight">
                    Service Experts
                  </div>
                </div>
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
