import type { Metadata } from 'next';
import AgreementPage from '@/components/agreements/AgreementPage';

export const metadata: Metadata = { title: 'Service agreement', robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  return <AgreementPage code={(await params).code} />;
}
