'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Calendar, MapPin, ArrowLeft, CheckCircle2 } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export default function EventDetailPage() {
  const params = useParams();
  const [rsvped, setRsvped] = useState(false);

  return (
    <div className="min-h-screen bg-[#F7F8FC] flex flex-col">
      <Header />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10">
        <Link href="/events" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#70778A] hover:text-[#101A43] mb-4">
          <ArrowLeft className="h-3.5 w-3.5" /> All Local Events
        </Link>

        <div className="rounded-3xl border border-[#E8EAF0] bg-white p-8 space-y-5 shadow-sm">
          <span className="inline-block rounded-full bg-[#F0EEFF] px-3 py-1 text-xs font-bold text-[#101A43]">
            LOCAL EXPO &amp; MARKETPLACE EVENT
          </span>
          <h1 className="font-display text-3xl font-extrabold text-[#101A43]">
            Needora Mega Local Commerce &amp; Electronics Expo ({String(params.id || 'vijayawada-2026')})
          </h1>
          <div className="flex flex-wrap gap-4 text-xs text-[#70778A]">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-[#FF681E]" /> Saturday, 19 Dec 2026 · 10:00 AM – 8:00 PM
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-[#FF681E]" /> A-Convention Center, Benz Circle, Vijayawada
            </span>
          </div>
          <p className="text-sm text-[#151B35] leading-relaxed">
            Meet 65+ verified local electronics stores, smart home craftsmen, organic grocery producers, and vetted technical experts with exclusive live spot deals and coupon codes.
          </p>
          <button
            type="button"
            onClick={() => setRsvped((v) => !v)}
            className={`inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-white transition ${
              rsvped ? 'bg-[#16865C]' : 'bg-[#FF681E] hover:bg-[#F15A16]'
            }`}
          >
            <CheckCircle2 className="h-4 w-4" />
            {rsvped ? 'Pass Reserved! Entry QR Sent' : 'Reserve Free Event Pass'}
          </button>
        </div>
      </main>
      <Footer />
    </div>
  );
}
