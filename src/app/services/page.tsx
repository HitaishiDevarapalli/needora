import React, { Suspense } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ServicesDirectoryClient from '@/components/ServicesDirectoryClient';

export const metadata = {
  title: 'All Services — Needora',
  description: 'Explore verified doorstep home services, repairs, beauty, healthcare, and coaching.',
};

export default function ServicesPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Header />
      <Suspense fallback={<div className="flex-1 p-10 text-xs text-slate-500">Loading verified services…</div>}>
        <ServicesDirectoryClient />
      </Suspense>
      <Footer />
    </div>
  );
}
