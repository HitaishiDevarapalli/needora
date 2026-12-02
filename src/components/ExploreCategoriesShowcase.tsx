'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ShoppingBag,
  Pill,
  Utensils,
  Cpu,
  Shirt,
  Armchair,
  Sparkles,
  GraduationCap,
  Smartphone,
  Footprints,
  Wind,
  ShoppingBasket,
  HeartPulse,
  Wrench,
  Zap,
  Droplets,
  SprayCan,
  Briefcase,
  Star,
  MapPin,
  ArrowRight,
  Clock,
  Store,
  CheckCircle2,
  Phone,
  MessageCircle,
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

const PRODUCT_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Electronics: Cpu,
  'Mobile Phones': Smartphone,
  Fashion: Shirt,
  Footwear: Footprints,
  'Home Appliances': Wind,
  'Grocery Products': ShoppingBasket,
  'Beauty Products': Sparkles,
  'Healthcare Products': HeartPulse,
};

const SERVICE_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  'Home Repairs': Wrench,
  Electricians: Zap,
  Plumbers: Droplets,
  'AC Services': Wind,
  Cleaning: SprayCan,
  'Beauty Services': Sparkles,
  'Healthcare Services': HeartPulse,
  'Professional Services': Briefcase,
};

interface ExploreCategoriesShowcaseProps {
  onEnquireExpert?: (expert: ServiceExpertItem) => void;
}

export default function ExploreCategoriesShowcase({
  onEnquireExpert,
}: ExploreCategoriesShowcaseProps) {
  const [activeProductCat, setActiveProductCat] = useState<string>('All');
  const [activeServiceCat, setActiveServiceCat] = useState<string>('All');

  const filteredProducts =
    activeProductCat === 'All'
      ? PRODUCT_SHOWCASE.slice(0, 4)
      : PRODUCT_SHOWCASE.filter((p) => p.category === activeProductCat);

  const filteredExperts =
    activeServiceCat === 'All'
      ? SERVICE_EXPERTS.slice(0, 4)
      : SERVICE_EXPERTS.filter((e) => e.category === activeServiceCat);

  return (
    <div className="bg-white">
      {/* A. SHOP CATEGORIES — Pastel 3D-tilted cards matching Reference */}
      <section id="shop-categories" className="py-10 sm:py-12 border-t border-slate-100/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4 mb-6">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-brand-600 mb-1">
                <span className="w-5 h-[2px] bg-brand-500 rounded-full" />
                <span>Explore Categories &bull; Shops</span>
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-navy-900 tracking-tight">
                Shop Categories
              </h2>
            </div>
            <Link
              href="/shops"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-navy-900 hover:text-brand-600 transition-colors group shrink-0"
            >
              <span>View All Shops</span>
              <ArrowRight className="w-4 h-4 text-brand-500 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 sm:gap-4">
            {SHOP_CATEGORIES.map((cat, idx) => {
              const Icon = SHOP_ICON_MAP[cat.slug] || Store;
              return (
                <motion.div
                  key={cat.id}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.35, delay: idx * 0.04 }}
                  whileHover={{ y: -6, rotateZ: idx % 2 === 0 ? -1.5 : 1.5, scale: 1.03 }}
                >
                  <Link
                    href={`/shops?category=${encodeURIComponent(cat.slug)}`}
                    className={`group flex flex-col items-center justify-center text-center p-4 rounded-2xl bg-gradient-to-br ${cat.tileBg} border border-white shadow-[0_6px_22px_-8px_rgba(13,27,62,0.09)] hover:shadow-glass transition-all h-full min-h-[124px]`}
                  >
                    <div
                      className={`w-12 h-12 rounded-2xl ${cat.iconBg} flex items-center justify-center mb-2.5 shadow-inner group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300`}
                    >
                      <span style={{ color: cat.iconColor }}>
                        <Icon className="w-6 h-6" />
                      </span>
                    </div>
                    <span className="text-xs sm:text-[13px] font-bold text-navy-900 leading-tight">
                      {cat.name}
                    </span>
                    <span className="text-[10px] text-slate-500 mt-0.5">{cat.storeCount}</span>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* B. PRODUCT CATEGORIES — Category Chips + Product Showcase Cards */}
      <section
        id="product-categories"
        className="py-10 sm:py-12 bg-gradient-to-b from-slate-50/60 to-white border-t border-slate-100/80"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-brand-600 mb-1">
                <span className="w-5 h-[2px] bg-brand-500 rounded-full" />
                <span>In Stock Locally &bull; Products</span>
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-navy-900 tracking-tight">
                Product Categories
              </h2>
            </div>

            <Link
              href="/products"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-navy-900 hover:text-brand-600 transition-colors group self-start sm:self-auto"
            >
              <span>View All Products</span>
              <ArrowRight className="w-4 h-4 text-brand-500 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          {/* 8 Product Category Selector Tiles */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3 mb-6">
            <button
              type="button"
              onClick={() => setActiveProductCat('All')}
              className={`shrink-0 px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                activeProductCat === 'All'
                  ? 'bg-navy-900 text-white shadow-sm'
                  : 'bg-white border border-slate-200/80 text-navy-800 hover:border-brand-300'
              }`}
            >
              All Products
            </button>
            {PRODUCT_CATEGORIES.map((pc) => {
              const Icon = PRODUCT_ICON_MAP[pc.name] || ShoppingBag;
              const active = activeProductCat === pc.name;
              return (
                <button
                  key={pc.id}
                  type="button"
                  onClick={() => setActiveProductCat(pc.name)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-brand-500 text-white shadow-glow'
                      : 'bg-white border border-slate-200/80 text-navy-800 hover:bg-brand-50/70'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{pc.name}</span>
                </button>
              );
            })}
          </div>

          {/* Individual Product Cards with Price, Details & Nearby Shop Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredProducts.map((product, idx) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.35, delay: idx * 0.05 }}
                className="group bg-white rounded-2xl border border-slate-200/75 overflow-hidden shadow-card hover:shadow-glass hover:-translate-y-1 transition-all flex flex-col"
              >
                <div className="relative h-44 bg-slate-100 overflow-hidden">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-xs text-[11px] font-bold text-navy-900 shadow-2xs">
                    {product.category}
                  </span>
                  {product.inStock && (
                    <span className="absolute bottom-3 left-3 px-2.5 py-0.5 rounded-full bg-emerald-500/95 text-white text-[10px] font-bold">
                      In Store Today
                    </span>
                  )}
                </div>

                <div className="p-4 flex flex-col flex-1">
                  <h3 className="text-sm font-bold text-navy-900 line-clamp-1 group-hover:text-brand-600 transition-colors">
                    {product.name}
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 flex-1">
                    {product.details}
                  </p>

                  <div className="flex items-baseline gap-2 mt-3">
                    <span className="text-base font-extrabold text-navy-900">
                      ₹{product.price.toLocaleString('en-IN')}
                    </span>
                    {product.originalPrice && (
                      <span className="text-xs text-slate-400 line-through">
                        ₹{product.originalPrice.toLocaleString('en-IN')}
                      </span>
                    )}
                    <span className="ml-auto text-[11px] font-semibold text-amber-600 flex items-center gap-0.5">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      {product.rating}
                    </span>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px]">
                    <div className="min-w-0">
                      <div className="font-semibold text-navy-800 truncate">
                        {product.shopName}
                      </div>
                      <div className="text-slate-500 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-brand-500 shrink-0" />
                        <span>{product.distanceKm} km away</span>
                      </div>
                    </div>
                    <Link
                      href={`/products?category=${encodeURIComponent(product.category)}`}
                      className="shrink-0 px-3 py-1.5 rounded-full bg-brand-50 hover:bg-brand-500 text-brand-700 hover:text-white font-semibold transition-colors"
                    >
                      View
                    </Link>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* C. SERVICE CATEGORIES — 8 Categories + Verified Expert Provider Cards */}
      <section id="service-categories" className="py-10 sm:py-12 bg-white border-t border-slate-100/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-brand-600 mb-1">
                <span className="w-5 h-[2px] bg-brand-500 rounded-full" />
                <span>Trusted Pros Near You &bull; Services</span>
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-navy-900 tracking-tight">
                Service Categories
              </h2>
            </div>

            <Link
              href="/services"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-navy-900 hover:text-brand-600 transition-colors group self-start sm:self-auto"
            >
              <span>View All Services</span>
              <ArrowRight className="w-4 h-4 text-brand-500 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          {/* 8 Service Category Filter Chips */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3 mb-6">
            <button
              type="button"
              onClick={() => setActiveServiceCat('All')}
              className={`shrink-0 px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                activeServiceCat === 'All'
                  ? 'bg-navy-900 text-white shadow-sm'
                  : 'bg-slate-50 border border-slate-200/80 text-navy-800 hover:border-brand-300'
              }`}
            >
              All Experts
            </button>
            {SERVICE_CATEGORIES.map((sc) => {
              const Icon = SERVICE_ICON_MAP[sc.name] || Wrench;
              const active = activeServiceCat === sc.name;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setActiveServiceCat(sc.name)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-brand-500 text-white shadow-glow'
                      : 'bg-slate-50 border border-slate-200/80 text-navy-800 hover:bg-brand-50/70'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{sc.name}</span>
                </button>
              );
            })}
          </div>

          {/* Service Provider Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredExperts.map((expert, idx) => (
              <motion.div
                key={expert.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.35, delay: idx * 0.05 }}
                className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-card hover:shadow-glass hover:-translate-y-1 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start gap-3">
                    <img
                      src={expert.avatar}
                      alt={expert.name}
                      className="w-12 h-12 rounded-2xl object-cover shrink-0 border border-slate-100"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <h3 className="text-sm font-bold text-navy-900 truncate">{expert.name}</h3>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      </div>
                      <p className="text-[11px] font-medium text-brand-600 truncate">
                        {expert.role}
                      </p>
                      <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-0.5 font-semibold text-navy-900">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                          {expert.rating}
                        </span>
                        <span>&bull; {expert.jobsCompleted}+ jobs</span>
                      </div>
                    </div>
                  </div>

                  {/* Skill Badges */}
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {expert.skills.slice(0, 3).map((skill) => (
                      <span
                        key={skill}
                        className="px-2 py-0.5 rounded-full bg-slate-100 text-navy-800 text-[10px] font-medium"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 space-y-2.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full">
                      <Clock className="w-3 h-3" />
                      {expert.availability}
                    </span>
                    <span className="font-bold text-navy-900">{expert.startingPrice}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-brand-500 shrink-0" />
                    <span className="truncate">{expert.location}</span>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    <a
                      href={`tel:${expert.phone}`}
                      className="inline-flex items-center justify-center gap-1 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy-900 text-[11px] font-semibold transition-colors"
                    >
                      <Phone className="w-3 h-3" />
                      <span>Call</span>
                    </a>
                    <a
                      href={`https://wa.me/${expert.whatsapp}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold transition-colors"
                    >
                      <MessageCircle className="w-3 h-3" />
                      <span>WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        onEnquireExpert
                          ? onEnquireExpert(expert)
                          : (window.location.href = `/services`)
                      }
                      className="inline-flex items-center justify-center py-2 rounded-xl bg-navy-900 hover:bg-brand-600 text-white text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                      Enquire
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
