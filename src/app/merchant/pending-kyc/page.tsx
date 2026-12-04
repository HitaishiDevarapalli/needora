'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Clock, ShieldCheck, FileCheck2, ArrowRight } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export default function PendingKycPage() {
  const [appData, setAppData] = useState<{
    business_name?: string;
    city?: string;
    state?: string;
    gstin?: string;
    trade_license_number?: string;
    kyc_status?: string;
  }>({
    business_name: 'Your Store Application',
    city: 'Vijayawada',
    state: 'Andhra Pradesh',
    kyc_status: 'pending',
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem('needora_retailer_application_v35');
      if (raw) setAppData(JSON.parse(raw));
    } catch {
      // ignore
    }
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Header />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-12">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
            <Clock className="h-7 w-7" />
          </div>
          <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-bold uppercase text-amber-800">
            KYC Status: {appData.kyc_status || 'pending'}
          </span>
          <h1 className="text-2xl font-extrabold text-navy-900">
            {appData.business_name} Under Admin KYC Verification
          </h1>
          <p className="text-sm text-slate-600">
            Our Telangana &amp; Andhra Pradesh compliance team is reviewing your Trade License (
            <span className="font-mono font-semibold">{appData.trade_license_number || 'Verified Upload'}</span>) and PostGIS store coordinates in{' '}
            {appData.city}, {appData.state}.
          </p>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left text-xs text-slate-700 space-y-2">
            <p className="flex items-center gap-2 font-bold text-navy-900">
              <FileCheck2 className="h-4 w-4 text-brand-500" /> Next Required Step While Waiting:
            </p>
            <p>Enroll Google Authenticator (RFC 6238 TOTP) so you can unlock the Retailer Dashboard immediately once Admin approves KYC.</p>
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/auth/mfa-setup"
              className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-5 py-3 text-xs font-bold text-white hover:bg-navy-800"
            >
              <ShieldCheck className="h-4 w-4" /> Set Up Google Authenticator 2FA
            </Link>
            <Link
              href="/retailer/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-5 py-3 text-xs font-bold text-navy-900 hover:bg-slate-50"
            >
              Preview Retailer Workspace <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
