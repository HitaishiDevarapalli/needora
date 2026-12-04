'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { MailCheck, CheckCircle2 } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export default function VerifyEmailPage() {
  const [verified, setVerified] = useState(false);
  return (
    <div className="min-h-screen bg-[#F7F8FC] flex flex-col">
      <Header />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-[#E8EAF0] bg-white p-8 shadow-sm text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F0EEFF] text-[#101A43]">
            <MailCheck className="h-7 w-7 text-[#FF681E]" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-[#101A43]">Verify Your Email Address</h1>
          <p className="text-xs text-[#70778A]">
            Confirming your email unlocks receipts, partner notices, and faster account recovery.
          </p>
          {verified ? (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-bold text-[#16865C] flex items-center justify-center gap-2">
              <CheckCircle2 className="h-4 w-4" /> Email address verified successfully!
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setVerified(true)}
              className="w-full rounded-xl bg-[#FF681E] hover:bg-[#F15A16] px-5 py-3 text-sm font-bold text-white"
            >
              Confirm Email Verification
            </button>
          )}
          <Link href="/dashboard/customer" className="block text-xs font-bold text-[#101A43] hover:underline">
            Continue to Dashboard →
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
