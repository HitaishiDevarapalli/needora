import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import PageHead from '@/components/ui/PageHead';

export const metadata: Metadata = { title: 'Questions and answers', description: 'Answers to common questions about using Needora.' };

const FAQS = [
  { q: 'How does Needora check shops and service providers?', a: 'Businesses send us identity and business documents when they register. Our team reviews them before the business is approved.' },
  { q: 'Can I order online and also collect from a shop?', a: 'Yes. You can order online from shops that offer it, or reserve on WhatsApp and pay at the counter.' },
  { q: 'What are Reels?', a: 'Short videos made by local shops and service providers, so you can see a product or finished job before you buy or book.' },
  { q: 'How do I list my business?', a: 'Choose “List your business” at the top of the page. Registration takes three steps.' },
];

export default function FaqPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[#0C2422]">
      <Header />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 md:py-14">
        <PageHead title="Questions and answers" />
        <div className="divide-y divide-[#DAE5E1] border-y border-[#DAE5E1]">
          {FAQS.map(({ q, a }, index) => (
            <details key={q} open={index === 0} className="group">
              <summary className="flex min-h-[60px] cursor-pointer list-none items-center justify-between gap-4 py-3 text-[17px] font-semibold [&::-webkit-details-marker]:hidden">{q}<ChevronDown className="h-5 w-5 shrink-0 text-[#546C68] transition-transform group-open:rotate-180" aria-hidden="true" /></summary>
              <p className="pb-5 pr-9 leading-relaxed text-[#546C68]">{a}</p>
            </details>
          ))}
        </div>
        <p className="mt-7 text-[#546C68]">Still need help? <Link href="/help" className="font-semibold text-[#0B7268] hover:underline">Send us a message</Link></p>
      </main>
      <Footer />
    </div>
  );
}
