'use client';

import React, { useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

const FAQS = [
  {
    q: 'How does Needora verify local shops and service providers?',
    a: 'Every Retailer Partner and Service Technician submits government ID, Trade License / GST details, and verified workshop GPS coordinates reviewed in our Admin KYC portal.',
  },
  {
    q: 'Can I both order online and pick up items directly from local stores?',
    a: 'Yes! You can checkout online via UPI/Card/COD on participating stores OR send a WhatsApp store reservation and pay in-person at the shop counter.',
  },
  {
    q: 'What are Needora Local Reels?',
    a: 'Short vertical videos filmed directly by local stores and technicians so you can inspect real products in stock or completed home service quality before booking.',
  },
  {
    q: 'How do I become a Retailer Partner or Service Partner?',
    a: 'Register from your Profile or Sign Up menu as a Retailer Partner or Service Provider and complete KYC + 2FA protection.',
  },
];

export default function FaqPage() {
  const [openIdx, setOpenIdx] = useState(0);

  return (
    <div className="min-h-screen bg-[#F7F8FC] flex flex-col">
      <Header />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12">
        <div className="text-center mb-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F0EEFF] px-3 py-1 text-xs font-bold text-[#101A43]">
            <HelpCircle className="h-3.5 w-3.5 text-[#FF681E]" /> Needora Help Center
          </span>
          <h1 className="mt-3 font-display text-3xl font-extrabold text-[#101A43]">
            Frequently Asked Questions
          </h1>
        </div>

        <div className="space-y-3">
          {FAQS.map((f, i) => {
            const open = openIdx === i;
            return (
              <div key={f.q} className="rounded-2xl border border-[#E8EAF0] bg-white overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenIdx(open ? -1 : i)}
                  className="w-full flex items-center justify-between px-6 py-4 text-left font-bold text-sm text-[#101A43]"
                >
                  <span>{f.q}</span>
                  <ChevronDown className={`h-4 w-4 text-[#FF681E] transition-transform ${open ? 'rotate-180' : ''}`} />
                </button>
                {open && <p className="px-6 pb-5 text-xs text-[#70778A] leading-relaxed">{f.a}</p>}
              </div>
            );
          })}
        </div>
      </main>
      <Footer />
    </div>
  );
}
