'use client';

import { cleanSlug } from '@/lib/urls';
import React from 'react';
import Link from 'next/link';
import {
  Star,
  ArrowRight,
  Utensils,
  ShoppingBag,
  Home,
  Flower2,
  GraduationCap,
} from 'lucide-react';
import { POPULAR_SERVICES } from '@/lib/catalog/taxonomy';
import { ServiceItem } from '@/types';

interface PopularServicesSectionProps {
  onSelectService?: (service: ServiceItem) => void;
}

export default function PopularServicesSection({
  onSelectService,
}: PopularServicesSectionProps) {
  const getBadgeIcon = (title: string) => {
    switch (title) {
      case 'Food Delivery':
        return <Utensils className="w-4 h-4 text-brand-600" />;
      case 'Grocery Delivery':
        return <ShoppingBag className="w-4 h-4 text-accent-600" />;
      case 'Home Cleaning':
        return <Home className="w-4 h-4 text-brand-600" />;
      case 'Beauty & Salon':
        return <Flower2 className="w-4 h-4 text-brand-600" />;
      case 'Tuition & Learning':
        return <GraduationCap className="w-4 h-4 text-accent-600" />;
      default:
        return <ShoppingBag className="w-4 h-4 text-brand-600" />;
    }
  };

  return (
    <section
      id="popular-services"
      className="py-16 bg-slate-50 border-t border-slate-100"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Popular Services
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-1">
              Everyday local services ready for direct enquiry.
            </p>
          </div>

          <Link
            href="/services"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700 transition-colors self-start sm:self-auto group"
          >
            <span>View All Services</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
          {POPULAR_SERVICES.map((service) => (
            <Link
              key={service.id}
              href={`/services/${cleanSlug(service.slug)}`}
              onClick={() => onSelectService && onSelectService(service)}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md hover:border-brand-300 transition-all duration-200 flex flex-col group cursor-pointer"
            >
              <div className="relative h-36 w-full overflow-hidden bg-slate-100">
                <img
                  src={service.image}
                  alt={service.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>

              <div className="p-4 flex flex-col flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-7 h-7 rounded-lg bg-brand-50 border border-brand-100 flex items-center justify-center shrink-0">
                    {getBadgeIcon(service.title)}
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-brand-700 transition-colors truncate">
                    {service.title}
                  </h3>
                </div>

                <p className="text-xs text-slate-500 leading-relaxed line-clamp-2 mb-4 flex-1">
                  {service.tagline}
                </p>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100 mt-auto">
                  <div className="flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5 fill-blue-400 text-blue-400" />
                    <span className="text-xs font-bold text-slate-800">
                      {service.rating}
                    </span>
                    <span className="text-xs text-slate-400">
                      ({service.reviewCount})
                    </span>
                  </div>

                  <div className="w-7 h-7 rounded-full bg-slate-50 group-hover:bg-brand-600 text-slate-400 group-hover:text-white flex items-center justify-center transition-colors">
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
