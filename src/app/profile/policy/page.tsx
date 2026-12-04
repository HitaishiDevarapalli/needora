'use client';

import React from 'react';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';
import { MANDATORY_INSPECTION_DISCLOSURE, ZERO_COMMISSION_NOTICE } from '@/lib/trValidation';

export default function ProfilePolicyPage() {
  return (
    <ProfileSubpageShell
      title="Policy & Platform Guidelines"
      subtitle="Zero-Commission Commercial Boundary, Data Privacy & Regional Eligibility (TS & AP)."
    >
      <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <h3 className="font-bold text-emerald-900">Zero Consumer Commission Guarantee</h3>
          <p className="mt-1 text-xs text-emerald-800">{ZERO_COMMISSION_NOTICE}</p>
        </div>

        <div className="rounded-xl border border-slate-200 p-4">
          <h3 className="font-bold text-navy-900">1. Operating Territory (Telangana &amp; Andhra Pradesh)</h3>
          <p className="mt-1 text-xs text-slate-600">
            Needora operates strictly across Telangana and Andhra Pradesh. Addresses, store pins, and service workshops outside TS/AP coordinates are automatically blocked by PostGIS validation.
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
