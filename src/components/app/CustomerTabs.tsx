'use client';

import { usePathname } from 'next/navigation';
import { Clapperboard, Home, Store, User, Wrench } from 'lucide-react';
import './install';
import TabBar from './TabBar';

const TABS = [
  { label: 'Home', href: '/', icon: Home, match: /^\/$/ },
  { label: 'Shops', href: '/shops', icon: Store, match: /^\/(shops|businesses)(\/|$)/ },
  { label: 'Reels', href: '/reels', icon: Clapperboard, match: /^\/(reels|videos)(\/|$)/ },
  { label: 'Services', href: '/services', icon: Wrench, match: /^\/services?(\/|$)/ },
  { label: 'Account', href: '/profile', icon: User, match: /^\/(profile|orders|appointments|notifications|my-enquiries)(\/|$)/ },
];

/** Dashboards bring their own tabs; forms and payment keep the whole screen. */
const NO_TABS = /^\/(admin|business|retailer|service-partner|provider|merchant|partner|login|signup|auth|security-check|welcome|checkout|dora)(\/|$)/;

export default function CustomerTabs() {
  const pathname = usePathname() || '/';
  if (NO_TABS.test(pathname)) return null;
  return <TabBar label="Main" tabs={TABS.map(({ match, ...tab }) => ({ ...tab, current: match.test(pathname) }))} />;
}
