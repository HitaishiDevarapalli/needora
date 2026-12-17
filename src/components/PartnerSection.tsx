'use client';

import React from 'react';
import Link from 'next/link';
import { Store, Wrench, ArrowRight, CheckCircle2 } from 'lucide-react';

export default function PartnerSection() {
  return (
    <section className="py-12 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-7">
          <h2 className="font-display text-2xl font-bold text-navy-900">
            Dedicated Dashboards for Local Partners
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Separate workflows tailored for retail store owners and skilled service professionals.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Retailer Partner */}
          <div className="rounded-2xl border border-slate-200/90 bg-slate-50/60 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-brand-50 text-brand-700 text-xs font-bold border border-brand-200">
                <Store className="w-3.5 h-3.5" /> Retailer Partner
              </span>
            </div>
            <h3 className="font-display text-lg font-bold text-navy-900">
              Showcase your shop, OpenStreetMap pin, product catalog &amp; orders.
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-600">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Dedicated KYC verification &amp; verified store profile</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Product inventory, pricing &amp; incoming customer order management</span>
              </li>
            </ul>
            <div className="pt-1 flex flex-wrap gap-2">
              <Link
                href="/partner/retailer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 hover:bg-brand-600 text-white text-xs font-semibold transition-colors"
              >
                <span>Become a Retailer Partner</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/retailer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-navy-900 text-xs font-semibold"
              >
                <span>Retailer Dashboard</span>
              </Link>
            </div>
          </div>

          {/* Service Partner */}
          <div className="rounded-2xl border border-slate-200/90 bg-slate-50/60 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-navy-50 text-navy-900 text-xs font-bold border border-navy-200">
                <Wrench className="w-3.5 h-3.5 text-brand-500" /> Service Partner
              </span>
            </div>
            <h3 className="font-display text-lg font-bold text-navy-900">
              Receive matched local service requests, agreements &amp; reels exposure.
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-600">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Define service localities, skills &amp; working hours</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Accept matched requirements &amp; confirm service agreements</span>
              </li>
            </ul>
            <div className="pt-1 flex flex-wrap gap-2">
              <Link
                href="/partner/service"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 hover:bg-brand-600 text-white text-xs font-semibold transition-colors"
              >
                <span>Become a Service Partner</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/service-partner"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-navy-900 text-xs font-semibold"
              >
                <span>Service Dashboard</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
