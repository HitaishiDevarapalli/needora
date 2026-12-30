import Link from 'next/link';
import { FileCheck2, Languages, MessageCircle } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export const metadata = {
  title: 'About us — Needora',
  description: 'Needora helps people find and contact the shops and service providers near them.',
};

const POINTS = [
  { icon: FileCheck2, title: 'Businesses are checked', text: 'Each business sends a document, and our team reviews it before the listing appears.' },
  { icon: MessageCircle, title: 'You talk to the business', text: 'Call, WhatsApp or send an enquiry. Your message goes straight to them.' },
  { icon: Languages, title: 'Search in your language', text: 'Type or speak in English, Telugu or Hindi.' },
];

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[#0C2422]">
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 md:py-16">
        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">About Needora</h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#546C68] md:text-lg">
          Needora helps you find the shops and service providers near you, and helps those businesses reach the people around them. We’re based in Nidamanuru, Vijayawada.
        </p>
        <ul className="mt-10 grid gap-x-10 gap-y-9 md:grid-cols-3">
          {POINTS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="border-t border-[#DAE5E1] pt-5">
              <Icon className="h-6 w-6 text-[#0B7268]" strokeWidth={1.6} aria-hidden="true" />
              <h2 className="mt-3 text-lg font-semibold">{title}</h2>
              <p className="mt-1.5 leading-relaxed text-[#546C68]">{text}</p>
            </li>
          ))}
        </ul>
        <div className="mt-12 flex flex-wrap gap-3">
          <Link href="/profile/become-merchant" className="inline-flex min-h-12 items-center rounded-xl bg-[#0B7268] px-6 font-semibold text-white hover:bg-[#095A54]">List your business</Link>
          <Link href="/contact" className="inline-flex min-h-12 items-center rounded-xl border border-[#CFDDD8] px-6 font-semibold hover:border-[#0B7268]">Contact us</Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
