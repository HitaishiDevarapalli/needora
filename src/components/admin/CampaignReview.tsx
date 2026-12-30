'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button, Cell, DataTable, Status, joined } from '@/components/admin/kit';
import type { Ask, Say } from '@/components/admin/AdminRecords';

/** Adverts that shops and service partners ask to run. */
export default function CampaignReview({ ask, say }: { ask: Ask; say: Say }) {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    const response = await fetch('/api/advertisements?review=true', { cache: 'no-store' }).catch(() => null);
    const body = await response?.json().catch(() => null);
    setError(response?.ok ? '' : body?.error || 'We couldn’t load the campaigns.');
    if (response?.ok) setRows(body.data || []);
    setLoading(false);
  }, []);
  useEffect(() => { void load(); }, [load]);
  const review = async (row: any, status: 'Active' | 'Rejected') => {
    if (status === 'Rejected' && !(await ask({ title: `Reject ${row.title}?`, description: `${row.businessName}’s campaign won’t show on Needora.`, confirmLabel: 'Reject', destructive: true }))) return;
    setBusy(row.id);
    const response = await fetch('/api/advertisements', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reviewId: row.id, status }) }).catch(() => null);
    const body = await response?.json().catch(() => null);
    say(response?.ok ? (status === 'Active' ? 'Campaign approved.' : 'Campaign rejected.') : body?.error || 'We couldn’t save that. Try again.', !response?.ok);
    if (response?.ok) await load();
    setBusy('');
  };
  return (
    <section className="mt-8">
      <h2 className="text-lg font-bold text-[#0A3B39]">Campaigns from partners</h2>
      <p className="mb-3 mt-1 text-sm text-[#546C68]">Shops and service partners send these from the Advertise page. Approve one and it shows on the home page to people in its city, between its dates, marked as sponsored.</p>
      {error ? (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-[#F3B8B8] bg-[#FEF3F2] px-5 py-4 text-sm font-semibold text-[#912018]">{error}<Button onClick={() => void load()}>Try again</Button></div>
      ) : (
        <DataTable
          rows={rows} loading={loading} noun="campaign" empty="No partner has asked to run a campaign yet."
          search={(row) => [row.title, row.businessName, row.targetCity].join(' ')}
          columns={[
            { key: 'title', label: 'Campaign', render: (row) => <Cell image={row.imageUrl} title={row.title} detail={row.description} /> },
            { key: 'by', label: 'From', render: (row) => <Cell title={row.businessName} detail={row.targetCity} /> },
            { key: 'dates', label: 'Runs', render: (row) => joined(row.startDate, row.endDate && `to ${row.endDate}`).replace(', to', ' to') },
            { key: 'link', label: 'Opens', render: (row) => <span className="[overflow-wrap:anywhere]">{row.destinationUrl}</span> },
            { key: 'status', label: 'Status', render: (row) => <Status value={row.status} /> },
            { key: 'actions', label: '', align: 'right', render: (row) => (
              <span className="inline-flex gap-2">
                {row.status !== 'Active' && <Button tone="primary" busy={busy === row.id} onClick={() => void review(row, 'Active')}>Approve</Button>}
                {row.status !== 'Rejected' && <Button tone="danger" disabled={busy === row.id} onClick={() => void review(row, 'Rejected')}>{row.status === 'Active' ? 'Take down' : 'Reject'}</Button>}
              </span>
            ) },
          ]}
        />
      )}
    </section>
  );
}
