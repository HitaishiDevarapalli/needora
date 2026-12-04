'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Store, Wrench, ArrowRight, CheckCircle2 } from 'lucide-react';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';
import { getTrSession, type TrCustomerSession } from '@/lib/trClientStore';

export default function BecomeMerchantPage() {
  const [session, setSession] = useState<TrCustomerSession | null>(null);

  useEffect(() => {
    setSession(getTrSession());
  }, []);

  const hasActiveMerchant = Boolean(session && session.merchantRole !== 'none');

  return (
    <ProfileSubpageShell
      title="Become a Merchant Partner"
      subtitle="Upgrade your customer identity cleanly using the exact same customer_id foreign key — zero duplicate accounts."
    >
      {hasActiveMerchant && session && (
        <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <div className="flex items-center gap-2 font-bold">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            You already have an active merchant registration ({session.merchantRole} · {session.merchantStatus}).
          </div>
          <div className="mt-3 flex gap-3">
            <Link
              href={session.merchantRole === 'service_provider' ? '/provider/dashboard' : '/retailer/dashboard'}
              className="rounded-lg bg-navy-900 px-4 py-2 text-xs font-bold text-white"
            >
              Open Partner Dashboard
            </Link>
            <Link
              href="/merchant/pending-kyc"
              className="rounded-lg border border-emerald-300 bg-white px-4 py-2 text-xs font-bold text-emerald-800"
            >
              View KYC Status
            </Link>
          </div>
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
          <div>
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-brand-600">
              <Store className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-lg font-extrabold text-navy-900">Retailer Partner</h2>
            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
              For physical stores, electronics showrooms, pharmacies, and supermarkets in Telangana &amp; Andhra Pradesh. Publish catalogs, 9:16 reels, multi-branch pins, and POS installer referrals.
            </p>
          </div>
          <Link
            href="/merchant/onboard/retailer"
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-navy-900 px-4 py-3 text-xs font-bold text-white hover:bg-navy-800"
          >
            <span>Register Retailer Store</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
          <div>
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <Wrench className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-lg font-extrabold text-navy-900">Service Provider</h2>
            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
              For AC technicians, electricians, plumbers, and home repair pros. Receive 180-second live dispatched leads within 1–50 km radius with ₹0 platform cut on doorstep settlement.
            </p>
          </div>
          <Link
            href="/merchant/onboard/service-provider"
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-brand-500 px-4 py-3 text-xs font-bold text-white hover:bg-brand-600"
          >
            <span>Register Service Technician</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </ProfileSubpageShell>
  );
}
