import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import HowItWorks from '@/components/home/HowItWorks';

export default function HowItWorksPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[#0C2422]">
      <Header />
      <main className="flex-1">
        <div className="mx-auto w-full max-w-[1120px] px-4 pt-12 md:pt-16">
        <h1 id="how-title" className="text-3xl font-bold tracking-tight md:text-4xl">How Needora works</h1>
        <p className="mt-3 max-w-2xl text-base text-[#546C68] md:text-lg">Find nearby shops, products and services, and deal with the business directly.</p>
        </div>
        <HowItWorks full />
        <div className="mx-auto flex w-full max-w-[1120px] flex-wrap gap-3 px-4 pb-16">
          <Link href="/services" className="inline-flex min-h-12 items-center rounded-xl bg-[#0B7268] px-6 font-semibold text-white hover:bg-[#095A54]">Find a service</Link>
          <Link href="/shops" className="inline-flex min-h-12 items-center rounded-xl border border-[#CFDDD8] px-6 font-semibold hover:border-[#0B7268]">Find a shop</Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
