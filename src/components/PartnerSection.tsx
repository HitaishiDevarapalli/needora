'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Store, Wrench, ArrowRight, CheckCircle2 } from 'lucide-react';

export default function PartnerSection() {
  return (
    <section className="py-10 sm:py-14 bg-gradient-to-b from-white to-slate-50/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-brand-600 mb-1">
              <span className="w-5 h-[2px] bg-brand-500 rounded-full" />
              <span>Grow with Needora</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-navy-900 tracking-tight">
              Partner With Us
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 max-w-md">
            Zero commission leads and direct WhatsApp customer enquiries for local stores and experts.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card 1: Retailer Partner */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4 }}
            className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#FFF7F0] via-white to-[#FFEDE0]/60 border border-orange-200/70 p-6 sm:p-8 shadow-card hover:shadow-glass transition-all group"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-3 max-w-md">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-100 text-brand-700 text-[11px] font-bold">
                  Retailer Partner
                </span>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-navy-900 leading-snug">
                  Showcase your shop and reach more local customers.
                </h3>
                <ul className="space-y-1.5 text-xs text-slate-600">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-brand-500 shrink-0" />
                    <span>Upload products, offers &amp; local shop reels</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-brand-500 shrink-0" />
                    <span>Instant verified badge &amp; direct customer calls</span>
                  </li>
                </ul>
                <div className="pt-2">
                  <Link
                    href="/listing"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-brand-500 hover:bg-brand-600 text-white text-xs sm:text-sm font-semibold shadow-glow transition-all"
                  >
                    <span>List Your Shop Free</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              {/* Floating 3D-styled Isometric Shop Icon */}
              <div className="animate-float-slow hidden sm:flex w-24 h-24 rounded-3xl bg-gradient-to-br from-brand-500 to-amber-500 text-white shadow-glow items-center justify-center shrink-0 rotate-3 group-hover:rotate-0 transition-transform">
                <Store className="w-11 h-11" />
              </div>
            </div>
          </motion.div>

          {/* Card 2: Service Provider */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4, delay: 0.08 }}
            className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#EFF6FF] via-white to-[#E0ECFF]/70 border border-blue-200/70 p-6 sm:p-8 shadow-card hover:shadow-glass transition-all group"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-3 max-w-md">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-navy-900 text-white text-[11px] font-bold">
                  Service Provider
                </span>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-navy-900 leading-snug">
                  Connect with customers looking for your expertise.
                </h3>
                <ul className="space-y-1.5 text-xs text-slate-600">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                    <span>Highlight skills, availability &amp; neighborhood radius</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                    <span>Zero commission fees &amp; instant WhatsApp enquiries</span>
                  </li>
                </ul>
                <div className="pt-2">
                  <Link
                    href="/merchant"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-navy-900 hover:bg-brand-600 text-white text-xs sm:text-sm font-semibold shadow-md transition-all"
                  >
                    <span>Open Merchant Portal</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              {/* Floating 3D-styled Service Illustration Badge */}
              <div
                style={{ animationDelay: '1.1s' }}
                className="animate-float-slow hidden sm:flex w-24 h-24 rounded-3xl bg-gradient-to-br from-navy-900 to-sky-600 text-white shadow-glass items-center justify-center shrink-0 -rotate-3 group-hover:rotate-0 transition-transform"
              >
                <Wrench className="w-11 h-11" />
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
