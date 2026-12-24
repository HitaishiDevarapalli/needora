'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { navigateBackSafely } from '@/lib/navigation';

const PUBLIC_ENTRY_SUBPAGES = new Set([
  '/profile/become-merchant',
  '/profile/help',
  '/profile/policy',
  '/profile/saved',
]);

export default function ProfileSubpageShell({
  title,
  subtitle,
  children,
  error,
  loading,
  backHref,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  error?: string | null;
  loading?: boolean;
  backHref?: string;
}) {
  const router = useRouter();
  const pathname = usePathname() || '';
  const fallbackHref = backHref || (PUBLIC_ENTRY_SUBPAGES.has(pathname) ? '/' : '/profile');

  return (
    <div className="premium-site min-h-screen flex flex-col bg-[#FFFFFF] text-[#2C4643]">
      <Header />
      <main className="nd-perspective mx-auto w-full max-w-4xl flex-1 px-4 py-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 text-xs font-bold">
          <button
            type="button"
            onClick={() => navigateBackSafely(router, fallbackHref)}
            className="inline-flex items-center gap-1.5 text-[#062B2A] hover:text-[#0B7268] transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </button>
          <div className="flex items-center gap-3 font-semibold text-[#546C68]">
            <Link href="/" className="hover:text-[#062B2A] transition-colors">
              Home
            </Link>
            <span aria-hidden="true">·</span>
            <Link href="/profile" className="hover:text-[#062B2A] transition-colors">
              Customer Account
            </Link>
          </div>
        </div>
        <div className="nd-3d-surface rounded-3xl p-6 md:p-8">
          <h1 className="font-serif text-2xl font-semibold tracking-tight text-[#062B2A]">
            {title}
          </h1>
          {subtitle && <p className="mt-1 text-sm text-[#546C68]">{subtitle}</p>}
          {error && (
            <p
              role="alert"
              className="mt-4 rounded-xl bg-blue-50 border border-blue-200 px-3.5 py-2.5 text-sm text-blue-800"
            >
              {error}
            </p>
          )}
          {loading && <p className="mt-4 text-sm text-[#546C68]">Loading your account records…</p>}
          <div className="mt-6">{children}</div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
