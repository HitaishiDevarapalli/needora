'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Search, Mic, MapPin, ShieldCheck, ArrowRight, Sparkles, Compass, AlertTriangle } from 'lucide-react';
import {
  CustomerLocationState,
  DEFAULT_CITY,
  getPopularChipsForCity,
  getStoredCity,
  getStoredCustomerLocation,
  persistCustomerLocation,
} from '@/lib/preferences';
import { describeGpsAccuracy, useBrowserGeolocation } from '@/hooks/useBrowserGeolocation';

interface HeroProps {
  onSearchSubmit: (query: string, city?: string) => void;
  onOpenVoiceSearch: () => void;
}

export default function Hero({ onSearchSubmit, onOpenVoiceSearch }: HeroProps) {
  const [query, setQuery] = useState('');
  const [city, setCity] = useState(DEFAULT_CITY);
  const [customerLoc, setCustomerLoc] = useState<CustomerLocationState | null>(null);
  const { detecting, error: gpsError, detectLocation } = useBrowserGeolocation();

  useEffect(() => {
    setCity(getStoredCity());
    setCustomerLoc(getStoredCustomerLocation());

    const handleCityChange = (e: Event) => {
      const custom = e as CustomEvent<string>;
      setCity(custom.detail || getStoredCity());
    };
    const handleLocationChange = (e: Event) => {
      const custom = e as CustomEvent<CustomerLocationState>;
      if (custom.detail) setCustomerLoc(custom.detail);
    };
    window.addEventListener('needora_city_change', handleCityChange);
    window.addEventListener('needora_location_change', handleLocationChange);
    return () => {
      window.removeEventListener('needora_city_change', handleCityChange);
      window.removeEventListener('needora_location_change', handleLocationChange);
    };
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit(query, customerLoc?.city || city);
  };

  const handleDetectMyLocation = async () => {
    const gps = await detectLocation();
    if (!gps) return;
    let formattedAddress = `${gps.latitude.toFixed(5)}, ${gps.longitude.toFixed(5)}`;
    let locality = '';
    let resolvedCity = '';
    let state = '';
    let country = 'India';
    let postalCode = '';
    try {
      const res = await fetch(`/api/maps/geocode?lat=${gps.latitude}&lng=${gps.longitude}`);
      const json = await res.json();
      const hit = json.results?.[0];
      if (hit) {
        formattedAddress = hit.formattedAddress || formattedAddress;
        locality = hit.locality || '';
        resolvedCity = hit.city || '';
        state = hit.state || '';
        country = hit.country || 'India';
        postalCode = hit.postalCode || '';
      }
    } catch {
      // Keep raw coordinates if reverse geocode fails
    }
    const next: CustomerLocationState = {
      formattedAddress,
      locality,
      city: resolvedCity || locality || 'Current Location',
      state,
      country,
      postalCode,
      latitude: gps.latitude,
      longitude: gps.longitude,
      accuracyMeters: gps.accuracyMeters,
      source: 'gps',
      updatedAt: new Date().toISOString(),
    };
    setCustomerLoc(next);
    await persistCustomerLocation(next, true);
  };

  const chips = getPopularChipsForCity(city).slice(0, 4);

  return (
    <section className="bg-white border-b border-slate-100 py-12 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Discovery Copy & Search */}
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 text-xs font-semibold text-navy-900">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Verified Local Shops, Products &amp; Service Experts</span>
            </div>

            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-navy-900 leading-[1.1]">
              Discover Verified Local{' '}
              <span className="text-brand-500">Shops, Products &amp; Services</span>
            </h1>

            <p className="text-sm sm:text-base text-slate-600 max-w-xl leading-relaxed">
              Browse verified neighborhood retailers, order products in stock nearby, or connect directly with certified local service professionals.
            </p>

            {/* Clean Combined Search Bar + Optional Dora Entry */}
            <form
              onSubmit={handleSubmit}
              className="flex flex-col sm:flex-row items-stretch sm:items-center bg-white rounded-xl p-1.5 border border-slate-200 shadow-sm focus-within:border-navy-700 transition-colors gap-2 sm:gap-0 max-w-2xl"
            >
              <div className="flex items-center flex-1 min-w-0 px-3">
                <Search className="w-4 h-4 text-slate-400 shrink-0 mr-2.5" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search shops, products, services, or ask Dora AI..."
                  aria-label="Search local marketplace"
                  className="w-full py-2 text-sm text-navy-900 placeholder:text-slate-400 bg-transparent focus:outline-none min-w-0"
                />
                <button
                  type="button"
                  onClick={() =>
                    window.dispatchEvent(
                      new CustomEvent('needora_open_dora', { detail: { query } })
                    )
                  }
                  title="Ask Dora AI"
                  className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-[11px] font-semibold text-navy-800 mr-1 shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-3 h-3 text-brand-500" />
                  <span>Dora</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenVoiceSearch}
                  aria-label="Voice search"
                  className="p-1.5 rounded-lg text-slate-500 hover:text-navy-900 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                >
                  <Mic className="w-4 h-4" />
                </button>
              </div>

              <div className="hidden sm:block w-px h-6 bg-slate-200 mx-1" />

              <div className="flex items-center justify-between gap-2 pl-3 sm:pl-2 pr-0.5">
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new Event('needora_open_location_modal'))}
                  title="Choose or edit location with Google Places"
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-navy-900 hover:text-brand-600 cursor-pointer truncate max-w-[140px]"
                >
                  <MapPin className="w-4 h-4 text-brand-500 shrink-0" />
                  <span className="truncate">
                    {customerLoc?.locality || customerLoc?.city || city.split(',')[0]}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleDetectMyLocation()}
                  disabled={detecting}
                  title="Detect my location (GPS)"
                  aria-label="Detect my location"
                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-navy-900 cursor-pointer shrink-0 disabled:opacity-50"
                >
                  <Compass className="w-3.5 h-3.5 text-brand-500" />
                  <span className="hidden md:inline">{detecting ? 'GPS...' : 'Detect'}</span>
                </button>

                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg bg-navy-900 hover:bg-brand-600 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer shrink-0"
                >
                  <span>Search</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>

            {/* Customer GPS Status / Accuracy / Error Readout */}
            {gpsError && (
              <div className="max-w-2xl rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  {gpsError}
                </span>
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new Event('needora_open_location_modal'))}
                  className="underline font-bold shrink-0 cursor-pointer"
                >
                  Search Place
                </button>
              </div>
            )}

            {customerLoc?.latitude != null && customerLoc?.longitude != null && (
              <div className="max-w-2xl flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                <span className="inline-flex items-center gap-1 font-semibold text-navy-900">
                  <MapPin className="w-3.5 h-3.5 text-brand-500" />
                  {customerLoc.formattedAddress}
                </span>
                {customerLoc.accuracyMeters !== undefined && (
                  <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    {describeGpsAccuracy(customerLoc.accuracyMeters).note}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new Event('needora_open_location_modal'))}
                  className="text-brand-600 font-bold hover:underline cursor-pointer"
                >
                  Change location
                </button>
              </div>
            )}

            {/* Popular Searches */}
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              <span className="text-slate-400 font-medium">Popular:</span>
              {chips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => onSearchSubmit(chip, city)}
                  className="px-3 py-1 rounded-full bg-slate-50 hover:bg-slate-100 border border-slate-200 text-navy-800 font-medium transition-colors cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          {/* Right: Clean Real City Photography Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 shadow-card">
              <div className="relative h-64 sm:h-72">
                <img
                  src="/images/hero-cityscape.jpg"
                  alt="Local city marketplace on Needora"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-navy-950/65 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between text-white">
                  <div>
                    <div className="text-xs font-semibold text-brand-300 uppercase tracking-wider">
                      Hyperlocal Commerce &amp; Services
                    </div>
                    <div className="text-base font-bold mt-0.5">
                      {city.split(',')[0]} Neighborhood Network
                    </div>
                  </div>
                  <Link
                    href="/explore"
                    className="px-3 py-1.5 rounded-lg bg-white text-navy-900 text-xs font-semibold hover:bg-brand-50 transition-colors"
                  >
                    Open Map &rarr;
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
