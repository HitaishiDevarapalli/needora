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
      <div className="space-y-4 text-sm text-[#2C4643] leading-relaxed">
        <div className="rounded-xl border border-[#0B7268]/35 bg-[#F5F8F6] p-4">
          <h3 className="font-serif text-base font-semibold text-[#062B2A]">
            Zero Consumer Commission Guarantee
          </h3>
          <p className="mt-1 text-xs text-[#546C68]">{ZERO_COMMISSION_NOTICE}</p>
        </div>

        <div className="rounded-xl border border-[#062B2A]/15 bg-white p-4">
          <h3 className="font-serif text-base font-semibold text-[#062B2A]">
            1. Service Inspection Fee Disclosure
          </h3>
          <p className="mt-1 text-xs text-[#546C68]">{MANDATORY_INSPECTION_DISCLOSURE}</p>
        </div>

        <div className="rounded-xl border border-[#062B2A]/15 bg-white p-4">
          <h3 className="font-serif text-base font-semibold text-[#062B2A]">
            2. Offline POS Referral Consent Policy
          </h3>
          <p className="mt-1 text-xs text-[#546C68]">
            Retailers (such as Vijay Digitals) only share post-purchase customer phone numbers for installation services after explicit WhatsApp interactive consent recorded in customer_consents.
          </p>
        </div>
      </div>
    </ProfileSubpageShell>
  );
}
