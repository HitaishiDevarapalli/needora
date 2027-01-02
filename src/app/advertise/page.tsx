'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import NeedoraLogo from '@/components/NeedoraLogo';
import PageHead from '@/components/ui/PageHead';
import MediaUpload from '@/components/MediaUpload';

const LABEL = 'mb-1.5 block text-sm font-semibold';
const INPUT = 'block min-h-12 w-full rounded-xl border border-[#CFDDD8] bg-white px-3 text-base';
const STATUS: Record<string, string> = { Active: 'Approved', Rejected: 'Not approved', 'Pending Approval': 'Waiting for Needora to check' };
const empty = { title: '', description: '', imageUrl: '', businessId: '', targetCity: '', startDate: '', endDate: '' };
type Business = { id: string; name: string; slug?: string; city?: string };

export default function AdvertisePage() {
  const [records, setRecords] = useState<Array<Record<string, any>>>([]);
  const [businesses, setBusinesses] = useState<Business[] | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [signedOut, setSignedOut] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(empty);
  const set = (patch: Partial<typeof empty>) => setForm((now) => ({ ...now, ...patch }));

  const load = async () => {
    try {
      const responses = await Promise.all([fetch('/api/advertisements?mine=true', { cache: 'no-store' }), fetch('/api/account/data?resource=business', { cache: 'no-store' })]);
      if (responses[1].status === 401) { setSignedOut(true); return; }
      const [campaigns, owned] = await Promise.all(responses.map((response) => response.json()));
      if (!responses[0].ok || !responses[1].ok) throw new Error(campaigns.error || owned.error || 'We couldn’t load your campaigns.');
      setRecords(campaigns.data);
      setBusinesses(owned.records);
      setError('');
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'We couldn’t load your campaigns.');
    }
  };
  useEffect(() => { void load(); }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setNotice('');
    if (!form.imageUrl) { setError('Add a picture for your campaign.'); return; }
    setBusy(true);
    setError('');
    try {
      const business = businesses?.find((row) => row.id === form.businessId);
      const response = await fetch('/api/advertisements', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, destinationUrl: `/shops/${business?.slug || form.businessId}` }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'We couldn’t send your campaign.');
      setForm(empty);
      setNotice('Sent. It shows on the home page once Needora approves it.');
      await load();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'We couldn’t send your campaign.');
    } finally {
      setBusy(false);
    }
  };
  const remove = async (id: string) => {
    if (!window.confirm('Remove this campaign? It stops showing on Needora.')) return;
    try {
      const response = await fetch('/api/advertisements', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      await load();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'We couldn’t remove the campaign.');
    }
  };

  return (
    <div className="premium-site flex min-h-screen flex-col bg-white text-[#0C2422]">
      <header className="border-b border-[#DAE5E1]">
        <div className="mx-auto flex min-h-[72px] max-w-4xl items-center justify-between gap-4 px-4">
          <Link href="/" aria-label="Needora home"><NeedoraLogo /></Link>
          <Link href={businesses?.length ? '/business' : '/'} className="inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold text-[#0B7268] hover:underline"><ArrowLeft className="h-4 w-4" /> {businesses?.length ? 'Business dashboard' : 'Back to Needora'}</Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10">
        <PageHead title="Advertise your business" text="Your banner shows on the Needora home page to people in your city, between the dates you choose, once Needora has checked it. It is marked as sponsored." />
        {error && <p role="alert" className="mb-4 rounded-xl bg-[#FDECEA] p-4 font-semibold text-[#B42318]">{error}</p>}
        {notice && <p role="status" className="mb-4 rounded-xl bg-[#E3F1EC] p-4 font-semibold text-[#0A3B39]">{notice}</p>}
        {signedOut ? (
          <div className="rounded-2xl border border-[#DAE5E1] p-6">
            <p className="mb-4">Sign in to your business to send a campaign.</p>
            <Link href="/login?next=/advertise" className="inline-flex min-h-12 items-center rounded-xl bg-[#0B7268] px-6 font-semibold text-white hover:bg-[#095A54]">Sign in</Link>
          </div>
        ) : !businesses ? (!error && <p role="status" className="text-[#546C68]">Loading your business…</p>) : !businesses.length ? (
          <div className="rounded-2xl border border-[#DAE5E1] p-6">
            <h2 className="text-lg font-bold">This page is for shops and service partners</h2>
            <p className="mb-5 mt-1 text-[#546C68]">There is no business on this account. Register your shop or service first, then you can send a banner.</p>
            <Link href="/sell" className="inline-flex min-h-12 items-center rounded-xl bg-[#0B7268] px-6 font-semibold text-white hover:bg-[#095A54]">Register your business</Link>
          </div>
        ) : (<form onSubmit={submit} className="grid gap-4 rounded-2xl border border-[#DAE5E1] p-5 sm:grid-cols-2 sm:p-6">
          <label><span className={LABEL}>Business</span>
            <select required value={form.businessId} onChange={(event) => set({ businessId: event.target.value, targetCity: businesses?.find((row) => row.id === event.target.value)?.city || form.targetCity })} className={INPUT}>
              <option value="">Choose your business</option>
              {businesses?.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
            </select>
          </label>
          <label><span className={LABEL}>City to show it in</span><input required minLength={2} maxLength={100} value={form.targetCity} onChange={(event) => set({ targetCity: event.target.value })} className={INPUT} /></label>
          <label className="sm:col-span-2"><span className={LABEL}>Title</span><input required minLength={3} maxLength={200} value={form.title} onChange={(event) => set({ title: event.target.value })} className={INPUT} /></label>
          <label className="sm:col-span-2"><span className={LABEL}>What you want to say</span><textarea required minLength={5} maxLength={3000} rows={3} value={form.description} onChange={(event) => set({ description: event.target.value })} className={`${INPUT} py-3`} /></label>
          <label><span className={LABEL}>First day</span><input required type="date" value={form.startDate} onChange={(event) => set({ startDate: event.target.value })} className={INPUT} /></label>
          <label><span className={LABEL}>Last day</span><input required type="date" min={form.startDate || undefined} value={form.endDate} onChange={(event) => set({ endDate: event.target.value })} className={INPUT} /></label>
          <div className="space-y-3 sm:col-span-2">
            <MediaUpload label="Banner picture" shape="banner" onUploaded={({ url }) => set({ imageUrl: url })} />
            {form.imageUrl && <img src={form.imageUrl} alt="Your banner" className="h-44 w-full rounded-xl object-cover" />}
          </div>
          <button disabled={busy} className="min-h-12 rounded-xl bg-[#0B7268] px-6 font-semibold text-white hover:bg-[#095A54] disabled:opacity-50 sm:justify-self-start">{busy ? 'Sending…' : 'Send for approval'}</button>
        </form>)}
        {records.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-3 text-xl font-bold">Your campaigns</h2>
            <ul className="divide-y divide-[#DAE5E1] rounded-2xl border border-[#DAE5E1]">
              {records.map((row) => (
                <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
                  <span className="min-w-0"><strong className="block">{row.title}</strong><span className="text-sm text-[#546C68]">{STATUS[row.status] || row.status} · {row.targetCity} · {row.startDate} to {row.endDate}</span></span>
                  <button type="button" onClick={() => void remove(row.id)} className="min-h-11 font-semibold text-[#B42318] underline">Remove</button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}
