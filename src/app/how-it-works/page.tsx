'use client';

import React from 'react';
import Link from 'next/link';
import { Search, Store, ShoppingBag, Wrench, Film, ShieldCheck } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { RevealOnScroll, StaggerGrid, StaggerItem } from '@/components/ui/MotionPrimitives';

const STEPS = [
  {
    icon: Search,
    title: '1. Discover Your City Instantly',
    desc: 'Search verified local shops, products, home services, offers, and live reels around your selected neighbourhood.',
  },
  {
    icon: Film,
    title: '2. Watch Local Store Reels',
    desc: 'Inspect real products in stock and service demonstrations via vertical 9:16 local reels before ordering or visiting.',
  },
  {
    icon: ShoppingBag,
    title: '3. Compare Local Prices & Shop',
    desc: 'Compare multiple nearby retailers side-by-side, save to Wishlist, checkout online or reserve for same-day local pickup.',
  },
  {
    icon: Wrench,
    title: '4. Book Verified Service Pros',
    desc: 'Schedule vetted electricians, plumbers, AC technicians, and home cleaners with clear pricing and arrival slots.',
  },
  {
    icon: Store,
    title: '5. Direct Support & Partner Ecosystem',
    desc: 'Verified businesses run real-time inventory, reels, analytics, and bookings directly on Needora Partner Boards.',
  },
  {
    icon: ShieldCheck,
    title: '6. End-to-End Verification & Tracking',
    desc: 'Live order tracking, KYC-checked storefronts, verified customer reviews, and protected checkout sessions.',
  },
];

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen bg-[#F5F8FC] flex flex-col">
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12">
        <RevealOnScroll>
          <div className="rounded-3xl bg-[#0B1830] text-white p-8 md:p-12">
            <span className="inline-block rounded-full bg-[#2563EB]/20 border border-[#2563EB]/40 px-3 py-1 text-xs font-bold text-[#2563EB]">
              HOW NEEDORA WORKS
            </span>
            <h1 className="mt-4 font-display text-3xl md:text-5xl font-extrabold">
              Discover Your City. Shop Local. Live Better.
            </h1>
            <p className="mt-3 max-w-2xl text-sm md:text-base text-slate-300">
              One unified hyperlocal platform combining Justdial-grade verified listings, modern product comparison, Instagram-style local reels, and Urban Company service booking.
            </p>
          </div>
        </RevealOnScroll>

        <StaggerGrid className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map((s) => {
            const Icon = s.icon;
            return (
              <StaggerItem key={s.title}>
                <div className="h-full rounded-2xl border border-[#CBD5E1] bg-white p-6 shadow-sm hover:shadow-md transition">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EAF3FF] text-[#0B1830]">
                    <Icon className="h-5 w-5 text-[#2563EB]" />
                  </div>
                  <h2 className="mt-4 font-display text-lg font-extrabold text-[#0B1830]">{s.title}</h2>
                  <p className="mt-2 text-xs text-[#64748B] leading-relaxed">{s.desc}</p>
                </div>
              </StaggerItem>
            );
          })}
        </StaggerGrid>

        <div className="mt-10 text-center">
          <Link
            href="/explore"
            className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] px-6 py-3 text-sm font-bold text-white"
          >
            Start Exploring Your City
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
