'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { useLanguage } from '@/context/LanguageContext';

export default function ProfileSubpageShell({
  title,
  subtitle,
  children,
  error,
  loading,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  error?: string | null;
  loading?: boolean;
}) {
  const { t } = useLanguage();
  return (
    <div className="premium-site min-h-screen bg-[#faf9f5] text-[#182b2a] flex flex-col">
      <Header />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
        <Link
          href="/profile"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#687761] hover:text-[#183f36] mb-4"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t('profile.back', 'Back to Customer Profile')}
        </Link>
        <div className="rounded-2xl border border-[#e5e7df] bg-white p-6 md:p-8 shadow-xs">
          <h1 className="text-2xl font-bold tracking-tight text-[#182b2a]">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-[#687761]">{subtitle}</p>}
          {error && (
            <p role="alert" className="mt-4 rounded-lg bg-[#f8e8e2] border border-[#efd6cc] px-3.5 py-2.5 text-sm text-[#a24a35]">
              {error}
            </p>
          )}
          {loading && <p className="mt-4 text-sm text-[#687761]">Loading your account records…</p>}
          <div className="mt-6">{children}</div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
