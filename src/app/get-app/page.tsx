import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronRight, ShieldCheck, Store, User, Wrench } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import InstallButton from '@/components/app/InstallButton';

export const metadata: Metadata = {
  title: 'Get the app',
  description: 'Install Needora on your phone or computer. It’s free and takes a few seconds.',
};

const STEPS = [
  { title: 'Android phone', steps: ['Open Needora in Chrome.', 'Tap the ⋮ menu at the top right.', 'Tap “Install app” or “Add to Home screen”.'] },
  { title: 'iPhone or iPad', steps: ['Open Needora in Safari.', 'Tap the Share button.', 'Tap “Add to Home Screen”, then “Add”.'] },
  { title: 'Computer', steps: ['Open Needora in Chrome or Edge.', 'Click the install icon at the right of the address bar.', 'Click “Install”.'] },
];

const DASHBOARDS = [
  { href: '/profile', icon: User, title: 'Customers', text: 'Orders, bookings, enquiries and saved places' },
  { href: '/retailer', icon: Store, title: 'Shops', text: 'Orders, products and customer enquiries' },
  { href: '/service-partner', icon: Wrench, title: 'Service providers', text: 'Bookings, services and working hours' },
  { href: '/admin', icon: ShieldCheck, title: 'Needora team', text: 'Applications, orders and support' },
];

export default function GetAppPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[#0C2422]">
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 md:py-16">
        <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
          <img src="/app/icon-192.png" alt="" width={96} height={96} />
          <div>
            <h1 className="text-3xl font-bold tracking-tight md:text-4xl">Get the Needora app</h1>
            <p className="mt-2 max-w-xl text-base text-[#546C68] md:text-lg">Opens from your home screen, full screen, like any other app. It’s free.</p>
          </div>
        </div>
        <div className="mt-7"><InstallButton stepsHref="#steps" /></div>

        <section id="steps" className="mt-14 scroll-mt-24" aria-labelledby="steps-title">
          <h2 id="steps-title" className="text-2xl font-bold tracking-tight">How to install</h2>
          <div className="mt-5 grid gap-x-10 gap-y-8 md:grid-cols-3">
            {STEPS.map(({ title, steps }) => (
              <div key={title} className="border-t border-[#DAE5E1] pt-5">
                <h3 className="text-lg font-semibold">{title}</h3>
                <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-[#546C68] marker:font-semibold marker:text-[#0B7268]">
                  {steps.map((step) => <li key={step}>{step}</li>)}
                </ol>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-14" aria-labelledby="dashboards-title">
          <h2 id="dashboards-title" className="text-2xl font-bold tracking-tight">One app for everyone</h2>
          <p className="mt-1 text-[#546C68]">Sign in and open your own dashboard.</p>
          <ul className="mt-5 divide-y divide-[#E6EEEB] border-y border-[#E6EEEB]">
            {DASHBOARDS.map(({ href, icon: Icon, title, text }) => (
              <li key={href}>
                <Link href={href} prefetch={false} className="flex min-h-[76px] items-center gap-4 py-3 hover:text-[#0B7268]">
                  <Icon className="h-6 w-6 shrink-0 text-[#0B7268]" strokeWidth={1.6} aria-hidden="true" />
                  <span className="flex-1"><span className="block font-semibold">{title}</span><span className="block text-[15px] text-[#546C68]">{text}</span></span>
                  <ChevronRight className="h-5 w-5 text-[#546C68]" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <Footer />
    </div>
  );
}
