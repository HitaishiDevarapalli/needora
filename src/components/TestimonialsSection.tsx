'use client';

import React from 'react';
import Link from 'next/link';
import { Star, ArrowRight } from 'lucide-react';
import { TESTIMONIALS } from '@/lib/catalog/taxonomy';

export default function TestimonialsSection() {
  return (
    <section
      id="testimonials"
      className="py-16 bg-slate-50 border-t border-slate-100"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              What neighbors say
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-1">
              Real feedback from residents connecting with local businesses.
            </p>
          </div>

          <Link
            href="/explore"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700 transition-colors self-start sm:self-auto group"
          >
            <span>Explore Community</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((t) => (
            <div
              key={t.id}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-11 h-11 rounded-full bg-brand-100 text-brand-700 font-bold flex items-center justify-center text-sm">
                    {t.name
                      .split(' ')
                      .map((n) => n[0])
                      .join('')
                      .slice(0, 2)}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{t.name}</h3>
                    <p className="text-xs text-slate-500">{t.role}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1 mb-3">
                  {[...Array(t.rating)].map((_, i) => (
                    <Star
                      key={i}
                      className="w-3.5 h-3.5 fill-blue-400 text-blue-400"
                    />
                  ))}
                </div>

                <blockquote className="text-sm text-slate-600 leading-relaxed">
                  &ldquo;{t.text}&rdquo;
                </blockquote>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 text-xs font-medium text-accent-700">
                {t.serviceUsed}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
