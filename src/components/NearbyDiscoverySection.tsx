'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  MapPin,
  ArrowRight,
  Navigation,
  Map as MapIcon,
  List as ListIcon,
  ShieldCheck,
  Store,
  Wrench,
  AlertTriangle,
} from 'lucide-react';
import GoogleMapsView, { MapMarkerItem } from '@/components/maps/GoogleMapsView';
import {
  CustomerLocationState,
  DEFAULT_CITY,
  getStoredCity,
  getStoredCustomerLocation,
} from '@/lib/preferences';
import { useSupabaseRealtimeSync } from '@/hooks/useSupabaseRealtimeSync';

export default function NearbyDiscoverySection() {
  const [city, setCity] = useState(DEFAULT_CITY);
  const [customerLoc, setCustomerLoc] = useState<CustomerLocationState | null>(null);
  const [viewMode, setViewMode] = useState<'split' | 'map' | 'list'>('split');
  const [radiusKm, setRadiusKm] = useState<number>(20);
  const [typeFilter, setTypeFilter] = useState<'all' | 'retailer' | 'provider'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [nearbyItems, setNearbyItems] = useState<any[]>([]);
  const [dbConnected, setDbConnected] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setCity(getStoredCity());
    setCustomerLoc(getStoredCustomerLocation());

    const onCity = (e: Event) => {
      const c = e as CustomEvent<string>;
      setCity(c.detail || getStoredCity());
    };
    const onLoc = (e: Event) => {
      const custom = e as CustomEvent<CustomerLocationState>;
      if (custom.detail) setCustomerLoc(custom.detail);
    };
    window.addEventListener('needora_city_change', onCity);
    window.addEventListener('needora_location_change', onLoc);
    return () => {
      window.removeEventListener('needora_city_change', onCity);
      window.removeEventListener('needora_location_change', onLoc);
    };
  }, []);

  const fetchNearby = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({
      radiusKm: String(radiusKm),
      type: typeFilter,
    });
    if (customerLoc?.latitude != null && customerLoc?.longitude != null) {
      params.set('lat', String(customerLoc.latitude));
      params.set('lng', String(customerLoc.longitude));
    }
    if (categoryFilter !== 'All') {
      params.set('category', categoryFilter);
    }

    fetch(`/api/maps/nearby?${params.toString()}`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => {
        setDbConnected(Boolean(json.dbConnected));
        setNearbyItems(Array.isArray(json.items) ? json.items : []);
      })
      .catch(() => {
        setDbConnected(false);
        setNearbyItems([]);
      })
      .finally(() => setLoading(false));
  }, [customerLoc?.latitude, customerLoc?.longitude, radiusKm, typeFilter, categoryFilter]);

  useEffect(() => {
    fetchNearby();
  }, [fetchNearby]);

  useSupabaseRealtimeSync({
    channelName: 'needora-home-nearby-maps',
    tables: ['retailer_profiles', 'service_provider_profiles'],
    onSync: fetchNearby,
  });

  const categories = [
    'All',
    ...Array.from(new Set(nearbyItems.map((s) => s.category).filter(Boolean))).slice(0, 6),
  ];

  const sortedItems = [...nearbyItems].sort(
    (a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999)
  );

  const mapMarkers: MapMarkerItem[] = sortedItems.map((s) => ({
    id: s.id,
    name: s.name,
    category: s.category,
    address: s.address || s.locality || '',
    locality: s.locality,
    city: s.city || '',
    state: s.state,
    country: s.country,
    postalCode: s.postalCode,
    latitude: s.latitude,
    longitude: s.longitude,
    distanceKm: s.distanceKm,
    verified: s.verified,
    isOnline: s.isOnline,
    href: s.href,
    businessType: s.businessType,
  }));

  return (
    <section id="nearby-discovery" className="py-12 bg-slate-50/70 border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-navy-900">
              Nearby Verified Shops &amp; Services Map
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              PostGIS geographical search within {radiusKm} km of{' '}
              <span className="font-semibold text-navy-900">
                {customerLoc?.formattedAddress || city}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={radiusKm}
              onChange={(e) => setRadiusKm(Number(e.target.value))}
              aria-label="Search radius"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-navy-900"
            >
              {[5, 10, 20, 50].map((r) => (
                <option key={r} value={r}>
                  Within {r} km
                </option>
              ))}
            </select>

            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs font-semibold">
              {(['all', 'retailer', 'provider'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`px-2.5 py-1 rounded-md cursor-pointer capitalize ${
                    typeFilter === t ? 'bg-brand-500 text-white' : 'text-slate-600'
                  }`}
                >
                  {t === 'provider' ? 'Services' : t === 'retailer' ? 'Retailers' : 'All'}
                </button>
              ))}
            </div>

            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setViewMode('split')}
                className={`px-2.5 py-1 rounded-md cursor-pointer ${
                  viewMode === 'split' ? 'bg-navy-900 text-white' : 'text-slate-600'
                }`}
              >
                Split
              </button>
              <button
                type="button"
                onClick={() => setViewMode('map')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md cursor-pointer ${
                  viewMode === 'map' ? 'bg-navy-900 text-white' : 'text-slate-600'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" /> Map
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md cursor-pointer ${
                  viewMode === 'list' ? 'bg-navy-900 text-white' : 'text-slate-600'
                }`}
              >
                <ListIcon className="w-3.5 h-3.5" /> List
              </button>
            </div>

            <Link
              href="/shops"
              className="inline-flex items-center gap-1 text-xs font-semibold text-navy-900 hover:text-brand-600 ml-1"
            >
              <span>Directory</span>
              <ArrowRight className="w-3.5 h-3.5 text-brand-500" />
            </Link>
          </div>
        </div>

        {/* Category Filter Pills */}
        {categories.length > 1 && (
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
        )}

        {/* Database Connection / Empty Results Honest Banner */}
        {dbConnected === false && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950 flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              Live Supabase / PostGIS connection is pending. Connect Supabase env vars in Vercel to render real registered shops &amp; service provider markers around your GPS location.
            </span>
          </div>
        )}

        {dbConnected && !loading && sortedItems.length === 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-600">
            No approved shops or active service providers found within <strong>{radiusKm} km</strong> of your selected location. Try widening the radius or changing location.
          </div>
        )}

        {/* Google Maps + Real Registered Cards Layout */}
        <div
          className={`grid grid-cols-1 ${
            viewMode === 'split' ? 'lg:grid-cols-12' : ''
          } gap-6 items-start`}
        >
          {viewMode !== 'list' && (
            <div className={viewMode === 'split' ? 'lg:col-span-6 lg:order-2' : 'w-full'}>
              <GoogleMapsView
                mode="directory"
                markers={mapMarkers}
                customerLocation={customerLoc}
                radiusKm={radiusKm}
                heightClass={viewMode === 'map' ? 'h-[440px]' : 'h-[390px]'}
              />
            </div>
          )}

          {viewMode !== 'map' && sortedItems.length > 0 && (
            <div
              className={`${
                viewMode === 'split' ? 'lg:col-span-6 lg:order-1' : ''
              } grid grid-cols-1 sm:grid-cols-2 gap-4`}
            >
              {sortedItems.slice(0, 6).map((biz) => {
                const isProvider = biz.businessType === 'service_provider';
                return (
                  <div
                    key={biz.id}
                    className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-2xs hover:shadow-card transition-all flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                            isProvider
                              ? 'bg-orange-50 text-[#FF681E]'
                              : 'bg-indigo-50 text-[#101A43]'
                          }`}
                        >
                          {isProvider ? <Wrench className="w-3 h-3" /> : <Store className="w-3 h-3" />}
                          {isProvider ? 'Service Partner' : 'Retailer Shop'}
                        </span>
                        {biz.verified && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-700">
                            <ShieldCheck className="w-3 h-3" /> Verified
                          </span>
                        )}
                      </div>

                      <h3 className="text-sm font-bold text-navy-900 truncate">{biz.name}</h3>
                      <div className="text-[11px] font-medium text-brand-600 truncate">
                        {biz.category}
                      </div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="truncate">
                          {biz.address}, {biz.city}
                        </span>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
                      <span className="font-bold text-navy-900">
                        {biz.distanceKm !== undefined ? `${biz.distanceKm} km away` : biz.city}
                      </span>
                      <div className="flex items-center gap-2.5">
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
                          Open &rarr;
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
