import { redirect } from 'next/navigation';
import { businessSectionHref } from '@/lib/partner-navigation';

/** /business/orders, /business/products and the like open the dashboard on that section. */
export default async function Page({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (section === 'register' || section === 'signup') redirect('/sell');
  redirect(businessSectionHref(section, 'retailer'));
}
