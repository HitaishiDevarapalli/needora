'use client';

import React, { useState, useEffect } from 'react';
import { Search, Mic, MapPin, ShieldCheck, ChevronDown } from 'lucide-react';
import {
  DEFAULT_CITY,
  getCityKey,
  getPopularChipsForCity,
  getStoredCity,
} from '@/lib/preferences';

interface HeroProps {
  onSearchSubmit?: (query: string, city?: string) => void;
  onOpenVoiceSearch?: () => void;
}

export default function Hero({ onSearchSubmit, onOpenVoiceSearch }: HeroProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState(DEFAULT_CITY);

  useEffect(() => {
    setSelectedCity(getStoredCity());
    const handleCityUpdate = (e: Event) => {
      const custom = e as CustomEvent<string>;
      setSelectedCity(custom.detail || getStoredCity());
    };
    window.addEventListener('needora_city_change', handleCityUpdate);
    return () => window.removeEventListener('needora_city_change', handleCityUpdate);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSearchSubmit) {
      onSearchSubmit(searchQuery, selectedCity);
    }
  };

  const openLocationPicker = () => {
    window.dispatchEvent(new Event('needora_open_location_modal'));
  };

  const cityKey = getCityKey(selectedCity);
  const displayCityShort = cityKey === 'default' ? selectedCity : cityKey;
  const popularChips = getPopularChipsForCity(selectedCity).slice(0, 5);

  return (
    <section className="relative overflow-hidden bg-white py-12 lg:py-20">
      {/* Subtle primary purple ambient glow */}
      <div className="pointer-events-none absolute -top-24 right-0 w-[420px] h-[420px] rounded-full bg-brand-100/50 blur-3xl -z-0" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: Headline, Subline, Combined Search Bar, 5 City Chips */}
          <div className="lg:col-span-7 flex flex-col items-start">
            <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-bold text-slate-900 tracking-tight leading-[1.15] mb-4">
              Find trusted local services near you
            </h1>

            <p className="text-base sm:text-lg text-slate-600 max-w-xl leading-relaxed mb-8">
              Connect directly with verified neighborhood shops, technicians, and everyday services in {displayCityShort}.
            </p>

            {/* Combined Search Bar: Location + Query + Purple Search Button */}
            <div className="w-full max-w-2xl">
              <form
                onSubmit={handleSearch}
                className="flex flex-col sm:flex-row items-stretch sm:items-center bg-white rounded-2xl shadow-lg shadow-slate-200/70 border border-slate-200 p-2 focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-500/10 transition-all gap-2 sm:gap-0"
              >
                {/* Location Part */}
                <button
                  type="button"
                  onClick={openLocationPicker}
                  className="flex items-center justify-between sm:justify-start gap-2 px-3 py-2.5 sm:py-2 rounded-xl sm:rounded-none sm:rounded-l-xl bg-slate-50 sm:bg-transparent sm:border-r sm:border-slate-200 text-xs sm:text-sm font-medium text-slate-700 hover:text-brand-700 transition-colors cursor-pointer shrink-0"
                  title="Change location"
                >
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-brand-600 shrink-0" />
                    <span className="truncate max-w-[150px] sm:max-w-[130px]">{displayCityShort}</span>
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </button>

                {/* Query Input + Mic + Purple Search CTA */}
                <div className="flex items-center flex-1 min-w-0 gap-1 sm:pl-2">
                  <Search className="w-4 h-4 text-slate-400 shrink-0 ml-1 hidden sm:block" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search AC repair, plumbers, salons..."
                    aria-label="Search local services or businesses"
                    className="w-full min-w-0 py-2.5 px-2 text-sm text-slate-900 placeholder:text-slate-400 bg-transparent focus:outline-none"
                  />

                  {onOpenVoiceSearch && (
                    <button
                      type="button"
                      onClick={onOpenVoiceSearch}
                      className="p-2 text-slate-400 hover:text-brand-600 hover:bg-brand-50 rounded-xl transition-colors shrink-0 cursor-pointer"
                      title="Search with voice"
                      aria-label="Voice Search"
                    >
                      <Mic className="w-4 h-4" />
                    </button>
                  )}

                  <button
                    type="submit"
                    className="shrink-0 px-5 sm:px-6 py-2.5 bg-brand-600 hover:bg-brand-700 active:bg-brand-800 text-white font-semibold text-sm rounded-xl shadow-sm transition-colors cursor-pointer"
                  >
                    Search
                  </button>
                </div>
              </form>

              {/* 5 Popular Search Chips Based on Selected City */}
              <div className="flex flex-wrap items-center gap-2 mt-4">
                <span className="text-xs font-semibold text-slate-500 mr-1">
                  Popular in {displayCityShort}:
                </span>
                {popularChips.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => {
                      setSearchQuery(chip);
                      if (onSearchSubmit) onSearchSubmit(chip, selectedCity);
                    }}
                    className="px-3 py-1.5 rounded-full bg-slate-50 hover:bg-brand-50 border border-slate-200 hover:border-brand-300 text-xs font-medium text-slate-700 hover:text-brand-700 transition-colors cursor-pointer"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Real Local-Service Visual (No Competitor App Badges) */}
          <div className="lg:col-span-5">
            <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 shadow-lg aspect-[4/3] lg:aspect-[5/4]">
              <img
                src="https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=900&auto=format&fit=crop&q=85"
                alt="Verified local technician providing trusted doorstep service"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 via-slate-900/10 to-transparent" />

              <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-sm rounded-2xl p-4 border border-white shadow-md flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-accent-50 text-accent-600 flex items-center justify-center shrink-0 border border-accent-100">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      Verified Local Pros
                    </p>
                    <p className="text-xs text-slate-600 truncate">
                      Direct call & WhatsApp in {displayCityShort}
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-semibold shrink-0">
                  ₹0 Fee
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
