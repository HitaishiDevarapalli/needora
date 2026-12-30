'use client';

import { useSearchParams } from 'next/navigation';
import { businessTabHref, parseBusinessTab, type BusinessTab } from '@/lib/partner-navigation';

/** Each section has its own address, so links, refresh and Back open the right one. */
export function useBusinessNavigation() {
  const tab = parseBusinessTab(useSearchParams().get('tab'));
  const setTab = (next: BusinessTab) => {
    const href = businessTabHref(next);
    if (window.location.pathname + window.location.search !== href) window.history.pushState(null, '', href);
  };
  return { tab, setTab };
}
