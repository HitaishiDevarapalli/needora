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
      <div className="space-y-4 text-sm text-[#2D2116] leading-relaxed">
        <div className="rounded-xl border border-[#C8792C]/35 bg-[#faf4e6] p-4">
          <h3 className="font-serif text-base font-semibold text-[#584632]">
            Zero Consumer Commission Guarantee
          </h3>
          <p className="mt-1 text-xs text-[#6E5A47]">{ZERO_COMMISSION_NOTICE}</p>
        </div>

        <div className="rounded-xl border border-[#584632]/15 bg-[#FAF3E3] p-4">
          <h3 className="font-serif text-base font-semibold text-[#584632]">
            1. Operating Neighbourhoods (Nidamanuru, Vijayawada &amp; Ramavarapadu)
          </h3>
          <p className="mt-1 text-xs text-[#6E5A47]">
            Needora operates across Nidamanuru, Vijayawada, Ramavarapadu and neighbouring Andhra Pradesh communities. Addresses, store pins, and service workshops outside the operating zone are validated automatically.
          </p>
        </div>

        <div className="rounded-xl border border-[#584632]/15 bg-white p-4">
          <h3 className="font-serif text-base font-semibold text-[#584632]">
            2. Service Inspection Fee Disclosure
          </h3>
          <p className="mt-1 text-xs text-[#6E5A47]">{MANDATORY_INSPECTION_DISCLOSURE}</p>
        </div>

        <div className="rounded-xl border border-[#584632]/15 bg-white p-4">
          <h3 className="font-serif text-base font-semibold text-[#584632]">
            3. Offline POS Referral Consent Policy
          </h3>
          <p className="mt-1 text-xs text-[#6E5A47]">
            Retailers (such as Vijay Digitals) only share post-purchase customer phone numbers for installation services after explicit WhatsApp interactive consent recorded in customer_consents.
          </p>
        </div>
      </div>
    </ProfileSubpageShell>
  );
}
