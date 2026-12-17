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
    <div className="premium-site min-h-screen flex flex-col bg-[#FFFFFF] text-[#2D2116]">
      <Header />
      <main className="nd-perspective mx-auto w-full max-w-4xl flex-1 px-4 py-8">
        <Link
          href="/profile"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#584632] hover:text-[#8c6419] mb-4 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t('profile.back', 'Back to Customer Profile')}
        </Link>
        <div className="nd-3d-surface rounded-3xl p-6 md:p-8">
          <h1 className="font-serif text-2xl font-semibold tracking-tight text-[#584632]">
            {title}
          </h1>
          {subtitle && <p className="mt-1 text-sm text-[#6E5A47]">{subtitle}</p>}
          {error && (
            <p
              role="alert"
              className="mt-4 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-800"
            >
              {error}
            </p>
          )}
          {loading && <p className="mt-4 text-sm text-[#6E5A47]">Loading your account records…</p>}
          <div className="mt-6">{children}</div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
