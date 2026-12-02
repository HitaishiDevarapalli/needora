'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

const PILLARS = [
  {
    title: 'Shops',
    subtitle: 'Explore local stores near you',
    href: '/shops',
    image: '/images/pillar-shops.jpg',
    bgClass: 'from-[#FFF4EB] via-[#FFF6EE] to-[#FFFDFB]',
    borderClass: 'border-orange-100',
    imgBg: '#FFF4EB',
  },
  {
    title: 'Products',
    subtitle: 'Discover the best products',
    href: '/products',
    image: '/images/pillar-products.jpg',
    bgClass: 'from-[#EEF4FF] via-[#F2F7FF] to-[#F8FBFF]',
    borderClass: 'border-blue-100',
    imgBg: '#EEF4FF',
  },
  {
    title: 'Services',
    subtitle: 'Find trusted service providers',
    href: '/services',
    image: '/images/pillar-services.jpg',
    bgClass: 'from-[#EBF9F5] via-[#EFFBF7] to-[#F7FDFB]',
    borderClass: 'border-emerald-100',
    imgBg: '#EBF9F5',
  },
];

export default function PillarCardsSection() {
  return (
    <section className="relative z-20 -mt-3 sm:-mt-5 pb-6 bg-transparent">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {PILLARS.map((pillar, idx) => (
            <motion.div
              key={pillar.title}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 + idx * 0.08 }}
            >
              <Link
                href={pillar.href}
                className={`group flex items-center justify-between gap-3 rounded-[22px] bg-gradient-to-r ${pillar.bgClass} border ${pillar.borderClass} shadow-[0_12px_34px_-10px_rgba(13,27,62,0.10)] hover:shadow-glass hover:-translate-y-1 transition-all overflow-hidden pr-4 sm:pr-5 min-h-[116px]`}
              >
                {/* Left 3D Visual */}
                <div
                  className="w-28 sm:w-32 h-[116px] shrink-0 overflow-hidden relative"
                  style={{ backgroundColor: pillar.imgBg }}
                >
                  <img
                    src={pillar.image}
                    alt={pillar.title}
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-y-0 right-0 w-6 bg-gradient-to-r from-transparent to-white/40"
                  />
                </div>

                {/* Middle Copy */}
                <div className="flex-1 min-w-0 py-3">
                  <h2 className="font-display text-lg sm:text-xl font-bold text-navy-900 leading-tight group-hover:text-brand-600 transition-colors">
                    {pillar.title}
                  </h2>
                  <p className="text-xs text-slate-600 mt-1 leading-snug line-clamp-2">
                    {pillar.subtitle}
                  </p>
                </div>

                {/* Right Circular Arrow */}
                <span className="w-9 h-9 rounded-full bg-white border border-slate-200/70 shadow-xs flex items-center justify-center text-navy-900 group-hover:bg-brand-500 group-hover:text-white group-hover:border-brand-500 transition-colors shrink-0">
                  <ArrowRight className="w-4 h-4 text-brand-500 group-hover:text-white transition-colors" />
                </span>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
