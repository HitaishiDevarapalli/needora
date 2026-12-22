'use client';

import React from 'react';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';
import { MANDATORY_INSPECTION_DISCLOSURE, ZERO_COMMISSION_NOTICE } from '@/lib/trValidation';

export default function ProfilePolicyPage() {
  return (
    <ProfileSubpageShell
      title="Policy & Platform Guidelines"
      subtitle="Zero-Commission Commercial Boundary, Service Disclosure & Data Privacy."
    >
      <div className="space-y-4 text-sm text-[#334155] leading-relaxed">
        <div className="rounded-xl border border-[#2563EB]/35 bg-[#F5F8FC] p-4">
          <h3 className="font-serif text-base font-semibold text-[#0B1830]">
            Zero Consumer Commission Guarantee
          </h3>
          <p className="mt-1 text-xs text-[#64748B]">{ZERO_COMMISSION_NOTICE}</p>
        </div>

        <div className="rounded-xl border border-[#0B1830]/15 bg-white p-4">
          <h3 className="font-serif text-base font-semibold text-[#0B1830]">
            1. Service Inspection Fee Disclosure
          </h3>
          <p className="mt-1 text-xs text-[#64748B]">{MANDATORY_INSPECTION_DISCLOSURE}</p>
        </div>

        <div className="rounded-xl border border-[#0B1830]/15 bg-white p-4">
          <h3 className="font-serif text-base font-semibold text-[#0B1830]">
            2. Offline POS Referral Consent Policy
          </h3>
          <p className="mt-1 text-xs text-[#64748B]">
            Retailers (such as Vijay Digitals) only share post-purchase customer phone numbers for installation services after explicit WhatsApp interactive consent recorded in customer_consents.
          </p>
        </div>
      </div>
    </ProfileSubpageShell>
  );
}
