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
  Gift,
  Calendar,
  Sparkles,
  ArrowRight,
  ShoppingBag,
  Utensils,
  Cross,
  Clapperboard,
} from 'lucide-react';
import NeedoraLogo from '@/components/NeedoraLogo';
import {
  DEFAULT_CITY,
  getStoredCity,
  setStoredCity,
  CITIES_LIST,
} from '@/lib/preferences';

const Hero3DScene = dynamic(() => import('@/components/three/Hero3DScene'), {
  ssr: false,
  loading: () => null,
});

const DoraMascot3D = dynamic(() => import('@/components/three/DoraMascot3D'), {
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
  const [mouseTilt, setMouseTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    setCity(getStoredCity());
    const handleCityChange = (e: Event) => {
      const custom = e as CustomEvent<string>;
      setCity(custom.detail || getStoredCity());
    };
    window.addEventListener('needora_city_change', handleCityChange);
    return () => window.removeEventListener('needora_city_change', handleCityChange);
  }, []);

  const handleHeroMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setMouseTilt({ x: nx * 10, y: ny * -8 });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit(query, city);
  };

  const handleCitySelect = (val: string) => {
    setCity(val);
    setStoredCity(val);
  };

  return (
    <section
      onMouseMove={handleHeroMouseMove}
      onMouseLeave={() => setMouseTilt({ x: 0, y: 0 })}
      className="relative overflow-hidden bg-gradient-to-br from-[#FFFFFF] via-[#F6FAFF] to-[#EAF2FF] pt-7 pb-10 sm:pt-10 sm:pb-12"
    >
      {/* Panoramic Cityscape softly faded on Right side matching reference */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-full lg:w-[62%] opacity-45 sm:opacity-65"
      >
        <img
          src="/images/hero-cityscape.jpg"
          alt=""
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#F9FBFF] via-[#F6FAFF]/80 to-white/25" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-white to-transparent" />
      </div>

      {/* Interactive Ambient R3F Floating 3D Layer */}
      <Hero3DScene />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">
          {/* LEFT COLUMN */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className="lg:col-span-6 space-y-5"
          >
            {/* Glass Eyebrow Pill matching Reference */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 border border-slate-200/80 shadow-xs text-xs font-semibold text-navy-900">
              <span className="w-5 h-5 rounded-full bg-brand-100 text-brand-500 flex items-center justify-center">
                <Sparkles className="w-3 h-3" />
              </span>
              <span>Discover &bull; Connect &bull; Grow</span>
            </div>

            {/* Bold Headline matching Reference */}
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-navy-900 leading-[1.07]">
              Discover Everything{' '}
              <span className="block">
                <span className="text-brand-500">Around</span> You.
              </span>
            </h1>

            <p className="text-sm sm:text-base text-slate-600 max-w-md leading-relaxed">
              Shops, products and services &mdash; all in one place, powered by Needora.
            </p>

            {/* Combined Pill Search Bar matching Reference */}
            <form
              onSubmit={handleSubmit}
              className="flex flex-col sm:flex-row items-stretch sm:items-center bg-white/95 backdrop-blur-md rounded-2xl sm:rounded-full p-1.5 border border-slate-200/80 shadow-[0_14px_38px_-10px_rgba(13,27,62,0.13)] focus-within:border-brand-400 transition-all gap-2 sm:gap-0 max-w-xl"
            >
              <div className="flex items-center flex-1 min-w-0 px-3">
                <Search className="w-4 h-4 text-slate-400 shrink-0 mr-2.5" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search for shops, products or ask Dora..."
                  aria-label="Search for shops, products, and services"
                  className="w-full py-2 text-xs sm:text-sm text-navy-900 placeholder:text-slate-400 bg-transparent focus:outline-none min-w-0"
                />
                <button
                  type="button"
                  onClick={onOpenVoiceSearch}
                  aria-label="Voice search"
                  className="p-1.5 rounded-full text-slate-500 hover:text-brand-600 hover:bg-brand-50 transition-colors cursor-pointer shrink-0"
                >
                  <Mic className="w-4 h-4" />
                </button>
              </div>

              <div className="hidden sm:block w-px h-6 bg-slate-200 mx-1" />

              <div className="flex items-center justify-between gap-2 pl-3 sm:pl-2 pr-0.5">
                <div className="flex items-center gap-1 min-w-0">
                  <MapPin className="w-4 h-4 text-brand-500 shrink-0" />
                  <select
                    value={city}
                    onChange={(e) => handleCitySelect(e.target.value)}
                    aria-label="Select city"
                    className="bg-transparent text-xs sm:text-sm font-semibold text-navy-900 focus:outline-none cursor-pointer truncate max-w-[125px]"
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
                  className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 hover:from-brand-500 hover:to-brand-700 text-white shadow-glow transition-all cursor-pointer shrink-0 group"
                >
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </button>
              </div>
            </form>

            {/* 4 Pastel Action Pills matching Reference */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Link
                href="/shops"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/90 hover:bg-white border border-slate-200/80 shadow-xs text-xs font-semibold text-navy-900 hover:-translate-y-0.5 transition-all"
              >
                <span className="w-5 h-5 rounded-md bg-blue-100 text-blue-600 flex items-center justify-center">
                  <Store className="w-3.5 h-3.5" />
                </span>
                <span>Nearby Stores</span>
              </Link>

              <Link
                href="/events"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/90 hover:bg-white border border-slate-200/80 shadow-xs text-xs font-semibold text-navy-900 hover:-translate-y-0.5 transition-all"
              >
                <span className="w-5 h-5 rounded-md bg-rose-100 text-rose-500 flex items-center justify-center">
                  <Gift className="w-3.5 h-3.5" />
                </span>
                <span>Top Offers</span>
              </Link>

              <Link
                href="/events"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/90 hover:bg-white border border-slate-200/80 shadow-xs text-xs font-semibold text-navy-900 hover:-translate-y-0.5 transition-all"
              >
                <span className="w-5 h-5 rounded-md bg-indigo-100 text-indigo-600 flex items-center justify-center">
                  <Calendar className="w-3.5 h-3.5" />
                </span>
                <span>Live Events</span>
              </Link>

              <Link
                href="/dora"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/90 hover:bg-white border border-slate-200/80 shadow-xs text-xs font-semibold text-navy-900 hover:-translate-y-0.5 transition-all"
              >
                <span className="w-5 h-5 rounded-md bg-brand-100 text-brand-500 flex items-center justify-center">
                  <Sparkles className="w-3.5 h-3.5" />
                </span>
                <span>Dora AI</span>
              </Link>
            </div>
          </motion.div>

          {/* RIGHT COLUMN: 3D Tilted Needora Smartphone Stage + Dora Mascot + Orbiting Category Tiles */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, ease: 'easeOut', delay: 0.08 }}
            className="lg:col-span-6 relative flex items-center justify-center min-h-[340px] sm:min-h-[390px]"
          >
            {/* Glowing Holographic Pedestal Rings */}
            <div
              aria-hidden="true"
              className="absolute bottom-3 w-[320px] sm:w-[400px] h-20 rounded-[100%] bg-gradient-to-r from-sky-300/35 via-white/75 to-brand-300/35 blur-md border border-white/80 shadow-lg"
            />
            <div
              aria-hidden="true"
              className="absolute bottom-6 w-[250px] sm:w-[320px] h-14 rounded-[100%] border-2 border-sky-400/50"
            />

            {/* Mouse-Parallax 3D Phone Container */}
            <div
              style={{
                transform: `perspective(1000px) rotateY(${-6 + mouseTilt.x * 0.45}deg) rotateX(${
                  3 + mouseTilt.y * 0.45
                }deg)`,
                transition: 'transform 0.2s ease-out',
              }}
              className="relative z-10 w-[210px] sm:w-[235px] rounded-[34px] bg-gradient-to-b from-slate-800 to-navy-950 p-2 shadow-[0_28px_65px_-14px_rgba(13,27,62,0.38)] border border-white/30"
            >
              {/* Notch */}
              <div className="w-16 h-3.5 bg-navy-950 rounded-full mx-auto mb-1.5" />

              {/* Bright White Glass Screen */}
              <div className="rounded-[26px] bg-gradient-to-b from-white via-[#F5FAFF] to-[#E6F1FF] px-3.5 pt-3 pb-3.5 flex flex-col items-center relative overflow-hidden">
                <NeedoraLogo variant="light" size="sm" className="!h-5 mb-1" />

                {/* Interactive 3D Dora inside phone stage */}
                <div className="w-40 h-44 sm:w-44 sm:h-48 relative -my-2">
                  <DoraMascot3D />
                </div>

                {/* Phone bottom mini CTA */}
                <Link
                  href="/dora"
                  className="w-full rounded-full bg-white border border-slate-200/80 shadow-xs px-3 py-1.5 flex items-center justify-between text-[10px] font-semibold text-navy-800 hover:border-brand-300 transition-colors"
                >
                  <span className="inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-brand-500" />
                    Chat with Dora AI
                  </span>
                  <span className="w-4 h-4 rounded-full bg-brand-500 text-white flex items-center justify-center text-[9px]">
                    &rarr;
                  </span>
                </Link>
              </div>
            </div>

            {/* Floating Chat Bubble emerging from Dora */}
            <motion.div
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.35, duration: 0.45 }}
              className="animate-float-slow glass-badge hidden sm:flex flex-col gap-1.5 absolute top-14 sm:top-16 right-2 sm:right-6 z-20 rounded-2xl px-3.5 py-2.5 max-w-[185px]"
            >
              <div className="text-[11px] font-bold text-navy-900 leading-snug">
                Hi! I&apos;m Dora &#128075;
                <span className="block font-medium text-slate-600">How can I help you?</span>
              </div>
              <div className="flex items-center gap-0.5 pt-0.5">
                {[8, 14, 10, 16, 9, 13, 7, 12, 8].map((h, i) => (
                  <span
                    key={i}
                    style={{ height: `${h}px` }}
                    className="w-1 rounded-full bg-gradient-to-t from-sky-500 to-indigo-500 opacity-85"
                  />
                ))}
              </div>
            </motion.div>

            {/* 5 Floating 3D App/Category Icon Tiles around the Phone matching Reference */}
            {/* 1. Orange Shopping Bag (Top Left) */}
            <Link
              href="/shops"
              style={{ animationDelay: '0.2s' }}
              className="animate-float-slow absolute top-5 left-4 sm:left-14 z-20 w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 text-white shadow-glow flex items-center justify-center -rotate-6 hover:scale-110 transition-transform"
              aria-label="Explore Shops"
            >
              <ShoppingBag className="w-6 h-6" />
            </Link>

            {/* 2. White Dining Tile (Mid Left) */}
            <Link
              href="/shops?category=restaurants"
              style={{ animationDelay: '0.9s' }}
              className="animate-float-slow glass-badge absolute top-28 sm:top-32 left-1 sm:left-6 z-20 w-12 h-12 sm:w-13 sm:h-13 rounded-2xl text-navy-900 flex items-center justify-center rotate-3 hover:scale-110 transition-transform"
              aria-label="Explore Restaurants"
            >
              <Utensils className="w-5 h-5 text-navy-800" />
            </Link>

            {/* 3. Healthcare Tile (Bottom Left) */}
            <Link
              href="/shops?category=pharmacies"
              style={{ animationDelay: '1.4s' }}
              className="animate-float-slow glass-badge absolute bottom-12 sm:bottom-14 left-5 sm:left-14 z-20 w-12 h-12 sm:w-13 sm:h-13 rounded-2xl text-emerald-500 flex items-center justify-center -rotate-3 hover:scale-110 transition-transform"
              aria-label="Explore Healthcare"
            >
              <Cross className="w-5 h-5 fill-emerald-500 text-emerald-500" />
            </Link>

            {/* 4. Location Pin Tile (Bottom Right-Center) */}
            <Link
              href="/explore"
              style={{ animationDelay: '0.6s' }}
              className="animate-float-slow glass-badge absolute bottom-10 sm:bottom-12 right-16 sm:right-24 z-20 w-12 h-12 rounded-2xl flex items-center justify-center rotate-6 hover:scale-110 transition-transform"
              aria-label="Nearby Map"
            >
              <MapPin className="w-6 h-6 text-brand-500 fill-brand-500/20" />
            </Link>

            {/* 5. Video Reels Clapperboard Tile (Right) */}
            <Link
              href="/videos"
              style={{ animationDelay: '1.1s' }}
              className="animate-float-slow glass-badge absolute bottom-16 sm:bottom-20 right-2 sm:right-4 z-20 w-12 h-12 sm:w-13 sm:h-13 rounded-2xl flex items-center justify-center -rotate-6 hover:scale-110 transition-transform"
              aria-label="Explore Reels"
            >
              <Clapperboard className="w-6 h-6 text-blue-600" />
            </Link>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
