'use client';

import React from 'react';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';
import { MANDATORY_INSPECTION_DISCLOSURE, ZERO_COMMISSION_NOTICE } from '@/lib/trValidation';

export default function ProfilePolicyPage() {
  return (
    <ProfileSubpageShell
      title="Policy & Platform Guidelines"
      subtitle="Zero-Commission Commercial Boundary, Data Privacy & Local Neighbourhood Policy."
    >
      <div className="space-y-4 text-sm text-[#241a14] leading-relaxed">
        <div className="rounded-xl border border-[#c69a3d]/35 bg-[#faf4e6] p-4">
          <h3 className="font-serif text-base font-semibold text-[#102347]">
            Zero Consumer Commission Guarantee
          </h3>
          <p className="mt-1 text-xs text-[#5a4538]">{ZERO_COMMISSION_NOTICE}</p>
        </div>

        <div className="rounded-xl border border-[#5c3e2e]/15 bg-[#f4ede2] p-4">
          <h3 className="font-serif text-base font-semibold text-[#102347]">
            1. Operating Neighbourhoods (Nidamanuru, Vijayawada &amp; Ramavarapadu)
          </h3>
          <p className="mt-1 text-xs text-[#5a4538]">
            Needora operates across Nidamanuru, Vijayawada, Ramavarapadu and neighbouring Andhra Pradesh communities. Addresses, store pins, and service workshops outside the operating zone are validated automatically.
          </p>
        </div>

        <div className="rounded-xl border border-[#5c3e2e]/15 bg-white p-4">
          <h3 className="font-serif text-base font-semibold text-[#102347]">
            2. Service Inspection Fee Disclosure
          </h3>
          <p className="mt-1 text-xs text-[#5a4538]">{MANDATORY_INSPECTION_DISCLOSURE}</p>
        </div>

        <div className="rounded-xl border border-[#5c3e2e]/15 bg-white p-4">
          <h3 className="font-serif text-base font-semibold text-[#102347]">
            3. Offline POS Referral Consent Policy
          </h3>
          <p className="mt-1 text-xs text-[#5a4538]">
            Retailers (such as Vijay Digitals) only share post-purchase customer phone numbers for installation services after explicit WhatsApp interactive consent recorded in customer_consents.
          </p>
        </div>
      </div>
    </ProfileSubpageShell>
  );
}
