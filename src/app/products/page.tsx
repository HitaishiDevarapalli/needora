'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { PRODUCT_CATEGORIES, PRODUCT_SHOWCASE } from '@/data/futuristicCatalog';
import { useSupabaseRealtimeSync } from '@/hooks/useSupabaseRealtimeSync';
import { MapPin, ShoppingBag, Search, ShoppingCart, Navigation } from 'lucide-react';

function ProductsDirectoryContent() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get('category') || 'All';
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [query, setQuery] = useState('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [liveProducts, setLiveProducts] = useState<any[]>([]);
  const [liveCategories, setLiveCategories] = useState<any[]>([]);
  const [dbConnected, setDbConnected] = useState<boolean | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadDiscovery = useCallback(() => {
    fetch('/api/sync/discovery', { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => {
        setDbConnected(Boolean(json.dbConnected));
        if (json.dbConnected) {
          const shopMap = new Map<string, any>(
            (Array.isArray(json.retailers) ? json.retailers : []).map((r: any) => [r.id, r])
          );
          const mappedProducts = (Array.isArray(json.products) ? json.products : []).map((p: any) => {
            const shop = shopMap.get(p.retailer_id);
            const imgPath = Array.isArray(p.image_paths) && p.image_paths.length > 0 ? p.image_paths[0] : '';
            return {
              id: p.id,
              name: p.product_name,
              brand: p.brand,
              category: p.category,
              description: p.description,
              price: p.base_price,
              originalPrice: p.mrp,
              inStock: p.in_stock ?? p.is_available,
              image: imgPath,
              shopName: shop?.business_name || 'Verified Needora Retailer',
              shopCity: shop ? `${shop.city}, ${shop.state}` : 'Andhra Pradesh / Telangana',
              latitude: shop?.latitude,
              longitude: shop?.longitude,
            };
          });
          setLiveProducts(mappedProducts);
          const prodCats = (Array.isArray(json.categories) ? json.categories : []).filter(
            (c: any) => c.category_type === 'product'
          );
          if (prodCats.length > 0) setLiveCategories(prodCats);
        }
      })
      .catch(() => setDbConnected(false));
  }, []);

  useEffect(() => {
    loadDiscovery();
  }, [loadDiscovery]);

  useSupabaseRealtimeSync({
    channelName: 'needora-customer-products',
    tables: ['products', 'retailer_profiles', 'categories'],
    onSync: loadDiscovery,
  });

  const pool = dbConnected ? liveProducts : PRODUCT_SHOWCASE;
  const categoryOptions =
    dbConnected && liveCategories.length > 0
      ? liveCategories.map((c: any) => ({ id: c.id, name: c.name }))
      : PRODUCT_CATEGORIES;

  const filtered = pool.filter((item) => {
    const matchCat =
      selectedCategory === 'All' ||
      (item.category || '').toLowerCase() === selectedCategory.toLowerCase();
    const matchQuery =
      !query.trim() ||
      item.name.toLowerCase().includes(query.toLowerCase()) ||
      (item.brand || '').toLowerCase().includes(query.toLowerCase()) ||
      (item.shopName || '').toLowerCase().includes(query.toLowerCase());
    const matchPrice =
      !maxPrice || Number(item.price || 0) <= Number(maxPrice);
    return matchCat && matchQuery && matchPrice;
  });

  const handleAddToCart = async (product: any) => {
    if (liveProducts.length === 0) {
      setNotice('Connect PostgreSQL / Supabase to place live product orders from verified shops.');
      setTimeout(() => setNotice(null), 3500);
      return;
    }
    const res = await fetch('/api/cart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'add', productId: product.id, quantity: 1 }),
    });
    const json = await res.json();
    if (res.status === 401) {
      window.location.href = '/login';
      return;
    }
    setNotice(json.message || json.error);
    if (res.ok) window.dispatchEvent(new Event('needora_cart_update'));
    setTimeout(() => setNotice(null), 3000);
  };

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      {notice && (
        <div className="p-3 rounded-xl bg-navy-900 text-white text-xs font-semibold flex items-center justify-between">
          <span>{notice}</span>
          <Link href="/cart" className="underline text-brand-300 ml-3">
            Go to Cart &rarr;
          </Link>
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-2 text-xs font-bold text-brand-600 uppercase tracking-wider">
            <ShoppingBag className="w-4 h-4" /> Local Store Catalog
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-navy-900 mt-1">
            Shop Local Products
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Filter by category, brand, or price and order directly from verified neighborhood retailers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-white border border-slate-200 rounded-lg px-3 py-2 w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search product, brand or shop..."
              className="w-full text-xs text-navy-900 focus:outline-none bg-transparent"
            />
          </div>
          <input
            type="number"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="Max ₹ Price"
            className="w-28 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-navy-900"
          />
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2">
        <button
          type="button"
          onClick={() => setSelectedCategory('All')}
          className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
            selectedCategory === 'All'
              ? 'bg-navy-900 text-white'
              : 'bg-white border border-slate-200 text-navy-800'
          }`}
        >
          All Categories
        </button>
        {categoryOptions.map((pc) => (
          <button
            key={pc.id}
            type="button"
            onClick={() => setSelectedCategory(pc.name)}
            className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              selectedCategory === pc.name
                ? 'bg-brand-500 text-white'
                : 'bg-white border border-slate-200 text-navy-800'
            }`}
          >
            {pc.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {filtered.map((prod) => (
          <div
            key={prod.id}
            className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs hover:shadow-card transition-all flex flex-col justify-between"
          >
            <div>
              <div className="relative h-44 bg-slate-100">
                <img
                  src={
                    prod.image ||
                    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80'
                  }
                  alt={prod.name}
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-white/95 text-[10px] font-bold text-navy-900 border border-slate-200">
                  {prod.category}
                </span>
              </div>

              <div className="p-4 space-y-1.5">
                <Link
                  href={`/products/${prod.id}`}
                  className="text-sm font-bold text-navy-900 hover:text-brand-600 line-clamp-1 block"
                >
                  {prod.name}
                </Link>
                <p className="text-[11px] text-slate-500 line-clamp-2">
                  {prod.description || prod.details}
                </p>
                <div className="flex items-baseline gap-2 pt-1">
                  <span className="text-base font-bold text-navy-900">
                    ₹{Number(prod.price || 0).toLocaleString('en-IN')}
                  </span>
                  {prod.originalPrice && (
                    <span className="text-xs text-slate-400 line-through">
                      ₹{Number(prod.originalPrice).toLocaleString('en-IN')}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="px-4 pb-4 pt-3 border-t border-slate-100 space-y-2.5">
              <div className="text-[11px]">
                <div className="font-semibold text-navy-900 truncate">{prod.shopName}</div>
                <div className="text-slate-500 flex items-center justify-between gap-1 mt-0.5">
                  <span className="inline-flex items-center gap-1 truncate">
                    <MapPin className="w-3 h-3 text-brand-500 shrink-0" />
                    {prod.shopCity}
                  </span>
                  {prod.latitude != null && prod.longitude != null && (
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${prod.latitude},${prod.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-brand-600 font-semibold inline-flex items-center gap-0.5 shrink-0"
                    >
                      <Navigation className="w-3 h-3" /> Map
                    </a>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleAddToCart(prod)}
                className="w-full py-2 rounded-lg bg-navy-900 hover:bg-brand-600 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ShoppingCart className="w-3.5 h-3.5" /> Add to Cart
              </button>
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
      <Suspense fallback={<div className="flex-1 p-10 text-xs text-slate-500">Loading products...</div>}>
        <ProductsDirectoryContent />
      </Suspense>
      <Footer />
    </div>
  );
}
