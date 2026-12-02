'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Star,
  MapPin,
  ArrowRight,
  Clock,
  Navigation,
  Map as MapIcon,
  List as ListIcon,
  ShieldCheck,
} from 'lucide-react';
import GoogleMapsView, { MapMarkerItem } from '@/components/maps/GoogleMapsView';
import { NEARBY_BUSINESSES } from '@/data/futuristicCatalog';
import { DEFAULT_CITY, getStoredCity } from '@/lib/preferences';

export default function NearbyDiscoverySection() {
  const [city, setCity] = useState(DEFAULT_CITY);
  const [viewMode, setViewMode] = useState<'split' | 'map' | 'list'>('split');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [liveShops, setLiveShops] = useState<any[]>([]);

  useEffect(() => {
    setCity(getStoredCity());
    const onCity = (e: Event) => {
      const c = e as CustomEvent<string>;
      setCity(c.detail || getStoredCity());
    };
    window.addEventListener('needora_city_change', onCity);
    return () => window.removeEventListener('needora_city_change', onCity);
  }, []);

  useEffect(() => {
    fetch(`/api/discovery?city=${encodeURIComponent(city)}`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => {
        if (json.dbConnected && Array.isArray(json.shops)) {
          setLiveShops(json.shops);
        }
      })
      .catch(() => {});
  }, [city]);

  const normalizedShops =
    liveShops.length > 0
      ? liveShops.map((s) => ({
          id: s.id,
          slug: s.slug,
          name: s.name,
          category: s.category,
          rating: 4.7,
          reviewsLabel: `${s.reviewsCount || 0} reviews`,
          distanceKm: 1.5,
          city: s.city || 'Vijayawada',
          area: s.address || s.locality,
          openHours: 'Verified Open',
          image:
            s.coverImage ||
            'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=700&auto=format&fit=crop&q=80',
          latitude: s.latitude ?? 16.5062,
          longitude: s.longitude ?? 80.648,
          href: `/businesses/${s.id}`,
        }))
      : NEARBY_BUSINESSES.map((b, i) => ({
          id: b.id,
          slug: b.slug,
          name: b.name,
          category: b.category,
          rating: b.rating,
          reviewsLabel: b.reviewsLabel,
          distanceKm: b.distanceKm,
          city: b.city,
          area: b.area,
          openHours: b.openHours,
          image: b.image,
          latitude: 16.5062 + (i - 2) * 0.008,
          longitude: 80.648 + (i % 3) * 0.01,
          href: `/shops`,
        }));

  const categories = [
    'All',
    ...Array.from(new Set(normalizedShops.map((s) => s.category))).slice(0, 5),
  ];

  const filtered =
    categoryFilter === 'All'
      ? normalizedShops
      : normalizedShops.filter((s) => s.category === categoryFilter);

  const mapMarkers: MapMarkerItem[] = filtered.map((s) => ({
    id: s.id,
    name: s.name,
    category: s.category,
    address: s.area,
    city: s.city,
    latitude: s.latitude,
    longitude: s.longitude,
    rating: s.rating,
    distanceKm: s.distanceKm,
    href: s.href,
  }));

  return (
    <section id="nearby-discovery" className="py-12 bg-slate-50/70 border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-navy-900">
              Nearby Discovery &amp; Google Maps
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Verified shops and service locations around {city.split(',')[0]}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setViewMode('split')}
                className={`px-3 py-1.5 rounded-md cursor-pointer ${
                  viewMode === 'split' ? 'bg-navy-900 text-white' : 'text-slate-600'
                }`}
              >
                Split View
              </button>
              <button
                type="button"
                onClick={() => setViewMode('map')}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md cursor-pointer ${
                  viewMode === 'map' ? 'bg-navy-900 text-white' : 'text-slate-600'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" /> Map
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md cursor-pointer ${
                  viewMode === 'list' ? 'bg-navy-900 text-white' : 'text-slate-600'
                }`}
              >
                <ListIcon className="w-3.5 h-3.5" /> List
              </button>
            </div>

            <Link
              href="/explore"
              className="inline-flex items-center gap-1 text-xs font-semibold text-navy-900 hover:text-brand-600 ml-2"
            >
              <span>Explore Directory</span>
              <ArrowRight className="w-3.5 h-3.5 text-brand-500" />
            </Link>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-brand-500 text-white'
                  : 'bg-white border border-slate-200 text-navy-800 hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Google Maps + Cards Layout */}
        <div
          className={`grid grid-cols-1 ${
            viewMode === 'split' ? 'lg:grid-cols-12' : ''
          } gap-6 items-start`}
        >
          {viewMode !== 'map' && (
            <div
              className={`${
                viewMode === 'split' ? 'lg:col-span-6' : ''
              } grid grid-cols-1 sm:grid-cols-2 gap-4`}
            >
              {filtered.slice(0, 4).map((biz) => (
                <div
                  key={biz.id}
                  className="bg-white rounded-xl border border-slate-200/80 overflow-hidden shadow-2xs hover:shadow-card transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="relative h-36 bg-slate-100">
                      <img
                        src={biz.image}
                        alt={biz.name}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-white/95 text-[10px] font-bold text-emerald-700 inline-flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3" /> Verified
                      </span>
                    </div>
                    <div className="p-3.5 space-y-1">
                      <h3 className="text-sm font-bold text-navy-900 truncate">{biz.name}</h3>
                      <div className="text-[11px] font-medium text-brand-600 truncate">
                        {biz.category}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-600 pt-0.5">
                        <span className="inline-flex items-center gap-0.5 font-semibold text-navy-900">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                          {biz.rating}
                        </span>
                        <span>&bull; {biz.distanceKm} km</span>
                      </div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="truncate">{biz.area}</span>
                      </div>
                    </div>
                  </div>

                  <div className="px-3.5 pb-3.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                      <Clock className="w-3 h-3" /> {biz.openHours}
                    </span>
                    <div className="flex items-center gap-2">
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${biz.latitude},${biz.longitude}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-navy-900 hover:text-brand-600 inline-flex items-center gap-0.5"
                      >
                        <Navigation className="w-3 h-3 text-brand-500" /> Map
                      </a>
                      <Link
                        href={biz.href}
                        className="font-semibold text-navy-900 hover:text-brand-600"
                      >
                        Visit &rarr;
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {viewMode !== 'list' && (
            <div className={viewMode === 'split' ? 'lg:col-span-6' : 'w-full'}>
              <GoogleMapsView
                mode="directory"
                markers={mapMarkers}
                heightClass={viewMode === 'map' ? 'h-[420px]' : 'h-[360px]'}
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
