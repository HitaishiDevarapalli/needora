import Link from 'next/link';
import { ArrowRight, Store, Wrench } from 'lucide-react';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';

const choices = [
  {
    href: '/partner/retailer',
    icon: Store,
    title: 'I run a shop',
    text: 'Grocery, electronics, pharmacy, clothing and other stores. Show your products, prices and offers.',
    action: 'Register my shop',
  },
  {
    href: '/partner/service',
    icon: Wrench,
    title: 'I offer a service',
    text: 'Electricians, plumbers, AC repair, salons, cleaning and more. Get enquiries from people near you.',
    action: 'Register my service',
  },
];

export default function BecomeMerchantPage() {
  return (
    <ProfileSubpageShell title="List your business" subtitle="Choose what you do. Registration takes three short steps.">
      <div className="grid gap-5 md:grid-cols-2">
        {choices.map(({ href, icon: Icon, title, text, action }) => (
          <Link
            key={href}
            href={href}
            className="group flex flex-col rounded-2xl border border-[#CFDDD8] bg-white p-6 transition-colors hover:border-[#0B7268]"
          >
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#E3F1EC] text-[#0B7268]">
              <Icon className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-lg font-bold text-[#0C2422]">{title}</h2>
            <p className="mt-1.5 flex-1 text-sm leading-relaxed text-[#546C68]">{text}</p>
            <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#0B7268]">
              {action}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </Link>
        ))}
      </div>
    </ProfileSubpageShell>
  );
}
