import React from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export const metadata = {
  title: 'Privacy Policy — Needora',
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
        <h1 className="font-display text-3xl font-bold text-navy-900">Privacy Policy</h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          Needora respects your privacy. Location permissions are used solely to surface nearby verified shops, products, events, and service professionals in your chosen city. Direct enquiries sent via Needora are shared only with the merchant or service provider you select.
        </p>
        <div className="rounded-2xl bg-slate-50 border border-slate-100 p-6 space-y-3 text-sm text-slate-700">
          <h2 className="font-bold text-navy-900">Data Principles</h2>
          <p>Zero third-party lead reselling. Zero middleman markups. You remain in control of your account and enquiry history at all times.</p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
