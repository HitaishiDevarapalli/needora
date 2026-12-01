'use client';

import React from 'react';
import Link from 'next/link';
import { Store, ArrowRight } from 'lucide-react';

export default function MerchantCtaBanner() {
  return (
    <section className="py-16 bg-white border-t border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-brand-600 text-white p-8 sm:p-12 shadow-lg flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-white text-xs font-semibold mb-4">
              <Store className="w-3.5 h-3.5" />
              <span>For Local Merchants &amp; Service Pros</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Own a business? List free in 2 minutes.
            </h2>
            <p className="text-sm sm:text-base text-brand-100 mt-2 leading-relaxed">
              Get direct customer calls and WhatsApp enquiries from nearby residents with zero commission fees.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/listing"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white hover:bg-slate-100 text-brand-700 font-bold text-sm shadow-sm transition-colors"
            >
              <span>List Your Business Free</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/merchant"
              className="inline-flex items-center justify-center px-5 py-3 rounded-xl border border-white/30 hover:bg-white/10 text-white font-semibold text-sm transition-colors"
            >
              Merchant Portal
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
