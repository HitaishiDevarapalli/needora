'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import type { Ask, Say } from '@/components/admin/AdminRecords';
import { Button, Cell, DataTable, Status, day, joined } from '@/components/admin/kit';
import { JOB_TYPES, jobPay, type Job } from '@/lib/jobs';

/** Every job on Needora. Partners post them; the admin can take one down. */
export default function AdminJobs({ ask, say }: { ask: Ask; say: Say }) {
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');
  const load = useCallback(async () => {
    const response = await fetch('/api/jobs?portal=admin&view=admin', { cache: 'no-store' }).catch(() => null);
    const body = await response?.json().catch(() => null);
    setJobs(body?.jobs || []);
    setNotice(response?.ok ? body.notice || '' : body?.error || 'We couldn’t load the jobs. Refresh the page.');
  }, []);
  useEffect(() => { void load(); }, [load]);
  const set = async (job: Job, removed: boolean) => {
    if (removed && !(await ask({ title: `Take down ${job.title}?`, description: `Nobody can find or apply for this job. ${job.business} can’t open it again.`, confirmLabel: 'Take down', destructive: true }))) return;
    setBusy(job.id);
    const response = await fetch('/api/jobs?portal=admin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'moderate', id: job.id, removed }) }).catch(() => null);
    const body = await response?.json().catch(() => null);
    say(response?.ok ? (removed ? 'Job taken down.' : 'Job is live again.') : body?.error || 'We couldn’t change this job.', !response?.ok);
    await load();
    setBusy('');
  };
  return (
    <>
      {notice && <p role="status" className="mb-5 rounded-xl border border-[#F2DDA8] bg-[#FFF6E0] px-5 py-3 text-sm text-[#5C3D00]">{notice}</p>}
      <DataTable
        rows={jobs || []} loading={!jobs} noun="job" empty="No jobs yet. Shops and service partners post them from their dashboards."
        filters={[{ label: 'Live', value: 'open' }, { label: 'Closed', value: 'closed' }, { label: 'Taken down', value: 'removed' }]} filterBy={(row) => row.status}
        search={(row) => [row.title, row.business, row.city, row.description].join(' ')}
        exportAs={{ name: 'needora-jobs', fields: { Job: (row) => row.title, Business: (row) => row.business, City: (row) => row.city, Pay: jobPay, Applicants: (row) => row.applicants, Status: (row) => row.status } }}
        columns={[
          { key: 'title', label: 'Job', sort: (row) => row.title, render: (row) => <Cell title={row.title} detail={joined(JOB_TYPES[row.type as Job['type']], jobPay(row))} /> },
          { key: 'business', label: 'Business', sort: (row) => row.business, render: (row) => <Cell title={<Link href={row.href} target="_blank" className="hover:underline">{row.business}</Link>} detail={joined(row.kind === 'shop' ? 'Shop' : 'Service partner', row.city)} /> },
          { key: 'applicants', label: 'Applied', align: 'right', sort: (row) => row.applicants, render: (row) => row.applicants },
          { key: 'posted', label: 'Posted', sort: (row) => row.createdAt, render: (row) => day(row.createdAt) },
          { key: 'status', label: 'Status', render: (row) => <Status value={row.status === 'open' ? 'published' : row.status === 'removed' ? 'archived' : 'closed'} /> },
          { key: 'actions', label: '', align: 'right', render: (row) => <Button tone={row.status === 'removed' ? 'primary' : 'danger'} busy={busy === row.id} aria-label={`${row.status === 'removed' ? 'Put back' : 'Take down'} ${row.title}`} onClick={() => void set(row, row.status !== 'removed')}>{row.status === 'removed' ? 'Put back' : 'Take down'}</Button> },
        ]}
      />
    </>
  );
}
