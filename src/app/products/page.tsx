'use client';

import React, { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { PRODUCT_CATEGORIES, PRODUCT_SHOWCASE } from '@/data/futuristicCatalog';
import { Star, MapPin, ShoppingBag, Search, Phone, MessageCircle } from 'lucide-react';

function ProductsDirectoryContent() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get('category') || 'All';
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [query, setQuery] = useState('');

  const filtered = PRODUCT_SHOWCASE.filter((item) => {
    const matchCat =
      selectedCategory === 'All' ||
      item.category.toLowerCase() === selectedCategory.toLowerCase();
    const matchQuery =
      !query.trim() ||
      item.name.toLowerCase().includes(query.toLowerCase()) ||
      item.shopName.toLowerCase().includes(query.toLowerCase());
    return matchCat && matchQuery;
  });

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <span className="inline-flex items-center gap-2 text-xs font-bold text-brand-600 uppercase tracking-wider">
            <ShoppingBag className="w-4 h-4" /> Nearby Inventory
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-navy-900 mt-1">
            Explore Local Products
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Compare live prices, specifications, and same-day pickup options from verified stores nearby.
          </p>
        </div>

        <div className="flex items-center bg-white border border-slate-200 rounded-full px-4 py-2 w-full md:w-80 shadow-xs">
          <Search className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search gadgets, fashion, groceries..."
            className="w-full text-sm text-navy-900 focus:outline-none bg-transparent"
          />
        </div>
      </div>

      {/* 8 Product Categories */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3 mb-8">
        <button
          type="button"
          onClick={() => setSelectedCategory('All')}
          className={`shrink-0 px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
            selectedCategory === 'All'
              ? 'bg-navy-900 text-white'
              : 'bg-white border border-slate-200 text-navy-800 hover:border-brand-300'
          }`}
        >
          All Categories
        </button>
        {PRODUCT_CATEGORIES.map((pc) => (
          <button
            key={pc.id}
            type="button"
            onClick={() => setSelectedCategory(pc.name)}
            className={`shrink-0 px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              selectedCategory === pc.name
                ? 'bg-brand-500 text-white shadow-glow'
                : 'bg-white border border-slate-200 text-navy-800 hover:bg-brand-50'
            }`}
          >
            {pc.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {filtered.map((prod) => (
          <div
            key={prod.id}
            className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-card hover:shadow-glass transition-all flex flex-col"
          >
            <div className="relative h-48 bg-slate-100">
              <img src={prod.image} alt={prod.name} className="w-full h-full object-cover" />
              <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-[11px] font-bold text-navy-900">
                {prod.category}
              </span>
            </div>
            <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
              <div>
                <h2 className="text-sm font-bold text-navy-900">{prod.name}</h2>
                <p className="text-[11px] text-slate-500 mt-1">{prod.unit}</p>
                <p className="text-xs text-slate-600 mt-1.5 line-clamp-2">{prod.details}</p>
                <div className="flex items-baseline gap-2 mt-3">
                  <span className="text-lg font-extrabold text-navy-900">
                    ₹{prod.price.toLocaleString('en-IN')}
                  </span>
                  {prod.originalPrice && (
                    <span className="text-xs text-slate-400 line-through">
                      ₹{prod.originalPrice.toLocaleString('en-IN')}
                    </span>
                  )}
                  <span className="ml-auto text-xs font-semibold text-amber-600 flex items-center gap-0.5">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {prod.rating}
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-2.5">
                <div className="text-xs">
                  <div className="font-semibold text-navy-900 truncate">{prod.shopName}</div>
                  <div className="text-slate-500 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3 h-3 text-brand-500" />
                    <span>{prod.distanceKm} km &bull; {prod.shopCity}</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href="tel:9848012340"
                    className="inline-flex items-center justify-center gap-1 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy-900 text-xs font-semibold"
                  >
                    <Phone className="w-3.5 h-3.5" /> Call Store
                  </a>
                  <a
                    href={`https://wa.me/919848012340?text=${encodeURIComponent(
                      `Hi! Is "${prod.name}" (₹${prod.price}) currently available for pickup at ${prod.shopName}?`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-semibold"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> Reserve
                  </a>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}

export default function ProductsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50/40">
      <Header />
      <Suspense fallback={<div className="flex-1 max-w-7xl mx-auto p-10 text-sm text-slate-500">Loading products...</div>}>
        <ProductsDirectoryContent />
      </Suspense>
      <Footer />
    </div>
  );
}
