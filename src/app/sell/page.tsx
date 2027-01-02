import Link from 'next/link';
import { ArrowRight, Package, Store, Wrench } from 'lucide-react';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';

const choices = [
  {
    href: '/partner/retailer',
    icon: Package,
    title: 'I sell products',
    text: 'Kirana, electronics, restaurants and other shops. Your dashboard shows orders, products and stock.',
  },
  {
    href: '/partner/service',
    icon: Wrench,
    title: 'I offer services',
    text: 'Hospitals, beauty parlours, tuition, flexi printing and more. Your dashboard shows bookings, services and working hours.',
  },
  {
    href: '/partner/retailer?also=services',
    icon: Store,
    title: 'I do both products and services',
    text: 'One business that sells items and also takes bookings, like an AC shop that also repairs ACs. You fill in one form and get one dashboard.',
  },
];

export default async function BecomeMerchantPage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  const another = (await searchParams).new === '1';
  return (
    <ProfileSubpageShell title={another ? 'Add another business' : 'List your business'} subtitle={another ? 'What does the new business offer? It gets its own page, products and orders.' : 'What do you offer? You can change this later.'}>
      <div className="grid gap-5 md:grid-cols-3">
        {choices.map(({ href, icon: Icon, title, text }) => (
          <Link
            key={href}
            href={another ? href + (href.includes('?') ? '&' : '?') + 'new=1' : href}
            className="group flex flex-col rounded-2xl border border-[#CFDDD8] bg-white p-6 transition-colors hover:border-[#0B7268]"
          >
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#E3F1EC] text-[#0B7268]">
              <Icon className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-lg font-bold text-[#0C2422]">{title}</h2>
            <p className="mt-1.5 flex-1 text-sm leading-relaxed text-[#546C68]">{text}</p>
            <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#0B7268]">
              Register
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </Link>
        ))}
      </div>
    </ProfileSubpageShell>
  );
}
