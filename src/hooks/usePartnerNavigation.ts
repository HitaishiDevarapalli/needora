'use client';

import { useSearchParams } from 'next/navigation';
import { parsePartnerTab, partnerTabHref, type PartnerRole, type PartnerTab } from '@/lib/partner-navigation';

export function usePartnerNavigation<R extends PartnerRole>(role: R) {
  const params = useSearchParams();
  const tab = parsePartnerTab(role, params.get('tab'));
  const setTab = (next: PartnerTab<R>) => {
    const href = partnerTabHref(role, next);
    if (window.location.pathname + window.location.search !== href) {
      window.history.pushState(null, '', href);
    }
  };
  return { tab, setTab };
}
