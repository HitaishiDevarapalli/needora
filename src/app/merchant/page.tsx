import { redirect } from 'next/navigation';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';

export const dynamic = 'force-dynamic';

export default async function PartnerDashboardRedirect() {
  const session = await getServerUnifiedSession();
  if (!session) redirect('/login?next=/merchant');
  if (session.retailerStatus !== 'none') redirect('/retailer');
  if (session.serviceStatus !== 'none') redirect('/service-partner');
  redirect('/profile/become-merchant');
}
