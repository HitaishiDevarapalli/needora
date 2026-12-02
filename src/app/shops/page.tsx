'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { SHOP_CATEGORIES, NEARBY_BUSINESSES } from '@/data/futuristicCatalog';
import { MOCK_MERCHANT_LISTINGS } from '@/data/mockData';
import { Star, MapPin, Phone, MessageCircle, ShieldCheck, Store, Search } from 'lucide-react';

function ShopsDirectoryContent() {
  const searchParams = useSearchParams();
  const initialCat = searchParams.get('category') || 'all';
  const [selectedSlug, setSelectedSlug] = useState(initialCat);
  const [searchQuery, setSearchQuery] = useState('');

  const combinedShops = [
    ...NEARBY_BUSINESSES.map((b) => ({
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
      whatsapp: b.whatsapp,
      hours: b.openHours,
    })),
    ...MOCK_MERCHANT_LISTINGS.slice(0, 6).map((m) => ({
      id: m.id,
      name: m.name,
      category: m.categorySlug.replace('-', ' '),
      city: m.city,
      area: m.location,
      rating: m.rating,
      reviews: `${m.ratingCount} reviews`,
      distance: `${m.distanceKm || 1.8} km`,
      image: m.image,
      phone: m.phone,
      whatsapp: m.whatsapp,
      hours: 'Open Now',
    })),
  ];

  const activeCategoryName =
    SHOP_CATEGORIES.find((c) => c.slug === selectedSlug)?.name.toLowerCase() || '';

  const filtered = combinedShops.filter((s) => {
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

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <span className="inline-flex items-center gap-2 text-xs font-bold text-brand-600 uppercase tracking-wider">
            <Store className="w-4 h-4" /> Shop Directory
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-navy-900 mt-1">
            Explore Verified Local Shops
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Browse grocery stores, pharmacies, restaurants, electronics, fashion, and education hubs near you.
          </p>
        </div>

        <div className="flex items-center bg-white border border-slate-200 rounded-full px-4 py-2 w-full md:w-80 shadow-xs">
          <Search className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter shops by name or city..."
            className="w-full text-sm text-navy-900 focus:outline-none bg-transparent"
          />
        </div>
      </div>

      {/* 8 Shop Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3 mb-8">
        <button
          type="button"
          onClick={() => setSelectedSlug('all')}
          className={`shrink-0 px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
            selectedSlug === 'all'
              ? 'bg-navy-900 text-white'
              : 'bg-white border border-slate-200 text-navy-800 hover:border-brand-300'
          }`}
        >
          All Shops
        </button>
        {SHOP_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedSlug(cat.slug)}
            className={`shrink-0 px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              selectedSlug === cat.slug
                ? 'bg-brand-500 text-white shadow-glow'
                : 'bg-white border border-slate-200 text-navy-800 hover:bg-brand-50'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {(filtered.length > 0 ? filtered : combinedShops).map((shop) => (
          <div
            key={shop.id}
            className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-card hover:shadow-glass transition-all flex flex-col"
          >
            <div className="relative h-48 bg-slate-100">
              <img src={shop.image} alt={shop.name} className="w-full h-full object-cover" />
              <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 text-emerald-700 text-[11px] font-bold">
                <ShieldCheck className="w-3.5 h-3.5" /> Verified
              </span>
              <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full bg-navy-900/80 text-white text-[11px] font-medium">
                {shop.hours}
              </span>
            </div>

            <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
              <div>
                <h2 className="text-base font-bold text-navy-900">{shop.name}</h2>
                <p className="text-xs font-medium text-brand-600 mt-0.5 capitalize">
                  {shop.category}
                </p>
                <div className="flex items-center gap-3 mt-2 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1 font-bold text-navy-900">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {shop.rating} ({shop.reviews})
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-brand-500" />
                    {shop.distance}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1.5 line-clamp-1">{shop.area}</p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                <a
                  href={`tel:${shop.phone}`}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy-900 text-xs font-semibold"
                >
                  <Phone className="w-3.5 h-3.5" /> Call
                </a>
                <a
                  href={`https://wa.me/${shop.whatsapp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                </a>
                <Link
                  href={`/businesses/${shop.id}`}
                  className="px-3.5 py-2 rounded-xl bg-navy-900 hover:bg-brand-600 text-white text-xs font-semibold"
                >
                  Details
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}

export default function ShopsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50/40">
      <Header />
      <Suspense fallback={<div className="flex-1 max-w-7xl mx-auto p-10 text-sm text-slate-500">Loading shops...</div>}>
        <ShopsDirectoryContent />
      </Suspense>
      <Footer />
    </div>
  );
}
