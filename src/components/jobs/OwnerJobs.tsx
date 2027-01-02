'use client';

import { useCallback, useEffect, useState } from 'react';
import { Phone, Plus } from 'lucide-react';
import { Button, Dialog, INPUT, Status, day, plural } from '@/components/admin/kit';
import { APPLICATION, JOB_TYPES, PAY_PER, jobPay, type Job } from '@/lib/jobs';

const LABEL = 'mb-1.5 block text-sm font-semibold text-[#0C2422]';
const BLANK = { id: '', portal: '', title: '', description: '', type: 'full_time', payMin: '', payMax: '', payPer: 'month', openings: '1' };

/** Jobs a shop or service partner is hiring for, and who applied. */
export default function OwnerJobs({ portals }: { /** With products and services, both with a comma between. New jobs are posted by the first. */ portals: 'retailer' | 'service' | 'retailer,service' }) {
  const [jobs, setJobs] = useState<(Job & { portal: string })[] | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<typeof BLANK | null>(null);
  const first = portals.split(',')[0];

  const load = useCallback(async () => {
    try {
      const found = await Promise.all(portals.split(',').map(async (portal) => {
        const response = await fetch(`/api/jobs?portal=${portal}&view=mine`, { cache: 'no-store' });
        const body = await response.json();
        if (!response.ok) throw new Error(body.error);
        return { notice: body.notice as string, jobs: (body.jobs as Job[]).map((job) => ({ ...job, portal })) };
      }));
      setJobs(found.flatMap((part) => part.jobs).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))));
      setNotice(found[0].notice || '');
    } catch (problem) {
      setError(problem instanceof Error && problem.message && !(problem instanceof TypeError) ? problem.message : 'We couldn’t load your jobs. Try again.');
    }
  }, [portals]);
  useEffect(() => { void load(); }, [load]);

  const send = async (portal: string, values: Record<string, unknown>) => {
    setBusy(true);
    setError('');
    const response = await fetch(`/api/jobs?portal=${portal}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(values) }).catch(() => null);
    const body = await response?.json().catch(() => null);
    if (response?.ok) { setForm(null); await load(); } else setError(body?.error || 'We couldn’t save that. Check your connection and try again.');
    setBusy(false);
  };
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form) return;
    const { id, portal, payMin, payMax, openings, ...rest } = form;
    void send(portal || first, { action: 'save', ...(id ? { id } : {}), ...rest, payMin: payMin ? Number(payMin) : null, payMax: payMax ? Number(payMax) : null, openings: Number(openings) });
  };
  const edit = (job: Job & { portal: string }) => setForm({ id: job.id, portal: job.portal, title: job.title, description: job.description, type: job.type, payMin: String(job.payMin ?? ''), payMax: String(job.payMax ?? ''), payPer: job.payPer, openings: String(job.openings) });
  const change = (patch: Partial<typeof BLANK>) => setForm((now) => now && { ...now, ...patch });

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="text-2xl font-semibold">Jobs</h2><p className="mt-1 text-sm text-[#546C68]">People near you can find and apply for them on Needora.</p></div>
        <Button tone="primary" disabled={!jobs || Boolean(notice)} onClick={() => { setError(''); setForm(BLANK); }}><Plus className="h-4 w-4" /> Post a job</Button>
      </div>
      {notice && <p role="status" className="rounded-xl bg-[#E3F1EC] p-4 text-sm text-[#0A3B39]">{notice}</p>}
      {error && !form && <p role="alert" className="rounded-xl bg-[#FEF3F2] p-4 text-sm font-semibold text-[#B42318]">{error}</p>}
      {!jobs && !error && <p role="status" className="text-sm text-[#546C68]">Loading your jobs…</p>}
      {jobs?.length === 0 && !notice && <p className="rounded-xl border border-[#DAE5E1] bg-white px-5 py-10 text-center text-sm text-[#546C68]">You haven’t posted a job yet.</p>}
      {jobs?.map((job) => (
        <article key={job.id} className="rounded-xl border border-[#DAE5E1] bg-white">
          <header className="flex flex-wrap items-start justify-between gap-3 p-5">
            <div>
              <h3 className="flex flex-wrap items-center gap-3 text-lg font-semibold">{job.title} <Status value={job.status === 'open' ? 'published' : job.status === 'removed' ? 'archived' : 'closed'} /></h3>
              <p className="mt-1 text-sm text-[#546C68]">{jobPay(job)}, {JOB_TYPES[job.type].toLowerCase()}, {plural(job.openings, 'opening')}. Posted {day(job.createdAt)}.</p>
              {job.status === 'removed' && <p className="mt-1 text-sm text-[#B42318]">Needora took this job down. Contact support if you think that’s a mistake.</p>}
            </div>
            {job.status !== 'removed' && (
              <span className="inline-flex gap-2">
                <Button disabled={busy} aria-label={`Edit ${job.title}`} onClick={() => { setError(''); edit(job); }}>Edit</Button>
                <Button disabled={busy} aria-label={`${job.status === 'open' ? 'Close' : 'Open'} ${job.title}`} onClick={() => void send(job.portal, { action: 'status', id: job.id, status: job.status === 'open' ? 'closed' : 'open' })}>{job.status === 'open' ? 'Close job' : 'Open again'}</Button>
              </span>
            )}
          </header>
          <div className="border-t border-[#E9F0ED] px-5 py-4">
            <h4 className="text-sm font-bold text-[#0A3B39]">{job.applications?.length ? `${plural(job.applications.length, 'person', 'people')} applied` : 'Nobody has applied yet'}</h4>
            <ul>
              {job.applications?.map((person) => (
                <li key={person.id} className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E9F0ED] py-3 last:border-0">
                  <span className="min-w-0 flex-1 basis-56"><strong className="font-semibold">{person.name}</strong><span className="block text-sm text-[#546C68]">Applied {day(person.createdAt)}</span>{person.note && <span className="mt-1 block whitespace-pre-line text-sm text-[#2C4643]">{person.note}</span>}</span>
                  <span className="inline-flex items-center gap-2">
                    <a href={`tel:+91${person.phone}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#BFD0CB] px-3.5 text-sm font-semibold text-[#0A3B39] hover:border-[#0B7268]"><Phone className="h-4 w-4" /> {person.phone}</a>
                    <select aria-label={`Status of ${person.name}`} disabled={busy} value={person.status} onChange={(event) => void send(job.portal, { action: 'applicant', id: person.id, status: event.target.value })} className={`${INPUT} !w-auto !text-sm`}>{Object.entries(APPLICATION).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </article>
      ))}

      {form && (
        <Dialog title={form.id ? 'Edit job' : 'Post a job'} onClose={() => setForm(null)}>
          <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
            <label className="sm:col-span-2"><span className={LABEL}>Job</span><input required minLength={3} maxLength={80} value={form.title} onChange={(event) => change({ title: event.target.value })} placeholder={first === 'retailer' ? 'Shop assistant' : 'AC technician'} className={INPUT} /></label>
            <label><span className={LABEL}>Kind of job</span><select value={form.type} onChange={(event) => change({ type: event.target.value })} className={INPUT}>{Object.entries(JOB_TYPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
            <label><span className={LABEL}>People needed</span><input required type="number" min={1} max={500} value={form.openings} onChange={(event) => change({ openings: event.target.value })} className={INPUT} /></label>
            <label><span className={LABEL}>Pay from (₹)</span><input type="number" min={0} max={1000000} step={1} value={form.payMin} onChange={(event) => change({ payMin: event.target.value })} className={INPUT} /></label>
            <label><span className={LABEL}>Pay up to (₹)</span><input type="number" min={form.payMin || 0} max={1000000} step={1} value={form.payMax} onChange={(event) => change({ payMax: event.target.value })} className={INPUT} /></label>
            <label className="sm:col-span-2"><span className={LABEL}>Paid by</span><select value={form.payPer} onChange={(event) => change({ payPer: event.target.value })} className={INPUT}>{Object.keys(PAY_PER).map((value) => <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>)}</select></label>
            <label className="sm:col-span-2"><span className={LABEL}>About the job</span><textarea required rows={5} maxLength={3000} value={form.description} onChange={(event) => change({ description: event.target.value })} placeholder="The work, the hours and what you look for" className={INPUT} /></label>
            {error && <p role="alert" className="text-sm font-semibold text-[#B42318] sm:col-span-2">{error}</p>}
            <div className="flex justify-end gap-2 sm:col-span-2"><Button onClick={() => setForm(null)}>Cancel</Button><Button type="submit" tone="primary" busy={busy}>{form.id ? 'Save' : 'Post job'}</Button></div>
          </form>
        </Dialog>
      )}
    </section>
  );
}
