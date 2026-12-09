'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Store, Wrench, ArrowRight } from 'lucide-react';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';

export default function BecomeMerchantPage() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/auth/session', { cache: 'no-store' })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <ProfileSubpageShell
      loading={loading}
      title="Become a Merchant Partner"
      subtitle="Register your Retail Store or Service Practice using your existing Needora account."
    >
      <div className="grid gap-5 md:grid-cols-2">
        <div className="rounded-2xl border border-[#e5e7df] bg-[#f5f4ec] p-6 flex flex-col justify-between">
          <div>
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#edf0e8] text-[#183f36]">
              <Store className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-[#182b2a]">Retailer Partner</h2>
            <p className="mt-1.5 text-xs text-[#687761] leading-relaxed">
              For physical stores, electronics showrooms, pharmacies, and supermarkets in Nidamanuru, Vijayawada &amp; Ramavarapadu. Publish catalogs, 9:16 reels, and local inventory.
            </p>
          </div>
          <Link href="/partner/retailer" className="premium-button mt-6 w-full">
            <span>Register Retailer Store</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="rounded-2xl border border-[#e5e7df] bg-[#f5f4ec] p-6 flex flex-col justify-between">
          <div>
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#edf0e8] text-[#ed6c37]">
              <Wrench className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-[#182b2a]">Service Provider</h2>
            <p className="mt-1.5 text-xs text-[#687761] leading-relaxed">
              For AC technicians, electricians, plumbers, and home repair pros. Receive live local leads and doorstep bookings with ₹0 platform cut.
            </p>
          </div>
          <Link href="/partner/service" className="premium-button mt-6 w-full">
            <span>Register Service Technician</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </ProfileSubpageShell>
  );
}
