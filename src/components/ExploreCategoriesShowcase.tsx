'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ShoppingBag,
  Pill,
  Utensils,
  Cpu,
  Shirt,
  Armchair,
  Sparkles,
  GraduationCap,
  Star,
  MapPin,
  ArrowRight,
  Clock,
  Store,
  CheckCircle2,
  Phone,
  MessageCircle,
  ShoppingCart,
} from 'lucide-react';
import {
  SHOP_CATEGORIES,
  PRODUCT_CATEGORIES,
  PRODUCT_SHOWCASE,
  SERVICE_CATEGORIES,
  SERVICE_EXPERTS,
  ServiceExpertItem,
} from '@/data/futuristicCatalog';

const SHOP_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  'grocery-stores': ShoppingBag,
  pharmacies: Pill,
  restaurants: Utensils,
  electronics: Cpu,
  fashion: Shirt,
  'home-decor': Armchair,
  'beauty-stores': Sparkles,
  education: GraduationCap,
};

interface ExploreCategoriesShowcaseProps {
  onEnquireExpert?: (expert: ServiceExpertItem) => void;
}

export default function ExploreCategoriesShowcase({
  onEnquireExpert,
}: ExploreCategoriesShowcaseProps) {
  const [activeProductCat, setActiveProductCat] = useState<string>('All');
  const [activeServiceCat, setActiveServiceCat] = useState<string>('All');
  const [liveProducts, setLiveProducts] = useState<any[]>([]);
  const [liveServices, setLiveServices] = useState<any[]>([]);
  const [cartNotice, setCartNotice] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/discovery', { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => {
        if (json.dbConnected) {
          if (Array.isArray(json.products)) setLiveProducts(json.products);
          if (Array.isArray(json.services)) setLiveServices(json.services);
        }
      })
      .catch(() => {});
  }, []);

  const productsPool = liveProducts;
  const filteredProducts = (
    activeProductCat === 'All'
      ? productsPool
      : productsPool.filter(
          (p) => (p.category || '').toLowerCase() === activeProductCat.toLowerCase()
        )
  ).slice(0, 4);

  const servicesPool: ServiceExpertItem[] =
    liveServices.length > 0
      ? liveServices.map((s) => ({
          id: s.businessId,
          name: s.providerName || s.businessName,
          role: s.name,
          category: s.name,
          skills: Array.isArray(s.skills) && s.skills.length > 0 ? s.skills : ['Verified Pro'],
          location: `${s.locality || s.city}`,
          city: s.city || 'Nidamanuru',
          availability: 'Published service',
          rating: 0,
          jobsCompleted: s.reviewsCount || 0,
          startingPrice: s.priceRange || 'On Enquiry',
          avatar:
            'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400&auto=format&fit=crop&q=80',
          phone: s.phone || '',
          whatsapp: `91${(s.phone || '').replace(/\D/g, '').slice(-10)}`,
        }))
      : [];

  const filteredExperts = (
    activeServiceCat === 'All'
      ? servicesPool
      : servicesPool.filter((e) =>
          e.category.toLowerCase().includes(activeServiceCat.toLowerCase())
        )
  ).slice(0, 4);

  const handleAddToCart = async (product: any) => {
    try {
      const res = await fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add',
          productId: product.id,
          quantity: 1,
        }),
      });
      const json = await res.json();
      if (res.status === 401) {
        window.location.assign('/login');
        return;
      }
      if (!res.ok) {
        setCartNotice(json.error || 'Could not add product.');
      } else {
        setCartNotice(json.message || 'Added to cart.');
        window.dispatchEvent(new Event('needora_cart_update'));
      }
      setTimeout(() => setCartNotice(null), 3000);
    } catch {
      window.location.assign('/products');
    }
  };

  return (
    <div className="bg-white">
      {cartNotice && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold shadow-lg">
          {cartNotice}
        </div>
      )}

      {/* A. SHOP CATEGORIES */}
      <section className="py-10 sm:py-12 border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-navy-900">
                Shop Categories
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Explore verified local stores across everyday retail categories
              </p>
            </div>
            <Link
              href="/shops"
              className="inline-flex items-center gap-1 text-xs font-semibold text-navy-900 hover:text-brand-600"
            >
              <span>All Shops</span>
              <ArrowRight className="w-3.5 h-3.5 text-brand-500" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {SHOP_CATEGORIES.map((cat) => {
              const Icon = SHOP_ICON_MAP[cat.slug] || Store;
              return (
                <Link
                  key={cat.id}
                  href={`/shops?category=${encodeURIComponent(cat.slug)}`}
                  className="group bg-white rounded-xl border border-slate-200/80 p-3.5 hover:border-navy-300 hover:shadow-xs transition-all flex flex-col items-center text-center"
                >
                  <div className="w-9 h-9 rounded-lg bg-slate-50 group-hover:bg-navy-50 text-navy-900 flex items-center justify-center mb-2 transition-colors">
                    <Icon className="w-4 h-4 text-brand-500" />
                  </div>
                  <span className="text-xs font-semibold text-navy-900 leading-tight">
                    {cat.name}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* B. PRODUCT DISCOVERY */}
      <section className="py-10 sm:py-12 bg-slate-50/50 border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-navy-900">
                Published Products Near You
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Verified inventory from neighborhood stores &mdash; add to cart &amp; order locally
              </p>
            </div>
            <Link
              href="/products"
              className="inline-flex items-center gap-1 text-xs font-semibold text-navy-900 hover:text-brand-600"
            >
              <span>Browse All Products</span>
              <ArrowRight className="w-3.5 h-3.5 text-brand-500" />
            </Link>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3 mb-5">
            <button
              type="button"
              onClick={() => setActiveProductCat('All')}
              className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                activeProductCat === 'All'
                  ? 'bg-navy-900 text-white'
                  : 'bg-white border border-slate-200 text-navy-800 hover:bg-slate-50'
              }`}
            >
              All Products
            </button>
            {PRODUCT_CATEGORIES.map((pc) => (
              <button
                key={pc.id}
                type="button"
                onClick={() => setActiveProductCat(pc.name)}
                className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  activeProductCat === pc.name
                    ? 'bg-brand-500 text-white'
                    : 'bg-white border border-slate-200 text-navy-800 hover:bg-slate-50'
                }`}
              >
                {pc.name}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="bg-white rounded-xl border border-slate-200/80 overflow-hidden shadow-2xs hover:shadow-card transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-44 bg-slate-100 overflow-hidden">
                    <img loading="lazy" decoding="async"
                      src={
                        product.image ||
                        'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80'
                      }
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-white/95 text-[10px] font-bold text-navy-900 border border-slate-200">
                      {product.category}
                    </span>
                    <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-semibold">
                      In Stock
                    </span>
                  </div>

                  <div className="p-4 space-y-1.5">
                    <Link
                      href={`/products/${product.id}`}
                      className="text-sm font-bold text-navy-900 hover:text-brand-600 line-clamp-1 block"
                    >
                      {product.name}
                    </Link>
                    <p className="text-[11px] text-slate-500 line-clamp-2">
                      {product.description || product.details}
                    </p>
                    <div className="flex items-baseline gap-2 pt-1">
                      <span className="text-base font-bold text-navy-900">
                        ₹{Number(product.price || 0).toLocaleString('en-IN')}
                      </span>
                      {product.originalPrice && (
                        <span className="text-xs text-slate-400 line-through">
                          ₹{Number(product.originalPrice).toLocaleString('en-IN')}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="min-w-0 text-[11px]">
                    <div className="font-semibold text-navy-800 truncate">{product.shopName}</div>
                    <div className="text-slate-500 truncate">{product.shopCity}</div>
                  </div>
                  {liveProducts.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => handleAddToCart(product)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-brand-600 text-white text-[11px] font-semibold cursor-pointer shrink-0"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  ) : (
                    <Link
                      href={`/products?category=${encodeURIComponent(product.category)}`}
                      className="px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-brand-600 text-white text-[11px] font-semibold shrink-0"
                    >
                      View
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* C. VERIFIED SERVICE PROVIDERS */}
      <section className="py-10 sm:py-12 bg-white border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-navy-900">
                Service Partners Near You
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Approved local experts with verified skills, service areas, and availability
              </p>
            </div>
            <Link
              href="/services"
              className="inline-flex items-center gap-1 text-xs font-semibold text-navy-900 hover:text-brand-600"
            >
              <span>All Service Categories</span>
              <ArrowRight className="w-3.5 h-3.5 text-brand-500" />
            </Link>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3 mb-5">
            <button
              type="button"
              onClick={() => setActiveServiceCat('All')}
              className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                activeServiceCat === 'All'
                  ? 'bg-navy-900 text-white'
                  : 'bg-slate-50 border border-slate-200 text-navy-800 hover:bg-slate-100'
              }`}
            >
              All Services
            </button>
            {SERVICE_CATEGORIES.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => setActiveServiceCat(sc.name)}
                className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  activeServiceCat === sc.name
                    ? 'bg-brand-500 text-white'
                    : 'bg-slate-50 border border-slate-200 text-navy-800 hover:bg-slate-100'
                }`}
              >
                {sc.name}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredExperts.map((expert) => (
              <div
                key={expert.id}
                className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-2xs hover:shadow-card transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start gap-3">
                    <img loading="lazy" decoding="async"
                      src={expert.avatar}
                      alt={expert.name}
                      className="w-11 h-11 rounded-lg object-cover shrink-0 border border-slate-100"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <h3 className="text-sm font-bold text-navy-900 truncate">{expert.name}</h3>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      </div>
                      <p className="text-[11px] font-medium text-brand-600 truncate">
                        {expert.role}
                      </p>
                      <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        <span className="font-semibold text-navy-900">{expert.rating}</span>
                        <span>({expert.jobsCompleted} reviews)</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1 mt-3">
                    {expert.skills.slice(0, 3).map((skill) => (
                      <span
                        key={skill}
                        className="px-2 py-0.5 rounded bg-slate-100 text-navy-800 text-[10px] font-medium"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                      <Clock className="w-3 h-3" />
                      {expert.availability}
                    </span>
                    <span className="text-slate-500 inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-brand-500" />
                      {expert.city}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    <a
                      href={`tel:${expert.phone}`}
                      className="inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-navy-900 text-[11px] font-semibold"
                    >
                      <Phone className="w-3 h-3" /> Call
                    </a>
                    <a
                      href={`https://wa.me/${expert.whatsapp}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold"
                    >
                      <MessageCircle className="w-3 h-3" /> Chat
                    </a>
                    <button
                      type="button"
                      onClick={() => onEnquireExpert?.(expert)}
                      className="py-1.5 rounded-lg bg-navy-900 hover:bg-brand-600 text-white text-[11px] font-semibold cursor-pointer"
                    >
                      Enquire
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
