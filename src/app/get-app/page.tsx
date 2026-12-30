import type { Metadata } from 'next';
import { Download } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { ANDROID_APPS } from '@/lib/apps';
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

const APPS = [
  { ...ANDROID_APPS.customer, icon: '/apps/needora.png', title: 'Needora', text: 'For customers: find shops, book services and track orders' },
  { ...ANDROID_APPS.business, icon: '/apps/needora-business.png', title: 'Needora Business', text: 'For shops and services: orders, bookings, products and enquiries' },
];

export default function GetAppPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[#0C2422]">
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 md:py-16">
        <div>
          <h1 className="text-3xl font-bold tracking-tight md:text-4xl">Get the Needora app</h1>
          <p className="mt-2 max-w-xl text-base text-[#546C68] md:text-lg">Opens from your home screen, full screen, like any other app. It’s free.</p>
        </div>
        <div className="mt-7"><InstallButton stepsHref="#steps" /></div>

        <section className="mt-14" aria-labelledby="apps-title">
          <h2 id="apps-title" className="text-2xl font-bold tracking-tight">Android apps</h2>
          <p className="mt-1 text-[#546C68]">For Android 7 or newer. Open the downloaded file and allow the install if your phone asks.</p>
          <ul className="mt-5 divide-y divide-[#E6EEEB] border-y border-[#E6EEEB]">
            {APPS.map(({ file, name, icon, title, text }) => (
              <li key={file} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
                <img src={icon} alt="" width={56} height={56} className="h-14 w-14 shrink-0 rounded-2xl border border-[#DAE5E1]" />
                <span className="min-w-0 flex-1 basis-[calc(100%-72px)] sm:basis-0"><span className="block font-semibold">{title}</span><span className="block text-[15px] text-[#546C68]">{text}</span></span>
                <a href={file} download={name} className="ml-[72px] inline-flex min-h-11 sm:ml-0 items-center gap-2 rounded-xl border border-[#CFDDD8] px-4 font-semibold hover:border-[#0B7268] hover:text-[#0B7268]"><Download className="h-5 w-5" aria-hidden="true" /> Download APK</a>
              </li>
            ))}
          </ul>
        </section>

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

      </main>
      <Footer />
    </div>
  );
}
