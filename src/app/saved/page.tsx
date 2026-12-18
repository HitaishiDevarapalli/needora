import { redirect } from 'next/navigation';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const session = await getServerUnifiedSession();
  if (!session) {
    redirect('/login?next=%2Fsaved');
  }
  redirect('/profile/saved');
}
