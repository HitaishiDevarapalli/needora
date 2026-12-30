import type { Metadata } from 'next';
import { Suspense } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import PageHead from '@/components/ui/PageHead';
import JobBoard from '@/components/jobs/JobBoard';

export const metadata: Metadata = { title: 'Find jobs near you', description: 'Jobs in local shops and services near you. Apply directly to the business.' };

export default function JobsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[#0C2422]">
      <Header />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <PageHead title="Find jobs near you" text="Work in local shops and services. Apply directly to the business." />
        <Suspense><JobBoard /></Suspense>
      </main>
      <Footer />
    </div>
  );
}
