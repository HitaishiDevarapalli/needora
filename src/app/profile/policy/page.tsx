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
      <div className="space-y-4 text-sm text-[#292D29] leading-relaxed">
        <div className="rounded-xl border border-[#244B38]/20 bg-[#DDE8DC] p-4">
          <h3 className="font-bold text-[#244B38]">Zero Consumer Commission Guarantee</h3>
          <p className="mt-1 text-xs text-[#292D29]">{ZERO_COMMISSION_NOTICE}</p>
        </div>

        <div className="rounded-xl border border-[#B99B7B]/40 bg-[#FFF9F0] p-4">
          <h3 className="font-bold text-[#244B38]">1. Operating Neighbourhoods (Nidamanuru, Vijayawada &amp; Ramavarapadu)</h3>
          <p className="mt-1 text-xs text-[#87966A]">
            Needora operates across Nidamanuru, Vijayawada, Ramavarapadu and neighbouring Andhra Pradesh communities. Addresses, store pins, and service workshops outside the operating zone are validated automatically.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 p-4">
          <h3 className="font-bold text-navy-900">2. Service Inspection Fee Disclosure</h3>
          <p className="mt-1 text-xs text-slate-600">{MANDATORY_INSPECTION_DISCLOSURE}</p>
        </div>

        <div className="rounded-xl border border-slate-200 p-4">
          <h3 className="font-bold text-navy-900">3. Offline POS Referral Consent Policy</h3>
          <p className="mt-1 text-xs text-slate-600">
            Retailers (such as Vijay Digitals) only share post-purchase customer phone numbers for installation services after explicit WhatsApp interactive consent recorded in customer_consents.
          </p>
        </div>
      </div>
    </ProfileSubpageShell>
  );
}
