'use client';

import { useState } from 'react';
import { Check, Copy, Plus, Share2 } from 'lucide-react';
import { Button, Dialog, INPUT } from '@/components/admin/kit';
import AgreementText from '@/components/agreements/AgreementText';
import { AGREEMENT_STATUS, onDay, type Agreement } from '@/lib/agreements';

const LABEL = 'mb-1.5 block text-sm font-semibold text-[#0C2422]';
const TERMS = 'The work starts after you accept this agreement.\nExtra work or parts are done only after you say yes to the cost.\nEither side can cancel before the work starts. Any advance is then returned, less the cost of parts already bought.';
const BLANK = {
  id: '', appointmentId: '', title: '', customerName: '', customerPhone: '', customerAddress: '', scope: '', notIncluded: '', startDate: '', endDate: '',
  visitFee: '', total: '', advance: '', paymentTerms: '', warranty: '', terms: TERMS,
};
type Form = typeof BLANK;
const TONE: Record<Agreement['status'], string> = { proposed: 'bg-[#EEF3F1] text-[#2C4643]', accepted: 'bg-[#E3F1EC] text-[#095A54]', completed: 'bg-[#E3F1EC] text-[#095A54]', declined: 'bg-[#FEF3F2] text-[#B42318]', cancelled: 'bg-[#F1F4F3] text-[#546C68]' };
const tenDigits = (value: string) => value.replace(/\D/g, '').slice(-10);

/** Written agreements with customers: the partner writes one, the customer reads it and accepts. */
export default function ServiceAgreements({ agreements, bookings, partner, reload }: { agreements: Agreement[]; bookings: any[]; partner: string; reload: () => Promise<void> | void }) {
  const [form, setForm] = useState<Form | null>(null);
  const [open, setOpen] = useState<Agreement | null>(null);
  const [cancel, setCancel] = useState<Agreement | null>(null);
  const [copied, setCopied] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const post = async (action: string, targetId: string | undefined, payload: unknown) => {
    setBusy(true);
    setError('');
    const response = await fetch('/api/service-partner/dashboard', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, targetId, payload }) }).catch(() => null);
    const body = await response?.json().catch(() => null);
    if (response?.ok) await reload(); else setError(body?.error || 'This wasn’t saved. Check your connection and try again.');
    setBusy(false);
    return response?.ok ? body : null;
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form) return;
    const { id, appointmentId, startDate, endDate, visitFee, total, advance, ...words } = form;
    const done = await post('save_agreement', undefined, {
      ...words, ...(id ? { id } : {}), appointmentId: appointmentId || null, startDate: startDate || null, endDate: endDate || null,
      visitFee: Number(visitFee) || 0, total: total === '' ? null : Number(total), advance: Number(advance) || 0,
    });
    if (done) { setForm(null); setOpen({ ...done.agreement, partner }); }
  };
  const change = (patch: Partial<Form>) => setForm((now) => now && { ...now, ...patch });
  const fromBooking = (id: string) => {
    const row = bookings.find((one) => one.id === id);
    change(row ? { appointmentId: id, title: form?.title || row.service?.service_name || row.service_name || '', customerName: row.customer_name || '', customerPhone: tenDigits(row.customer_phone || ''), customerAddress: row.service_address || '', startDate: row.appointment_date || '' } : { appointmentId: '' });
  };
  const edit = (it: Agreement) => setForm({
    id: it.id, appointmentId: it.appointmentId || '', title: it.title, customerName: it.customerName, customerPhone: it.customerPhone, customerAddress: it.customerAddress, scope: it.scope, notIncluded: it.notIncluded,
    startDate: it.startDate || '', endDate: it.endDate || '', visitFee: it.visitFee ? String(it.visitFee) : '', total: it.total === null ? '' : String(it.total), advance: it.advance ? String(it.advance) : '', paymentTerms: it.paymentTerms, warranty: it.warranty, terms: it.terms,
  });
  const share = async (it: Agreement) => {
    const url = `${window.location.origin}/agreements/${it.code}`;
    const text = `${partner} sent you an agreement: ${it.title}. Read it and say yes or no.`;
    if (navigator.share) { try { await navigator.share({ title: it.title, text, url }); return; } catch (problem) { if ((problem as Error).name === 'AbortError') return; } }
    await navigator.clipboard?.writeText(url).then(() => { setCopied(it.id); setTimeout(() => setCopied(''), 2500); }, () => window.prompt('Copy this link', url));
  };
  const current = open && (agreements.find((row) => row.id === open.id) || open);
  const usable = bookings.filter((row) => row.status !== 'cancelled');

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="text-2xl font-semibold">Service agreements</h2><p className="mt-1 max-w-xl text-[#546C68]">Write down the work, the price and the dates. Your customer reads it and accepts, so both of you have it in writing.</p></div>
        <Button tone="primary" onClick={() => { setError(''); setForm(BLANK); }}><Plus className="h-4 w-4" /> New agreement</Button>
      </div>
      {error && !form && !cancel && <p role="alert" className="rounded-xl bg-[#FEF3F2] p-4 font-semibold text-[#B42318]">{error}</p>}
      {!agreements.length && (
        <div className="rounded-2xl border border-[#DAE5E1] bg-white px-6 py-10">
          <h3 className="text-lg font-bold">No agreements yet</h3>
          <ol className="mt-3 max-w-xl list-decimal space-y-1.5 pl-5 text-[#2C4643]"><li>Tap New agreement and fill in the work and the price.</li><li>Send the link to your customer. If they booked on Needora, they also get a notification.</li><li>They read it and accept. You see it here at once.</li></ol>
        </div>
      )}
      {agreements.length > 0 && (
        <ul className="rounded-2xl border border-[#DAE5E1] bg-white px-4 sm:px-5">
          {agreements.map((it) => (
            <li key={it.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-[#E6EEEB] py-4 last:border-0">
              <div className="min-w-0 flex-1 basis-60">
                <p className="text-lg font-semibold leading-snug">{it.title}</p>
                <p className="text-[#546C68]">{it.customerName}{it.total !== null && `, ₹${it.total.toLocaleString('en-IN')}`}{it.startDate && `, from ${onDay(it.startDate)}`}</p>
                <span className={`mt-1.5 inline-block rounded px-2 py-0.5 text-sm font-semibold ${TONE[it.status]}`}>{AGREEMENT_STATUS[it.status]}</span>
                {it.status === 'declined' && it.answerNote && <p className="mt-1 text-[#2C4643]">They said: {it.answerNote}</p>}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button aria-label={`Read ${it.title}`} onClick={() => setOpen(it)}>Read</Button>
                {it.status === 'proposed' && <Button tone="primary" aria-label={`Send ${it.title}`} onClick={() => void share(it)}>{copied === it.id ? <><Check className="h-4 w-4" /> Link copied</> : <><Share2 className="h-4 w-4" /> Send</>}</Button>}
                {['proposed', 'declined'].includes(it.status) && <Button aria-label={`Edit ${it.title}`} onClick={() => { setError(''); edit(it); }}>Edit</Button>}
                {it.status === 'accepted' && <Button tone="primary" disabled={busy} onClick={() => void post('update_agreement_status', it.id, { agreementStatus: 'completed' })}>Work finished</Button>}
                {['proposed', 'accepted'].includes(it.status) && <Button tone="danger" aria-label={`Cancel ${it.title}`} disabled={busy} onClick={() => { setError(''); setCancel(it); }}>Cancel</Button>}
              </div>
            </li>
          ))}
        </ul>
      )}

      {current && !form && (
        <Dialog title={current.title} wide onClose={() => setOpen(null)} footer={<>
          <Button onClick={() => window.open(`/agreements/${current.code}`, '_blank', 'noopener')}>Open page to print</Button>
          {current.status === 'proposed' && <Button tone="primary" onClick={() => void share(current)}>{copied === current.id ? <><Copy className="h-4 w-4" /> Link copied</> : <><Share2 className="h-4 w-4" /> Send to customer</>}</Button>}
        </>}>
          <AgreementText agreement={{ ...current, partner }} />
        </Dialog>
      )}
      {cancel && (
        <Dialog title="Cancel this agreement?" onClose={() => setCancel(null)} footer={<><Button onClick={() => setCancel(null)}>Keep it</Button><Button tone="dangerSolid" busy={busy} onClick={async () => { if (await post('update_agreement_status', cancel.id, { agreementStatus: 'cancelled' })) setCancel(null); }}>Cancel agreement</Button></>}>
          <p>“{cancel.title}” with {cancel.customerName} will end. This can’t be changed back.</p>
          {error && <p role="alert" className="mt-3 font-semibold text-[#B42318]">{error}</p>}
        </Dialog>
      )}
      {form && (
        <Dialog title={form.id ? 'Edit agreement' : 'New agreement'} wide onClose={() => setForm(null)}>
          <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
            {usable.length > 0 && <label className="sm:col-span-2"><span className={LABEL}>For a booking <span className="font-normal text-[#546C68]">(optional, fills in the customer)</span></span><select value={form.appointmentId} onChange={(event) => fromBooking(event.target.value)} className={INPUT}><option value="">Not from a booking</option>{usable.map((row) => <option key={row.id} value={row.id}>{row.customer_name}, {row.service?.service_name || row.service_name || 'Visit'}, {onDay(row.appointment_date)}</option>)}</select></label>}
            <label className="sm:col-span-2"><span className={LABEL}>Service</span><input required minLength={3} maxLength={120} value={form.title} onChange={(event) => change({ title: event.target.value })} placeholder="AC service for one year" className={INPUT} /></label>
            <label><span className={LABEL}>Customer name</span><input required minLength={2} maxLength={100} value={form.customerName} onChange={(event) => change({ customerName: event.target.value })} className={INPUT} /></label>
            <label><span className={LABEL}>Customer mobile number</span><input required type="tel" inputMode="numeric" pattern="[6-9][0-9]{9}" maxLength={10} title="A 10-digit mobile number" value={form.customerPhone} onChange={(event) => change({ customerPhone: event.target.value.replace(/\D/g, '') })} className={INPUT} /></label>
            <label className="sm:col-span-2"><span className={LABEL}>Where the work is <span className="font-normal text-[#546C68]">(optional)</span></span><input maxLength={300} value={form.customerAddress} onChange={(event) => change({ customerAddress: event.target.value })} className={INPUT} /></label>
            <label className="sm:col-span-2"><span className={LABEL}>The work you will do</span><textarea required minLength={5} rows={4} maxLength={4000} value={form.scope} onChange={(event) => change({ scope: event.target.value })} placeholder={'Clean and check 2 ACs, four times a year\nFill gas if it is low'} className={INPUT} /></label>
            <label className="sm:col-span-2"><span className={LABEL}>Not included <span className="font-normal text-[#546C68]">(optional)</span></span><textarea rows={2} maxLength={2000} value={form.notIncluded} onChange={(event) => change({ notIncluded: event.target.value })} placeholder="New parts" className={INPUT} /></label>
            <label><span className={LABEL}>Starts</span><input type="date" value={form.startDate} onChange={(event) => change({ startDate: event.target.value })} className={INPUT} /></label>
            <label><span className={LABEL}>Ends</span><input type="date" min={form.startDate || undefined} value={form.endDate} onChange={(event) => change({ endDate: event.target.value })} className={INPUT} /></label>
            <label><span className={LABEL}>Total price (₹)</span><input type="number" inputMode="decimal" min={0} step="any" value={form.total} onChange={(event) => change({ total: event.target.value })} placeholder="Leave empty if not known yet" className={INPUT} /></label>
            <label><span className={LABEL}>Advance (₹)</span><input type="number" inputMode="decimal" min={0} max={form.total || undefined} step="any" value={form.advance} onChange={(event) => change({ advance: event.target.value })} className={INPUT} /></label>
            <label><span className={LABEL}>Visit fee (₹)</span><input type="number" inputMode="decimal" min={0} step="any" value={form.visitFee} onChange={(event) => change({ visitFee: event.target.value })} className={INPUT} /></label>
            <label><span className={LABEL}>How they pay</span><input maxLength={500} value={form.paymentTerms} onChange={(event) => change({ paymentTerms: event.target.value })} placeholder="Cash or UPI after the work" className={INPUT} /></label>
            <label className="sm:col-span-2"><span className={LABEL}>Warranty <span className="font-normal text-[#546C68]">(optional)</span></span><input maxLength={500} value={form.warranty} onChange={(event) => change({ warranty: event.target.value })} placeholder="30 days on the work" className={INPUT} /></label>
            <label className="sm:col-span-2"><span className={LABEL}>Terms <span className="font-normal text-[#546C68]">(change these to suit you)</span></span><textarea rows={5} maxLength={4000} value={form.terms} onChange={(event) => change({ terms: event.target.value })} className={INPUT} /></label>
            {error && <p role="alert" className="font-semibold text-[#B42318] sm:col-span-2">{error}</p>}
            <div className="flex justify-end gap-2 sm:col-span-2"><Button onClick={() => setForm(null)}>Close</Button><Button type="submit" tone="primary" busy={busy}>Save agreement</Button></div>
          </form>
        </Dialog>
      )}
    </section>
  );
}
