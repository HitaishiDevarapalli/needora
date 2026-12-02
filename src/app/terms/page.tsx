import React from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export const metadata = {
  title: 'Terms & Conditions — Needora',
};

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6">
        <h1 className="font-display text-3xl font-bold text-navy-900">Terms &amp; Conditions</h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          Needora is a hyperlocal discovery platform connecting customers directly with neighborhood shops, products, local events, and service providers. All agreements, pricing, and fulfillment terms are confirmed directly between the customer and the verified business partner.
        </p>
        <div className="rounded-2xl bg-slate-50 border border-slate-100 p-6 space-y-3 text-sm text-slate-700">
          <h2 className="font-bold text-navy-900">Partner &amp; Customer Guidelines</h2>
          <p>Businesses listed on Needora commit to accurate storefront information, transparent pricing, and timely responses to customer enquiries.</p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
