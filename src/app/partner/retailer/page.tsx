import { Suspense } from 'react';
import type { Metadata } from 'next';
import PartnerRegistration from '@/components/register/PartnerRegistration';

export const metadata: Metadata = { title: 'Register your shop' };

export default function Page() {
  return <Suspense><PartnerRegistration kind="retailer" /></Suspense>;
}
