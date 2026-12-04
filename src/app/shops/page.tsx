'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import GoogleMapsView, { MapMarkerItem } from '@/components/maps/GoogleMapsView';
import { SHOP_CATEGORIES, NEARBY_BUSINESSES } from '@/data/futuristicCatalog';
import { useSupabaseRealtimeSync } from '@/hooks/useSupabaseRealtimeSync';
import {
  Star,
  MapPin,
  Phone,
  ShieldCheck,
  Store,
  Search,
  Map as MapIcon,
  List as ListIcon,
  Navigation,
} from 'lucide-react';

function ShopsDirectoryContent() {
  const searchParams = useSearchParams();
  const initialCat = searchParams.get('category') || 'all';
  const [selectedSlug, setSelectedSlug] = useState(initialCat);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [liveShops, setLiveShops] = useState<any[]>([]);
  const [liveShopCategories, setLiveShopCategories] = useState<any[]>([]);
  const [dbConnected, setDbConnected] = useState<boolean | null>(null);

  const loadShops = useCallback(() => {
    fetch('/api/sync/discovery', { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => {
        setDbConnected(Boolean(json.dbConnected));
        if (json.dbConnected) {
          setLiveShops(Array.isArray(json.retailers) ? json.retailers : []);
          const shopCats = (Array.isArray(json.categories) ? json.categories : []).filter(
            (c: any) => c.category_type === 'shop'
          );
          if (shopCats.length > 0) setLiveShopCategories(shopCats);
        }
      })
      .catch(() => setDbConnected(false));
  }, []);

  useEffect(() => {
    loadShops();
  }, [loadShops]);

  useSupabaseRealtimeSync({
    channelName: 'needora-customer-shops',
    tables: ['retailer_profiles', 'categories'],
    onSync: loadShops,
  });

  const pool = dbConnected
    ? liveShops.map((s) => ({
        id: s.id,
        name: s.business_name,
        category: s.primary_category,
        city: s.city || 'Vijayawada',
        area: s.address_line || '',
        rating: 4.8,
        reviews: 'Verified Shop',
        distance: 'Nearby',
        image:
          'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=700&auto=format&fit=crop&q=80',
        phone: '',
        hours: 'Open Today',
        latitude: s.latitude ?? 16.5062,
        longitude: s.longitude ?? 80.648,
      }))
    : NEARBY_BUSINESSES.map((b, i) => ({
        id: b.id,
        name: b.name,
        category: b.category,
        city: b.city,
        area: b.area,
        rating: b.rating,
        reviews: b.reviewsLabel,
        distance: `${b.distanceKm} km`,
        image: b.image,
        phone: b.phone,
        hours: b.openHours,
        latitude: 16.5062 + (i - 2) * 0.008,
        longitude: 80.648 + (i % 3) * 0.01,
      }));

  const shopCatOptions =
    dbConnected && liveShopCategories.length > 0
      ? liveShopCategories.map((c: any) => ({ id: c.id, slug: c.slug, name: c.name }))
      : SHOP_CATEGORIES;

  const activeCategoryName =
    shopCatOptions.find((c) => c.slug === selectedSlug)?.name.toLowerCase() || '';

  const filtered = pool.filter((s) => {
    const matchesCat =
      selectedSlug === 'all' ||
      s.category.toLowerCase().includes(activeCategoryName.split(' ')[0]) ||
      selectedSlug.includes(s.category.toLowerCase().split(' ')[0]);
    const matchesQuery =
      !searchQuery.trim() ||
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.city.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesQuery;
  });

  const markers: MapMarkerItem[] = (filtered.length > 0 ? filtered : pool).map((s) => ({
    id: s.id,
    name: s.name,
    category: s.category,
    address: s.area,
    city: s.city,
    latitude: s.latitude,
    longitude: s.longitude,
    rating: s.rating,
    href: `/businesses/${s.id}`,
  }));

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-2 text-xs font-bold text-brand-600 uppercase tracking-wider">
            <Store className="w-4 h-4" /> Approved Retailer Directory
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-navy-900 mt-1">
            Explore Verified Local Shops
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Only admin-approved and KYC-verified shops appear here with live coordinates &amp; hours.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center bg-white border border-slate-200 rounded-lg px-3 py-2 w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter shops by name or locality..."
              className="w-full text-xs text-navy-900 focus:outline-none bg-transparent"
            />
          </div>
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

      {viewMode === 'map' ? (
        <GoogleMapsView mode="directory" markers={markers} heightClass="h-[480px]" />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {(filtered.length > 0 ? filtered : pool).map((shop) => (
            <div
              key={shop.id}
              className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs hover:shadow-card transition-all flex flex-col justify-between"
            >
              <div>
                <div className="relative h-44 bg-slate-100">
                  <img src={shop.image} alt={shop.name} className="w-full h-full object-cover" />
                  <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-white/95 text-emerald-700 text-[10px] font-bold">
                    <ShieldCheck className="w-3.5 h-3.5" /> Verified
                  </span>
                </div>

                <div className="p-4 space-y-2">
                  <h2 className="text-base font-bold text-navy-900">{shop.name}</h2>
                  <div className="text-xs font-medium text-brand-600">{shop.category}</div>
                  <div className="flex items-center gap-3 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1 font-semibold text-navy-900">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      {shop.rating} ({shop.reviews})
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-brand-500" />
                      {shop.distance}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 truncate">
                    {shop.area}, {shop.city}
                  </p>
                </div>
              </div>

              <div className="px-4 pb-4 pt-3 border-t border-slate-100 flex items-center gap-2">
                {shop.phone && (
                  <a
                    href={`tel:${shop.phone}`}
                    className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-navy-900 text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Phone className="w-3.5 h-3.5" /> Call
                  </a>
                )}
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
