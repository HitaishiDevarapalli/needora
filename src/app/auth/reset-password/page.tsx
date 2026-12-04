'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Lock, CheckCircle2 } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export default function ResetPasswordPage() {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setDone(true);
  };

  return (
    <div className="min-h-screen bg-[#F7F8FC] flex flex-col">
      <Header />
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-[#E8EAF0] bg-white p-8 shadow-sm">
          <h1 className="font-display text-2xl font-extrabold text-[#101A43]">Reset Password</h1>
          <p className="mt-1 text-xs text-[#70778A]">Create a strong new password for your Needora account.</p>

          {done ? (
            <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-[#16865C] space-y-3">
              <p className="flex items-center gap-2 font-bold">
                <CheckCircle2 className="h-4 w-4" /> Password updated securely!
              </p>
              <Link href="/login" className="inline-block rounded-xl bg-[#101A43] px-4 py-2 font-bold text-white">
                Return to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={submit} className="mt-6 space-y-4">
              <div className="flex items-center rounded-xl border border-[#E8EAF0] px-3.5 py-2.5">
                <Lock className="mr-2.5 h-4 w-4 text-[#FF681E]" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="New password (min 8 chars)"
                  className="w-full text-sm outline-none"
                />
              </div>
              <div className="flex items-center rounded-xl border border-[#E8EAF0] px-3.5 py-2.5">
                <Lock className="mr-2.5 h-4 w-4 text-[#70778A]" />
                <input
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Confirm new password"
                  className="w-full text-sm outline-none"
                />
              </div>
              {error && <p className="text-xs font-bold text-red-600">{error}</p>}
              <button
                type="submit"
                className="w-full rounded-xl bg-[#101A43] px-5 py-3 text-sm font-bold text-white hover:bg-[#18275B]"
              >
                Update Password
              </button>
            </form>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
