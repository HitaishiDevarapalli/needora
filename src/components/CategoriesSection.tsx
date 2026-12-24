'use client';

import React from 'react';
import Link from 'next/link';
import {
  Armchair,
  Building2,
  Utensils,
  Hotel,
  Flower2,
  HardHat,
  Truck,
  HeartPulse,
  LayoutGrid,
  ArrowRight,
} from 'lucide-react';
import { CATEGORIES } from '@/lib/catalog/taxonomy';

interface CategoriesSectionProps {
  onSelectCategory?: (categoryName: string) => void;
}

export default function CategoriesSection({ onSelectCategory }: CategoriesSectionProps) {
  const renderIcon = (name: string, color: string) => {
    const props = { className: 'w-7 h-7', style: { color } };
    switch (name) {
      case 'Armchair':
        return <Armchair {...props} />;
      case 'Building':
        return <Building2 {...props} />;
      case 'Utensils':
        return <Utensils {...props} />;
      case 'Hotel':
        return <Hotel {...props} />;
      case 'Flower2':
        return <Flower2 {...props} />;
      case 'HardHat':
        return <HardHat {...props} />;
      case 'Truck':
        return <Truck {...props} />;
      case 'HeartPulse':
        return <HeartPulse {...props} />;
      default:
        return <LayoutGrid {...props} />;
    }
  };

  const featuredCategories = CATEGORIES.slice(0, 8);

  return (
    <section id="categories" className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Explore Categories
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-1">
              Browse trusted local shops and service specialists by category.
            </p>
          </div>

          <Link
            href="/categories"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700 transition-colors self-start sm:self-auto group"
          >
            <span>All Categories</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        {/* 8 Large Colorful Icon Tiles + "More" — Horizontally scrollable on mobile */}
        <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-2 -mx-4 px-4 md:mx-0 md:px-0 md:pb-0 md:grid md:grid-cols-3 lg:grid-cols-9">
          {featuredCategories.map((category) => (
            <Link
              key={category.id}
              href={`/categories/${category.slug}`}
              onClick={() => onSelectCategory && onSelectCategory(category.name)}
              className="min-w-[124px] md:min-w-0 snap-start flex flex-col items-center justify-center p-4 rounded-2xl bg-white border border-slate-200 hover:border-brand-400 hover:shadow-md transition-all text-center group shrink-0"
            >
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center mb-3 group-hover:scale-105 transition-transform"
                style={{ backgroundColor: category.bgColor }}
              >
                {renderIcon(category.iconName, category.color)}
              </div>
              <span className="text-xs sm:text-sm font-semibold text-slate-800 group-hover:text-brand-700 transition-colors line-clamp-1">
                {category.name}
              </span>
            </Link>
          ))}

          {/* "More" Tile */}
          <Link
            href="/categories"
            className="min-w-[124px] md:min-w-0 snap-start flex flex-col items-center justify-center p-4 rounded-2xl bg-brand-50/70 border border-brand-200 hover:border-brand-500 hover:bg-brand-50 hover:shadow-md transition-all text-center group shrink-0"
          >
            <div className="w-14 h-14 rounded-2xl bg-brand-600 text-white flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
              <LayoutGrid className="w-7 h-7" />
            </div>
            <span className="text-xs sm:text-sm font-semibold text-brand-700">More</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
