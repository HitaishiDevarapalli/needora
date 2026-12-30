'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import AccountShell, { Trouble } from '@/components/app/AccountShell';

export default function ProfileSubpageShell({ title, subtitle, children, error, loading, backHref }: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  error?: string | null;
  loading?: boolean;
  backHref?: string;
}) {
  const pathname = usePathname() || '';
  // Someone joining as a business is not looking for their customer account.
  const joining = pathname === '/profile/become-merchant';
  const account = pathname.startsWith('/profile/') && !joining;
  return (
    <AccountShell title={title} subtitle={subtitle} menu={account} back={backHref || (account ? '/profile' : '/')}>
      {error && <Trouble>{error}</Trouble>}
      {loading && <p role="status" className="mb-5 text-[#546C68]">Loading…</p>}
      {children}
    </AccountShell>
  );
}
