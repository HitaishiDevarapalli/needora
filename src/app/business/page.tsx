import type { Metadata } from 'next';
import { Suspense } from 'react';
import BusinessDashboard from '@/components/business/BusinessDashboard';

export const metadata: Metadata = { title: 'Business dashboard', robots: { index: false } };

export default function Page() {
  return <Suspense><BusinessDashboard /></Suspense>;
}
