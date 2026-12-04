'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ShieldAlert, CheckCircle2 } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export default function AccountRecoveryPage() {
  const [identifier, setIdentifier] = useState('');
  const [recovered, setRecovered] = useState(false);

  return (
    <div className="min-h-screen bg-[#F7F8FC] flex flex-col">
      <Header />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-[#E8EAF0] bg-white p-8 shadow-sm space-y-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F0EEFF] text-[#101A43]">
            <ShieldAlert className="h-6 w-6 text-[#FF681E]" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-[#101A43]">Account Recovery</h1>
          <p className="text-xs text-[#70778A]">
            Restore an archived or soft-deleted Needora account within the 30-day recovery window.
          </p>
          {recovered ? (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs text-[#16865C] space-y-2">
              <p className="flex items-center gap-1.5 font-bold">
                <CheckCircle2 className="h-4 w-4" /> Recovery OTP verified. Account reactivated!
              </p>
              <Link href="/login" className="inline-block font-bold text-[#101A43] underline">
                Sign In Now
              </Link>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (identifier.trim()) setRecovered(true);
              }}
              className="space-y-3"
            >
              <input
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Enter registered email or +91 mobile"
                className="w-full rounded-xl border border-[#E8EAF0] px-3.5 py-2.5 text-sm outline-none focus:border-[#101A43]"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-[#101A43] px-5 py-3 text-sm font-bold text-white hover:bg-[#18275B]"
              >
                Recover My Account
              </button>
            </form>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
