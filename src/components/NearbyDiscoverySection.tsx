'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Star,
  MapPin,
  Heart,
  ChevronRight,
  ArrowRight,
  Navigation,
  Clock,
  Phone,
  MessageCircle,
  Map as MapIcon,
} from 'lucide-react';
import { NEARBY_BUSINESSES, NearbyBusinessCard } from '@/data/futuristicCatalog';
import { DEFAULT_CITY, getCityKey, getStoredCity } from '@/lib/preferences';

export default function NearbyDiscoverySection() {
  const [city, setCity] = useState(DEFAULT_CITY);
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});
  const [activeId, setActiveId] = useState<string>(NEARBY_BUSINESSES[0].id);
  const [showMap, setShowMap] = useState<boolean>(true);

  useEffect(() => {
    setCity(getStoredCity());
    const onCity = (e: Event) => {
      const c = e as CustomEvent<string>;
      setCity(c.detail || getStoredCity());
    };
    window.addEventListener('needora_city_change', onCity);
    return () => window.removeEventListener('needora_city_change', onCity);
  }, []);

  const cityKey = getCityKey(city);
  const cityMatches = NEARBY_BUSINESSES.filter(
    (b) => b.city.toLowerCase() === cityKey.toLowerCase()
  );
  const visibleBusinesses: NearbyBusinessCard[] = (
    cityMatches.length >= 3 ? cityMatches : NEARBY_BUSINESSES
  ).slice(0, 3);

  const selectedBusiness =
    NEARBY_BUSINESSES.find((b) => b.id === activeId) || visibleBusinesses[0];

  const toggleFav = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    e.preventDefault();
    setFavorites((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section id="nearby-discovery" className="py-12 sm:py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header matching Reference */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-7">
          <div className="flex items-center gap-2.5">
            <span className="w-6 h-[2.5px] bg-brand-500 rounded-full" />
            <div>
              <h2 className="font-display text-2xl sm:text-[26px] font-bold text-navy-900 tracking-tight">
                Nearby Businesses
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Live distance, ratings &amp; interactive neighborhood map near {city.split(',')[0]}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setShowMap(!showMap)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                showMap
                  ? 'bg-brand-50 border-brand-200 text-brand-700'
                  : 'bg-white border-slate-200 text-navy-800 hover:bg-slate-50'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>{showMap ? 'Interactive Map On' : 'Show Map'}</span>
            </button>

            <Link
              href="/explore"
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-navy-900 hover:text-brand-600 transition-colors group"
            >
              <span>View All</span>
              <ArrowRight className="w-4 h-4 text-brand-500 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>

        {/* Cards Row matching Reference Layout */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {visibleBusinesses.map((biz, idx) => {
            const isSelected = activeId === biz.id;
            const isFav = !!favorites[biz.id];
            return (
              <motion.div
                key={biz.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: idx * 0.06 }}
                onMouseEnter={() => setActiveId(biz.id)}
                onClick={() => setActiveId(biz.id)}
                className={`group bg-white rounded-2xl border overflow-hidden transition-all cursor-pointer flex flex-col ${
                  isSelected && showMap
                    ? 'border-brand-400 shadow-glass -translate-y-0.5'
                    : 'border-slate-200/80 shadow-card hover:shadow-glass hover:-translate-y-1'
                }`}
              >
                <div className="relative h-44 bg-slate-100 overflow-hidden">
                  <img
                    src={biz.image}
                    alt={biz.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <button
                    type="button"
                    onClick={(e) => toggleFav(e, biz.id)}
                    aria-label="Save favorite business"
                    className={`absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center shadow-sm transition-colors cursor-pointer ${
                      isFav
                        ? 'bg-rose-500 text-white'
                        : 'bg-white/95 text-navy-900 hover:text-rose-500'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                  </button>

                  <span className="absolute bottom-3 left-3 px-2.5 py-0.5 rounded-full bg-white/95 backdrop-blur-xs text-[10px] font-bold text-emerald-700 flex items-center gap-1 shadow-2xs">
                    <Clock className="w-3 h-3" />
                    {biz.openHours}
                  </span>
                </div>

                <div className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-navy-900 group-hover:text-brand-600 transition-colors truncate">
                      {biz.name}
                    </h3>
                    <div className="flex items-center gap-1.5 text-xs text-slate-600 mt-1">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />
                      <span className="font-bold text-navy-900">{biz.rating}</span>
                      <span className="text-slate-400">({biz.reviewsLabel})</span>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-slate-500 mt-1">
                      <MapPin className="w-3.5 h-3.5 text-brand-500 shrink-0" />
                      <span>
                        {biz.distanceKm} km &bull; {biz.area}
                      </span>
                    </div>
                  </div>

                  <Link
                    href="/shops"
                    onClick={(e) => e.stopPropagation()}
                    aria-label={`Open ${biz.name}`}
                    className="w-9 h-9 rounded-full bg-slate-50 group-hover:bg-brand-500 text-navy-900 group-hover:text-white flex items-center justify-center transition-colors shrink-0"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Interactive Neighborhood Discovery Map with Animated Pins */}
        {showMap && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            className="mt-6 rounded-3xl border border-slate-200/80 bg-gradient-to-br from-[#F4F8FF] via-white to-[#FFF7F2] p-4 sm:p-5 shadow-card grid grid-cols-1 lg:grid-cols-12 gap-5 items-center"
          >
            {/* Interactive Futuristic Map Canvas */}
            <div className="lg:col-span-8 relative h-64 sm:h-72 rounded-2xl overflow-hidden bg-[#EAF1FB] border border-blue-100">
              {/* Futuristic vector road grid */}
              <svg
                className="absolute inset-0 w-full h-full text-white"
                viewBox="0 0 800 320"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <defs>
                  <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                    <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#DCE7F7" strokeWidth="1" />
                  </pattern>
                </defs>
                <rect width="800" height="320" fill="url(#grid)" />
                <path d="M 0 110 Q 260 65 800 140" stroke="#FFFFFF" strokeWidth="14" fill="none" />
                <path d="M 0 235 Q 420 190 800 225" stroke="#FFFFFF" strokeWidth="10" fill="none" />
                <path d="M 220 0 Q 260 170 310 320" stroke="#FFFFFF" strokeWidth="12" fill="none" />
                <path d="M 550 0 Q 510 150 585 320" stroke="#FFFFFF" strokeWidth="9" fill="none" />
                {/* River / Park subtle accent */}
                <path d="M 0 285 Q 350 265 800 300 L 800 320 L 0 320 Z" fill="#D5E9FF" />
              </svg>

              {/* Center "You are here" pulse */}
              <div
                style={{ left: '48%', top: '50%' }}
                className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
              >
                <span className="absolute -inset-6 rounded-full bg-brand-500/15 animate-ping" />
                <div className="w-4 h-4 rounded-full bg-navy-900 border-2 border-white shadow-md" />
              </div>

              {/* Animated Interactive Business Map Pins */}
              {NEARBY_BUSINESSES.map((pin) => {
                const active = activeId === pin.id;
                return (
                  <button
                    key={pin.id}
                    type="button"
                    onClick={() => setActiveId(pin.id)}
                    style={{ left: `${pin.mapX}%`, top: `${pin.mapY}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 z-10 group cursor-pointer transition-transform ${
                      active ? 'scale-110 z-20' : 'hover:scale-105'
                    }`}
                    aria-label={`Inspect ${pin.name} on map`}
                  >
                    {active && (
                      <span className="absolute -inset-3 rounded-full bg-brand-500/30 animate-ping" />
                    )}
                    <div
                      className={`relative px-2.5 py-1 rounded-full text-[11px] font-bold shadow-md border flex items-center gap-1 whitespace-nowrap ${
                        active
                          ? 'bg-brand-500 text-white border-white'
                          : 'bg-white text-navy-900 border-slate-200'
                      }`}
                    >
                      <MapPin
                        className={`w-3 h-3 ${active ? 'text-white' : 'text-brand-500'}`}
                      />
                      <span>{pin.name}</span>
                    </div>
                  </button>
                );
              })}

              <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-white/90 backdrop-blur-xs text-[11px] font-semibold text-navy-900 shadow-xs flex items-center gap-1.5">
                <Navigation className="w-3 h-3 text-brand-500" />
                <span>Live Hyperlocal Radar &bull; {city.split(',')[0]}</span>
              </div>
            </div>

            {/* Selected Map Pin Details Panel */}
            <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-100 p-4 shadow-xs space-y-3">
              <div className="flex items-start gap-3">
                <img
                  src={selectedBusiness.image}
                  alt={selectedBusiness.name}
                  className="w-16 h-16 rounded-xl object-cover shrink-0"
                />
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-brand-600">
                    {selectedBusiness.category}
                  </span>
                  <h4 className="text-base font-bold text-navy-900 truncate">
                    {selectedBusiness.name}
                  </h4>
                  <div className="flex items-center gap-2 text-xs text-slate-600 mt-0.5">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span className="font-bold text-navy-900">{selectedBusiness.rating}</span>
                    <span>&bull; {selectedBusiness.distanceKm} km</span>
                  </div>
                </div>
              </div>

              <div className="text-xs text-slate-600 space-y-1">
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-brand-500 shrink-0" />
                  <span>
                    {selectedBusiness.area}, {selectedBusiness.city}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-emerald-700 font-medium">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>{selectedBusiness.openHours}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <a
                  href={`tel:${selectedBusiness.phone}`}
                  className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy-900 text-xs font-semibold transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call Now</span>
                </a>
                <a
                  href={`https://wa.me/${selectedBusiness.whatsapp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-semibold transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </section>
  );
}
