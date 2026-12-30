import type { Metadata } from 'next';
import PartnerRegistration from '@/components/register/PartnerRegistration';

export const metadata: Metadata = { title: 'Register your service' };

export default function Page() {
  return <PartnerRegistration kind="service" />;
}
