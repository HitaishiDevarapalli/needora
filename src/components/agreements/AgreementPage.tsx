'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Printer } from 'lucide-react';
import AccountShell, { Trouble, accountButton, accountButtonLight } from '@/components/app/AccountShell';
import { type Agreement } from '@/lib/agreements';
import { signInPath } from '@/lib/urls';
import AgreementText from './AgreementText';

const STATE: Record<Agreement['status'], string> = { proposed: 'Waiting for your answer', accepted: 'Accepted', declined: 'Not accepted', completed: 'Work finished', cancelled: 'Cancelled' };
const FIELD = 'mt-1.5 block min-h-12 w-full rounded-xl border border-[#CFDDD8] bg-white px-4 text-base outline-none focus:border-[#0B7268] focus:ring-4 focus:ring-[#0B7268]/10';

/** What the customer opens from the partner's link: read it, then say yes or no. */
export default function AgreementPage({ code }: { code: string }) {
  const [data, setData] = useState<{ agreement: Agreement; signedIn: boolean; canAnswer: boolean; name: string } | null>(null);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [refusing, setRefusing] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const load = useCallback(async () => {
    const response = await fetch(`/api/agreements?code=${encodeURIComponent(code)}`, { cache: 'no-store' }).catch(() => null);
    const body = await response?.json().catch(() => null);
    if (!response?.ok) { setError(body?.error || 'We couldn’t open this agreement. Check your connection.'); return; }
    setData(body);
    setName((now) => now || body.name);
  }, [code]);
  useEffect(() => { void load(); }, [load]);

  const answer = async (choice: 'accepted' | 'declined') => {
    setBusy(true);
    setProblem('');
    const response = await fetch('/api/agreements', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code, seen: data!.agreement.updatedAt, answer: choice, name, note }) }).catch(() => null);
    const body = await response?.json().catch(() => null);
    setBusy(false);
    if (!response?.ok) { setProblem(body?.error || 'Your answer wasn’t saved. Check your connection and try again.'); return; }
    await load();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const it = data?.agreement;
  return (
    <AccountShell menu={false} back={null} title={it?.title || 'Service agreement'} subtitle={it ? STATE[it.status] : undefined} action={it && <button type="button" onClick={() => window.print()} className={`${accountButtonLight} print:hidden`}><Printer className="h-5 w-5" aria-hidden="true" /> Print or save</button>}>
      {error && <Trouble>{error}</Trouble>}
      {!data && !error && <p role="status" className="text-[#546C68]">Loading…</p>}
      {it && data && (
        <>
          {it.status === 'accepted' && <p role="status" className="mb-6 flex items-center gap-3 rounded-2xl bg-[#E3F1EC] p-4 font-semibold text-[#095A54]"><CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden="true" /> Accepted. You and {it.partner} both have this in writing.</p>}
          <div className="rounded-2xl border border-[#DAE5E1] p-5 sm:p-7 print:border-0 print:p-0"><AgreementText agreement={it} /></div>
          {it.status === 'proposed' && data.signedIn && !data.canAnswer && <p className="mt-6 rounded-2xl bg-[#F5F8F6] p-5 text-[#2C4643]">Only the customer can answer this. Send them this page’s link.</p>}
          {data.canAnswer && !data.signedIn && (
            <div className="mt-6 rounded-2xl bg-[#F5F8F6] p-5 print:hidden sm:p-7"><h2 className="text-lg font-bold">Ready to answer?</h2><p className="mt-1 text-[#546C68]">Sign in first, so you and {it.partner} both have a record of it.</p><Link href={signInPath(`/agreements/${code}`)} className={`${accountButton} mt-4`}>Sign in to answer</Link></div>
          )}
          {data.canAnswer && data.signedIn && (
            <form onSubmit={(event) => { event.preventDefault(); void answer(refusing ? 'declined' : 'accepted'); }} className="mt-6 rounded-2xl bg-[#F5F8F6] p-5 print:hidden sm:p-7">
              <h2 className="text-lg font-bold">{refusing ? 'Say no to this agreement' : 'Do you agree?'}</h2>
              {refusing ? (
                <label className="mt-4 block max-w-lg font-semibold">What should change? <span className="font-normal text-[#546C68]">(optional)</span><textarea rows={3} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} className={`${FIELD} py-3`} /></label>
              ) : (
                <>
                  <label className="mt-4 block max-w-lg font-semibold">Your full name<input required minLength={2} maxLength={100} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} className={FIELD} /></label>
                  <label className="mt-4 flex min-h-11 items-center gap-3"><input required type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} className="h-5 w-5 shrink-0 accent-[#0B7268]" />I have read this and I agree to it.</label>
                </>
              )}
              {problem && <p role="alert" className="mt-3 font-semibold text-[#B42318]">{problem}</p>}
              <div className="mt-5 flex flex-wrap gap-3">
                <button disabled={busy} className={accountButton}>{busy ? 'Saving…' : refusing ? 'Send my answer' : 'Accept agreement'}</button>
                <button type="button" disabled={busy} onClick={() => { setRefusing(!refusing); setProblem(''); }} className={accountButtonLight}>{refusing ? 'Go back' : 'I don’t agree'}</button>
              </div>
            </form>
          )}
        </>
      )}
    </AccountShell>
  );
}
