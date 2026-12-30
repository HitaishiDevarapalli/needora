'use client';

import { usePathname } from 'next/navigation';
import { Home, MessageSquare, Store, User, Wrench } from 'lucide-react';
import './install';
import TabBar from './TabBar';

const TABS = [
  { label: 'Home', href: '/', icon: Home, match: /^\/$/ },
  { label: 'Services', href: '/services', icon: Wrench, match: /^\/services?(\/|$)/ },
  { label: 'Shops', href: '/shops', icon: Store, match: /^\/(shops|businesses)(\/|$)/ },
  { label: 'Enquiries', href: '/my-enquiries', icon: MessageSquare, match: /^\/my-enquiries/ },
  { label: 'Account', href: '/profile', icon: User, match: /^\/(profile|orders|appointments|notifications)(\/|$)/ },
];

/** Dashboards bring their own tabs; forms, payment and full-screen video keep the whole screen. */
const NO_TABS = /^\/(admin|retailer|service-partner|provider|merchant|partner|login|signup|auth|security-check|welcome|checkout|reels|videos|dora)(\/|$)/;

export default function CustomerTabs() {
  const pathname = usePathname() || '/';
  if (NO_TABS.test(pathname)) return null;
  return <TabBar label="Main" tabs={TABS.map(({ match, ...tab }) => ({ ...tab, current: match.test(pathname) }))} />;
}
