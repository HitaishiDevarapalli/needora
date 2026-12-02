'use client';

import React from 'react';
import Link from 'next/link';
import { Store, ShoppingBag, Wrench, ArrowRight } from 'lucide-react';

const PILLARS = [
  {
    title: 'Local Shops',
    subtitle: 'Verified neighborhood stores, hours, directions & catalogs.',
    href: '/shops',
    icon: Store,
    cta: 'Browse Shops',
  },
  {
    title: 'Products',
    subtitle: 'Compare prices, stock availability, and order directly from stores.',
    href: '/products',
    icon: ShoppingBag,
    cta: 'Shop Products',
  },
  {
    title: 'Service Partners',
    subtitle: 'Connect with verified electricians, plumbers, AC techs & pros.',
    href: '/services',
    icon: Wrench,
    cta: 'Find Experts',
  },
];

export default function PillarCardsSection() {
  return (
    <section className="bg-slate-50/70 py-8 border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <Link
                key={pillar.title}
                href={pillar.href}
                className="group bg-white rounded-xl border border-slate-200/80 p-5 shadow-2xs hover:shadow-card hover:border-navy-200 transition-all flex items-start justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-2 text-navy-900">
                    <div className="w-8 h-8 rounded-lg bg-navy-50 text-navy-900 flex items-center justify-center">
                      <Icon className="w-4 h-4 text-brand-500" />
                    </div>
                    <h2 className="font-display text-base font-bold group-hover:text-brand-600 transition-colors">
                      {pillar.title}
                    </h2>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{pillar.subtitle}</p>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-navy-900 pt-1">
                    <span>{pillar.cta}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-brand-500 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
