import Link from 'next/link';
import { MapPin, MessageCircle, Search, ShoppingBag, Store, Wrench } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

const STEPS = [
  { icon: MapPin, title: 'Set your area', text: 'Allow your location or choose an area, and the closest businesses come first.' },
  { icon: Search, title: 'Search', text: 'Look for a shop, a product or a service, or browse by category.' },
  { icon: Store, title: 'Compare', text: 'Check photos, prices, reviews and opening hours where the business has shared them.' },
  { icon: MessageCircle, title: 'Contact', text: 'Send an enquiry, call or WhatsApp the business directly.' },
  { icon: ShoppingBag, title: 'Order from shops', text: 'Add products to your cart and follow your order from your account.' },
  { icon: Wrench, title: 'Book services', text: 'Ask for a visit from an electrician, plumber, cleaner or other local professional.' },
];

export default function HowItWorksPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[#0C2422]">
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 md:py-16">
        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">How Needora works</h1>
        <p className="mt-3 max-w-2xl text-base text-[#546C68] md:text-lg">Find nearby shops, products and services, and deal with the business directly.</p>
        <ol className="mt-10 grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="border-t border-[#DAE5E1] pt-5">
              <Icon className="h-6 w-6 text-[#0B7268]" strokeWidth={1.6} aria-hidden="true" />
              <h2 className="mt-3 text-lg font-semibold">{title}</h2>
              <p className="mt-1.5 leading-relaxed text-[#546C68]">{text}</p>
            </li>
          ))}
        </ol>
        <div className="mt-12 flex flex-wrap gap-3">
          <Link href="/services" className="inline-flex min-h-12 items-center rounded-xl bg-[#0B7268] px-6 font-semibold text-white hover:bg-[#095A54]">Find a service</Link>
          <Link href="/shops" className="inline-flex min-h-12 items-center rounded-xl border border-[#CFDDD8] px-6 font-semibold hover:border-[#0B7268]">Find a shop</Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
