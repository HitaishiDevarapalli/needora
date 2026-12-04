'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Tag, Copy, CheckCircle2, ArrowRight } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

const DEALS = [
  {
    code: 'NEEDORA10',
    title: '10% Instant Local Store Savings',
    merchant: 'All Participating Electronics & Home Decor Stores',
    validTill: '31 Dec 2026',
    badge: 'UP TO 10% OFF',
  },
  {
    code: 'LOCAL500',
    title: 'Flat ₹500 Off Split AC & Inverter Appliances',
    merchant: 'Vijay Digitals — Vijayawada & Guntur',
    validTill: '20 Dec 2026',
    badge: 'FLAT ₹500 OFF',
  },
  {
    code: 'WELCOME250',
    title: 'Flat ₹250 Off Verified Service Bookings',
    merchant: 'Home Repairs, Cleaning & Electricians',
    validTill: 'Limited Festive Deal',
    badge: 'FLAT ₹250 OFF',
  },
];

export default function OffersPage() {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const copy = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1800);
  };

  return (
    <div className="min-h-screen bg-[#F7F8FC] flex flex-col">
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 space-y-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F0EEFF] px-3 py-1 text-xs font-bold text-[#101A43]">
            <Tag className="h-3.5 w-3.5 text-[#FF681E]" /> Verified Deals &amp; Store Coupons
          </span>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-[#101A43]">
            Trending Offers Across Needora
          </h1>
          <p className="text-xs text-[#70778A]">Apply these coupon codes directly during Checkout or at Store Pickup.</p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {DEALS.map((d) => (
            <div key={d.code} className="rounded-3xl border border-[#E8EAF0] bg-white p-6 flex flex-col justify-between shadow-sm">
              <div>
                <span className="rounded-full bg-[#FF681E]/10 px-3 py-1 text-[11px] font-extrabold text-[#FF681E]">
                  {d.badge}
                </span>
                <h2 className="mt-3 font-display text-lg font-extrabold text-[#101A43]">{d.title}</h2>
                <p className="mt-1 text-xs text-[#70778A]">{d.merchant}</p>
                <p className="mt-2 text-[11px] font-semibold text-[#16865C]">Valid till {d.validTill}</p>
              </div>

              <div className="mt-5 pt-4 border-t border-[#E8EAF0] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => copy(d.code)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-[#101A43] bg-[#F7F8FC] px-3.5 py-2 font-mono text-xs font-extrabold text-[#101A43]"
                >
                  {copiedCode === d.code ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#16865C]" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#FF681E]" /> {d.code}
                    </>
                  )}
                </button>
                <Link
                  href="/checkout"
                  className="inline-flex items-center gap-1 rounded-xl bg-[#101A43] px-3.5 py-2 text-xs font-bold text-white"
                >
                  Apply <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
