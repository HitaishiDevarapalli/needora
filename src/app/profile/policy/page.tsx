'use client';

import Link from 'next/link';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';
import { MANDATORY_INSPECTION_DISCLOSURE, ZERO_COMMISSION_NOTICE } from '@/lib/trValidation';

export default function ProfilePolicyPage() {
  return (
    <ProfileSubpageShell
      title="Policies"
      subtitle="How Needora works with businesses and looks after your data."
    >
      <dl className="max-w-2xl divide-y divide-[#E6EEEB] border-y border-[#E6EEEB]">
        <div className="py-5"><dt className="font-bold">No commission from customers</dt><dd className="mt-1 text-[#546C68]">{ZERO_COMMISSION_NOTICE}</dd></div>
        <div className="py-5"><dt className="font-bold">Service visit charges</dt><dd className="mt-1 text-[#546C68]">{MANDATORY_INSPECTION_DISCLOSURE}</dd></div>
        <div className="py-5"><dt className="font-bold">Sharing your phone number</dt><dd className="mt-1 text-[#546C68]">A shop shares your number for installation work only after you agree on WhatsApp.</dd></div>
      </dl>
      <p className="mt-5 flex flex-wrap gap-x-6 gap-y-2 font-semibold text-[#0B7268]"><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><Link href="/refund-policy">Refunds</Link></p>
    </ProfileSubpageShell>
  );
}
