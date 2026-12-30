import { redirect } from 'next/navigation';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';

export const dynamic = 'force-dynamic';

export default async function PartnerDashboardRedirect() {
  const session = await getServerUnifiedSession();
  if (!session) redirect('/login?next=/merchant');
  if (session.retailerStatus !== 'none' || session.serviceStatus !== 'none') redirect('/business');
  redirect('/sell');
}
