'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import AccountShell, { Nothing, StatusTag, Trouble, accountButtonLight } from '@/components/app/AccountShell';
import { onDay, type Agreement } from '@/lib/agreements';

const SHORT = { proposed: 'Waiting for you', accepted: 'Accepted', declined: 'Declined', completed: 'Completed', cancelled: 'Cancelled' } as const;

export default function MyAgreementsPage() {
  const [rows, setRows] = useState<Agreement[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    fetch('/api/agreements', { cache: 'no-store' })
      .then(async (response) => { if (response.status === 401) { window.location.assign('/login?next=/agreements'); return; } const body = await response.json(); if (!response.ok) throw new Error(body.error); setRows(body.agreements); })
      .catch((problem) => setError(problem.message || 'We couldn’t load your agreements.'));
  }, []);
  return (
    <AccountShell title="Service agreements" subtitle="What you and a service partner agreed: the work, the price and the dates.">
      {error && <Trouble>{error}</Trouble>}
      {!rows && !error && <p role="status" className="text-[#546C68]">Loading…</p>}
      {rows?.length === 0 && <Nothing title="No agreements yet" text="When a service partner sends you one, you can read and accept it here." href="/services" action="Find a service" />}
      {rows && rows.length > 0 && (
        <ul className="border-t border-[#E6EEEB]">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6EEEB] py-4">
              <span className="min-w-0"><strong className="block text-base">{row.title}</strong><span className="text-[#546C68]">{row.partner}{row.total !== null && `, ₹${row.total.toLocaleString('en-IN')}`}{row.startDate && `, from ${onDay(row.startDate)}`}</span></span>
              <span className="flex items-center gap-3"><StatusTag status={SHORT[row.status]} /><Link href={`/agreements/${row.code}`} className={accountButtonLight}>{row.status === 'proposed' ? 'Read and answer' : 'Read'}</Link></span>
            </li>
          ))}
        </ul>
      )}
    </AccountShell>
  );
}
