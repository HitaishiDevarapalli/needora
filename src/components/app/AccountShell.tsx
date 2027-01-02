'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bell, Briefcase, Bookmark, CalendarCheck, FileSignature, ChevronLeft, ChevronRight, HelpCircle, Heart, LayoutDashboard, Languages, LogOut, MapPin,
  MessageSquare, ReceiptIndianRupee, ShoppingBag, Smartphone, Store, UserCog,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { performClientSignOut } from '@/lib/auth/clientSignOut';

/** Every page in the customer's account, in the order people look for them. */
const ACCOUNT_MENU = [
  { group: 'Activity', items: [
    { href: '/orders', label: 'Orders', icon: ShoppingBag },
    { href: '/appointments', label: 'Service bookings', icon: CalendarCheck },
    { href: '/agreements', label: 'Service agreements', icon: FileSignature },
    { href: '/enquiries', label: 'Enquiries', icon: MessageSquare },
    { href: '/profile/jobs', label: 'Job applications', icon: Briefcase },
    { href: '/profile/transactions', label: 'Payment history', icon: ReceiptIndianRupee },
  ] },
  { group: 'Saved', items: [
    { href: '/profile/saved', label: 'Saved items', icon: Bookmark },
    { href: '/profile/favourites', label: 'Favourite businesses', icon: Heart },
    { href: '/profile/addresses', label: 'Addresses', icon: MapPin },
  ] },
  { group: 'Settings', items: [
    { href: '/profile/edit', label: 'Personal details', icon: UserCog },
    { href: '/profile/notifications', label: 'Notifications', icon: Bell },
    { href: '/profile/language', label: 'Language', icon: Languages },
    { href: '/profile/help', label: 'Help and support', icon: HelpCircle },
    { href: '/sell', label: 'List your business', icon: Store },
    { href: '/get-app', label: 'Get the app', icon: Smartphone },
  ] },
];

const SMALL_PRINT = [
  ['/profile/feedback', 'Give feedback'],
  ['/profile/policy', 'Policies'],
  ['/profile/deactivate-business', 'Pause my business listing'],
  ['/profile/delete-account', 'Delete account'],
];

/** The account menu. Phones see it on the account home page, computers beside every page. */
export function AccountMenu() {
  const pathname = usePathname() || '';
  const [leaving, setLeaving] = useState(false);
  return (
    <nav aria-label="Your account" className="account-nav">
      <Link href="/profile" className="account-home" aria-current={pathname === '/profile' ? 'page' : undefined}><LayoutDashboard aria-hidden="true" /> <span>Overview</span></Link>
      {ACCOUNT_MENU.map(({ group, items }) => (
        <div key={group}>
          <p>{group}</p>
          {items.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} aria-current={pathname.startsWith(href) ? 'page' : undefined}>
              <Icon aria-hidden="true" /> <span>{label}</span> <ChevronRight className="account-go" aria-hidden="true" />
            </Link>
          ))}
        </div>
      ))}
      <div>
        <button type="button" disabled={leaving} onClick={() => { setLeaving(true); void performClientSignOut('/login'); }}>
          <LogOut aria-hidden="true" /> <span>{leaving ? 'Signing out…' : 'Sign out'}</span>
        </button>
        <ul>{SMALL_PRINT.map(([href, label]) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul>
      </div>
    </nav>
  );
}

/** The frame around every customer account page. */
export default function AccountShell({ title, subtitle, action, menu = true, back = '/profile', children }: {
  title: ReactNode;
  subtitle?: string;
  action?: ReactNode;
  menu?: boolean;
  /** Where the phone's back link goes. Null hides it. */
  back?: string | null;
  children: ReactNode;
}) {
  return (
    <div className="premium-site flex min-h-screen flex-col bg-white text-[#0C2422]">
      <Header />
      <div className={`mx-auto w-full flex-1 px-4 pb-14 pt-6 sm:px-6 lg:pt-10 ${menu ? 'max-w-[1260px] lg:grid lg:grid-cols-[232px_minmax(0,1fr)] lg:gap-14' : 'max-w-4xl'}`}>
        {menu && <aside className="hidden lg:block"><AccountMenu /></aside>}
        <main className="min-w-0">
          {back && <Link href={back} className="mb-3 inline-flex min-h-10 items-center gap-1 text-[15px] font-semibold text-[#0B7268] lg:hidden"><ChevronLeft className="h-5 w-5" /> {back === '/profile' ? 'Account' : 'Back'}</Link>}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">{title}</h1>
              {subtitle && <p className="mt-1 max-w-2xl text-[#546C68]">{subtitle}</p>}
            </div>
            {action}
          </div>
          <div className="mt-6">{children}</div>
        </main>
      </div>
      <Footer />
    </div>
  );
}

/** An alert the customer can read, used by the account pages. */
export function Trouble({ children }: { children: ReactNode }) {
  return <p role="alert" className="mb-5 rounded-xl bg-[#FEF3F2] px-4 py-3 font-medium text-[#B42318]">{children}</p>;
}

const DONE = /deliver|complet|paid|confirm|accept|respond|quote|contacted/i;
const STOPPED = /cancel|reject|closed|fail/i;
export function StatusTag({ status }: { status: string }) {
  const text = status.replaceAll('_', ' ');
  const colour = STOPPED.test(status) ? 'bg-[#F1F4F3] text-[#546C68]' : DONE.test(status) ? 'bg-[#E3F1EC] text-[#095A54]' : 'bg-[#FFF0CF] text-[#5C3D00]';
  return <span className={`inline-block whitespace-nowrap rounded-md px-2 py-0.5 text-sm font-semibold first-letter:uppercase ${colour}`}>{text}</span>;
}

export const accountButton = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#0B7268] px-5 font-semibold text-white hover:bg-[#095A54]';
export const accountButtonLight = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#CFDDD8] bg-white px-4 font-semibold text-[#0C2422] hover:border-[#0B7268]';

export function Nothing({ title, text, href, action }: { title: string; text: string; href: string; action: string }) {
  return (
    <div className="rounded-2xl bg-[#F5F8F6] px-6 py-12 text-center">
      <h2 className="text-lg font-bold">{title}</h2>
      <p className="mx-auto mt-1 max-w-md text-[#546C68]">{text}</p>
      <Link href={href} className={`${accountButton} mt-5`}>{action}</Link>
    </div>
  );
}
