'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Store, Wrench, ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';
import type { UnifiedUserSession } from '@/lib/rbac';

export default function BecomeMerchantPage() {
  const [session, setSession] = useState<UnifiedUserSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/auth/session', { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => {
        if (json?.authenticated && json?.session) {
          setSession(json.session);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const hasRetailer = Boolean(session && session.retailerStatus !== 'none');
  const hasProvider = Boolean(session && session.serviceStatus !== 'none');

  return (
    <ProfileSubpageShell
      loading={loading}
      title="Become a Merchant Partner"
      subtitle="Register your Retail Store or Service Practice using your existing Needora account."
    >
      {session && (hasRetailer || hasProvider) && (
        <div className="mb-6 rounded-2xl border border-[#d8e6c9] bg-[#e9efe1] p-4 text-sm text-[#182b2a] space-y-3">
          <div className="flex items-center gap-2 font-bold text-[#183f36]">
            {session.retailerStatus === 'approved' || session.serviceStatus === 'approved' ? (
              <CheckCircle2 className="h-5 w-5 text-[#496d3b]" />
            ) : (
              <Clock className="h-5 w-5 text-[#ed6c37]" />
            )}
            <span>
              Partner Account Status:{' '}
              {hasRetailer ? `Retailer (${session.retailerStatus})` : ''}{' '}
              {hasRetailer && hasProvider ? '· ' : ''}
              {hasProvider ? `Service Partner (${session.serviceStatus})` : ''}
            </span>
          </div>
          <div className="flex flex-wrap gap-3">
            {session.retailerStatus === 'approved' && (
              <Link
                href="/retailer"
                className="rounded-lg bg-[#183f36] px-4 py-2 text-xs font-bold text-white hover:bg-[#285747]"
              >
                Open Retailer Dashboard
              </Link>
            )}
            {session.serviceStatus === 'approved' && (
              <Link
                href="/service-partner"
                className="rounded-lg bg-[#183f36] px-4 py-2 text-xs font-bold text-white hover:bg-[#285747]"
              >
                Open Service Dashboard
              </Link>
            )}
            <Link
              href="/merchant/pending-kyc"
              className="rounded-lg border border-[#dce1d2] bg-white px-4 py-2 text-xs font-bold text-[#183f36]"
            >
              View KYC Status
            </Link>
          </div>
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        <div className="rounded-2xl border border-[#e5e7df] bg-[#f5f4ec] p-6 flex flex-col justify-between">
          <div>
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#edf0e8] text-[#183f36]">
              <Store className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-[#182b2a]">Retailer Partner</h2>
            <p className="mt-1.5 text-xs text-[#687761] leading-relaxed">
              For physical stores, electronics showrooms, pharmacies, and supermarkets in Telangana &amp; Andhra Pradesh. Publish catalogs, 9:16 reels, and local inventory.
            </p>
          </div>
          <Link
            href={session?.retailerStatus === 'approved' ? '/retailer' : '/partner/retailer'}
            className="premium-button mt-6 w-full"
          >
            <span>
              {session?.retailerStatus === 'approved'
                ? 'Open Retailer Dashboard'
                : hasRetailer
                  ? 'View / Update Retailer Application'
                  : 'Register Retailer Store'}
            </span>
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
          <Link
            href={session?.serviceStatus === 'approved' ? '/service-partner' : '/partner/service'}
            className="premium-button mt-6 w-full"
          >
            <span>
              {session?.serviceStatus === 'approved'
                ? 'Open Service Dashboard'
                : hasProvider
                  ? 'View / Update Service Application'
                  : 'Register Service Technician'}
            </span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </ProfileSubpageShell>
  );
}
