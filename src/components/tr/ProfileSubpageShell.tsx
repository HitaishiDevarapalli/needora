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
    <div className="premium-site min-h-screen flex flex-col">
      <Header />
      <main className="nd-perspective mx-auto w-full max-w-4xl flex-1 px-4 py-8">
        <Link
          href="/profile"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#97f9c3] hover:text-white mb-4 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t('profile.back', 'Back to Customer Profile')}
        </Link>
        <div className="nd-3d-surface rounded-3xl p-6 md:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-white">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-[#b9f3ce]/85">{subtitle}</p>}
          {error && (
            <p
              role="alert"
              className="mt-4 rounded-xl bg-red-950/60 border border-red-400/35 px-3.5 py-2.5 text-sm text-red-200"
            >
              {error}
            </p>
          )}
          {loading && <p className="mt-4 text-sm text-[#a6d4bc]">Loading your account records…</p>}
          <div className="mt-6">{children}</div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
