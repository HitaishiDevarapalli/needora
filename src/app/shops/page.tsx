'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import GoogleMapsView, { MapMarkerItem } from '@/components/maps/GoogleMapsView';
import { SHOP_CATEGORIES } from '@/data/futuristicCatalog';
import { useSupabaseRealtimeSync } from '@/hooks/useSupabaseRealtimeSync';
import { CustomerLocationState, getStoredCustomerLocation } from '@/lib/preferences';
import {
  MapPin,
  ShieldCheck,
  Store,
  Search,
  Map as MapIcon,
  List as ListIcon,
  Navigation,
  AlertTriangle,
} from 'lucide-react';

function ShopsDirectoryContent() {
  const searchParams = useSearchParams();
  const initialCat = searchParams.get('category') || 'all';
  const [selectedSlug, setSelectedSlug] = useState(initialCat);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [radiusKm, setRadiusKm] = useState<number>(20);
  const [customerLoc, setCustomerLoc] = useState<CustomerLocationState | null>(null);
  const [liveShops, setLiveShops] = useState<any[]>([]);
  const [liveShopCategories, setLiveShopCategories] = useState<any[]>([]);
  const [dbConnected, setDbConnected] = useState<boolean | null>(null);

  useEffect(() => {
    setCustomerLoc(getStoredCustomerLocation());
    const onLoc = (e: Event) => {
      const custom = e as CustomEvent<CustomerLocationState>;
      if (custom.detail) setCustomerLoc(custom.detail);
    };
    window.addEventListener('needora_location_change', onLoc);
    return () => window.removeEventListener('needora_location_change', onLoc);
  }, []);

  const loadShops = useCallback(() => {
    const params = new URLSearchParams({
      type: 'retailer',
      radiusKm: String(radiusKm),
    });
    if (customerLoc?.latitude != null && customerLoc?.longitude != null) {
      params.set('lat', String(customerLoc.latitude));
      params.set('lng', String(customerLoc.longitude));
    }
    if (searchQuery.trim()) {
      params.set('q', searchQuery.trim());
    }

    Promise.all([
      fetch(`/api/maps/nearby?${params.toString()}`, { cache: 'no-store' }).then((r) => r.json()),
      fetch('/api/sync/discovery', { cache: 'no-store' }).then((r) => r.json()),
    ])
      .then(([nearbyJson, discJson]) => {
        const connected = Boolean(nearbyJson.dbConnected || discJson.dbConnected);
        setDbConnected(connected);
        setLiveShops(Array.isArray(nearbyJson.items) ? nearbyJson.items : []);
        const shopCats = (Array.isArray(discJson.categories) ? discJson.categories : []).filter(
          (c: any) => c.category_type === 'shop'
        );
        if (shopCats.length > 0) setLiveShopCategories(shopCats);
      })
      .catch(() => {
        setDbConnected(false);
        setLiveShops([]);
      });
  }, [customerLoc?.latitude, customerLoc?.longitude, radiusKm, searchQuery]);

  useEffect(() => {
    loadShops();
  }, [loadShops]);

  useSupabaseRealtimeSync({
    channelName: 'needora-customer-shops',
    tables: ['retailer_profiles', 'categories'],
    onSync: loadShops,
  });

  const shopCatOptions =
    dbConnected && liveShopCategories.length > 0
      ? liveShopCategories.map((c: any) => ({ id: c.id, slug: c.slug, name: c.name }))
      : SHOP_CATEGORIES;

  const activeCategoryName =
    shopCatOptions.find((c) => c.slug === selectedSlug)?.name.toLowerCase() || '';

  const filtered = liveShops.filter((s) => {
    const matchesCat =
      selectedSlug === 'all' ||
      (s.category || '').toLowerCase().includes(activeCategoryName.split(' ')[0]) ||
      selectedSlug.includes((s.category || '').toLowerCase().split(' ')[0]);
    return matchesCat;
  });

  const markers: MapMarkerItem[] = filtered.map((s) => ({
    id: s.id,
    name: s.name,
    category: s.category,
    address: s.address || s.locality || '',
    locality: s.locality,
    city: s.city,
    state: s.state,
    country: s.country,
    postalCode: s.postalCode,
    latitude: s.latitude,
    longitude: s.longitude,
    distanceKm: s.distanceKm,
    verified: s.verified,
    businessType: 'retailer',
    href: `/businesses/${s.id}`,
  }));

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-2 text-xs font-bold text-brand-600 uppercase tracking-wider">
            <Store className="w-4 h-4" /> Approved Retailer Directory (PostGIS)
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-navy-900 mt-1">
            Explore Verified Local Shops
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Showing KYC-verified shops within {radiusKm} km sorted by distance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-white border border-slate-200 rounded-lg px-3 py-2 w-full md:w-64">
            <Search className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter shops by name or locality..."
              className="w-full text-xs text-navy-900 focus:outline-none bg-transparent"
            />
          </div>
          <select
            value={radiusKm}
            onChange={(e) => setRadiusKm(Number(e.target.value))}
            aria-label="Radius filter"
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-navy-900"
          >
            {[5, 10, 20, 50].map((r) => (
              <option key={r} value={r}>
                {r} km
              </option>
            ))}
          </select>
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs font-semibold shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md cursor-pointer ${
                viewMode === 'list' ? 'bg-navy-900 text-white' : 'text-slate-600'
              }`}
            >
              <ListIcon className="w-3.5 h-3.5" /> List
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
          </div>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2">
        <button
          type="button"
          onClick={() => setSelectedSlug('all')}
          className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
            selectedSlug === 'all'
              ? 'bg-navy-900 text-white'
              : 'bg-white border border-slate-200 text-navy-800'
          }`}
        >
          All Shops
        </button>
        {shopCatOptions.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedSlug(cat.slug)}
            className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              selectedSlug === cat.slug
                ? 'bg-brand-500 text-white'
                : 'bg-white border border-slate-200 text-navy-800'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {dbConnected === false && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs font-semibold text-amber-950 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            Connect Supabase environment variables in Vercel to display real registered shop coordinates.
          </span>
        </div>
      )}

      {viewMode === 'map' ? (
        <GoogleMapsView
          mode="directory"
          markers={markers}
          customerLocation={customerLoc}
          radiusKm={radiusKm}
          heightClass="h-[500px]"
        />
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
          {dbConnected
            ? `No verified shops found within ${radiusKm} km matching this filter.`
            : 'No registered shops available yet.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((shop) => (
            <div
              key={shop.id}
              className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs hover:shadow-card transition-all flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-brand-600">{shop.category}</span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                    <ShieldCheck className="w-3.5 h-3.5" /> Verified
                  </span>
                </div>
                <h2 className="text-base font-bold text-navy-900">{shop.name}</h2>
                <p className="text-xs text-slate-500">
                  {shop.address}, {shop.city} {shop.postalCode}
                </p>
                {shop.distanceKm !== undefined && (
                  <div className="inline-flex items-center gap-1 text-xs font-bold text-navy-900">
                    <MapPin className="w-3.5 h-3.5 text-brand-500" />
                    {shop.distanceKm} km away
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${shop.latitude},${shop.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-navy-900 text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Navigation className="w-3.5 h-3.5 text-brand-500" /> Directions
                </a>
                <Link
                  href={`/businesses/${shop.id}`}
                  className="ml-auto px-3.5 py-2 rounded-lg bg-navy-900 hover:bg-brand-600 text-white text-xs font-semibold"
                >
                  Storefront
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}

export default function ShopsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50/40">
      <Header />
      <Suspense fallback={<div className="flex-1 p-10 text-xs text-slate-500">Loading shops...</div>}>
        <ShopsDirectoryContent />
      </Suspense>
      <Footer />
    </div>
  );
}
