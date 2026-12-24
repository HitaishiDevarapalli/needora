"use client";
import { useEffect, useState } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
export default function AdvertisePage() {
  const [records, setRecords] = useState<Array<Record<string, any>>>([]);
  const [businesses, setBusinesses] = useState<Array<{ id: string; name: string }>>([]);
  const [error, setError] = useState(''); const [notice, setNotice] = useState(''); const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', imageUrl: '', destinationUrl: '', businessId: '', targetCity: '', startDate: '', endDate: '' });
  const load = async () => {
    try {
      const responses = await Promise.all([fetch('/api/advertisements?mine=true', { cache: 'no-store' }), fetch('/api/account/data?resource=business', { cache: 'no-store' })]);
      const [campaigns, owned] = await Promise.all(responses.map(response => response.json()));
      if (!responses[0].ok || !responses[1].ok) throw new Error(campaigns.error || owned.error || 'Unable to load campaigns.');
      setRecords(campaigns.data); setBusinesses(owned.records); setError('');
    } catch (error) { setError(error instanceof Error ? error.message : 'Unable to load campaigns.'); }
  };
  useEffect(() => { void load(); }, []);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setNotice('');
    try { const response = await fetch('/api/advertisements', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) }); const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Unable to save campaign.'); setNotice('Campaign saved for review.'); await load(); }
    catch (error) { setError(error instanceof Error ? error.message : 'Unable to save campaign.'); } finally { setBusy(false); }
  };
  const remove = async (id: string) => {
    try { const response = await fetch('/api/advertisements', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) }); const data = await response.json(); if (!response.ok) throw new Error(data.error); await load(); }
    catch (error) { setError(error instanceof Error ? error.message : 'Unable to remove campaign.'); }
  };
  return <div className="min-h-screen bg-slate-50"><Header /><main className="mx-auto max-w-5xl px-4 py-10"><h1 className="text-3xl font-bold">Business campaigns</h1><p className="my-4 text-sm">Submit a campaign for your approved business. Campaigns appear publicly after administrator review.</p>
    {error && <p role="alert" className="my-4 text-blue-700">{error}</p>}{notice && <p role="status" className="my-4 text-blue-700">{notice}</p>}
    <form onSubmit={submit} className="grid gap-4 rounded-2xl border bg-white p-6 sm:grid-cols-2"><label>Business<select required value={form.businessId} onChange={event => setForm(previous => ({ ...previous, businessId: event.target.value }))} className="mt-1 block w-full rounded-xl border px-3 py-2"><option value="">Choose your business</option>{businesses.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
      {([['title','Title','text'],['description','Description','text'],['imageUrl','Image URL','url'],['destinationUrl','Destination link','text'],['targetCity','City','text'],['startDate','Start date','date'],['endDate','End date','date']] as const).map(([key,label,type]) => <label key={key}>{label}<input required type={type} value={form[key]} onChange={event => setForm(previous => ({ ...previous, [key]: event.target.value }))} className="mt-1 block w-full rounded-xl border px-3 py-2" /></label>)}<button disabled={busy} className="rounded-xl bg-[#0B7268] px-5 py-3 text-white hover:bg-[#095A54] disabled:opacity-50">{busy ? 'Saving…' : 'Submit for review'}</button></form>
    <div className="mt-8 space-y-4">{records.map(row => <article key={row.id} className="rounded-2xl border bg-white p-5"><h2 className="font-bold">{row.title}</h2><p className="my-2 text-sm">{row.status} · {row.targetCity}</p><button onClick={() => void remove(row.id)} className="text-sm text-blue-700 underline">Remove campaign</button></article>)}</div>
  </main><Footer /></div>;
}
