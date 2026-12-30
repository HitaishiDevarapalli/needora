import { redirect } from 'next/navigation';
import { businessSectionHref } from '@/lib/partner-navigation';

/** Shops and services share one dashboard now. Older links and notifications still open the right section. */
export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  redirect(businessSectionHref((await searchParams).tab, 'service-partner'));
}
