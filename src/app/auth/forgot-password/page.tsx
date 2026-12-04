'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Mail, ArrowLeft, CheckCircle2 } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSent(true);
  };

  return (
    <div className="min-h-screen bg-[#F7F8FC] flex flex-col">
      <Header />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-[#E8EAF0] bg-white p-8 shadow-sm">
          <Link href="/login" className="inline-flex items-center gap-1 text-xs font-bold text-[#70778A] hover:text-[#101A43]">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
          </Link>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-[#101A43]">Forgot Password</h1>
          <p className="mt-1 text-xs text-[#70778A]">
            Enter your registered email or mobile number to receive a password recovery code.
          </p>

          {sent ? (
            <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-[#16865C] space-y-3">
              <div className="flex items-center gap-2 font-bold">
                <CheckCircle2 className="h-4 w-4" /> Recovery link &amp; 6-digit OTP dispatched to {email}.
              </div>
              <Link href="/auth/reset-password" className="inline-block rounded-xl bg-[#101A43] px-4 py-2 font-bold text-white">
                Proceed to Reset Password →
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div className="flex items-center rounded-xl border border-[#E8EAF0] px-3.5 py-2.5">
                <Mail className="mr-2.5 h-4 w-4 text-[#FF681E]" />
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Registered email or mobile"
                  className="w-full text-sm outline-none"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-[#FF681E] hover:bg-[#F15A16] px-5 py-3 text-sm font-bold text-white"
              >
                Send Recovery Link
              </button>
            </form>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
