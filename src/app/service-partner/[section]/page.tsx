import { redirect } from 'next/navigation';
import { businessSectionHref } from '@/lib/partner-navigation';

/** /service-partner/bookings and the like open the dashboard on that section. */
export default async function Page({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (section === 'register' || section === 'signup') redirect('/partner/service');
  redirect(businessSectionHref(section, 'service-partner'));
}
