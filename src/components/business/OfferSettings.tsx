'use client';

import { useState } from 'react';
import { Package, Wrench } from 'lucide-react';
import { SERVICE_CATEGORIES, SHOP_CATEGORIES } from '@/lib/catalog/taxonomy';
import type { OfferKind, Offers } from '@/lib/businessOffers';

const KINDS: { kind: OfferKind; icon: typeof Package; title: string; about: string; off: string }[] = [
  { kind: 'products', icon: Package, title: 'I sell products', about: 'Orders, products and stock.', off: 'Your products will be hidden from customers. Nothing is deleted, and you can turn this on again any time.' },
  { kind: 'services', icon: Wrench, title: 'I offer services', about: 'Bookings, services and working hours.', off: 'Your services will be hidden from customers. Nothing is deleted, and you can turn this on again any time.' },
];
const STATE_TEXT = { none: 'Off', on: 'On', off: 'Off', waiting: 'Our team is checking', rejected: 'Needs a change', suspended: 'Suspended' };

/** Products, services or both. The dashboard and the public page follow this. */
export default function OfferSettings({ offers, onChanged }: { offers: Offers; onChanged: (message: string) => void }) {
  const [asking, setAsking] = useState<OfferKind | null>(null);
  const [category, setCategory] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  const save = async (kind: OfferKind, on: boolean) => {
    setBusy(true);
    setProblem('');
    try {
      const response = await fetch('/api/business/offer', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, on, ...(category ? { category } : {}) }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error);
      setAsking(null);
      setCategory('');
      onChanged(body.message);
    } catch (error) {
      setProblem(error instanceof Error && error.message ? error.message : 'We couldn’t save that. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section>
      <h2 className="text-2xl font-bold tracking-tight">What do you offer?</h2>
      <p className="mt-1 text-[#546C68]">Your dashboard shows only what you turn on. Choose one, or both.</p>
      <ul className="mt-5 divide-y divide-[#DAE5E1] rounded-2xl border border-[#DAE5E1]">
        {KINDS.map(({ kind, icon: Icon, title, about, off }) => {
          const { state } = offers[kind];
          const on = state === 'on';
          const canSwitch = ['on', 'off', 'none'].includes(state);
          return (
            <li key={kind} className="p-4 sm:p-6">
              <div className="flex items-center gap-4">
                <Icon className="h-6 w-6 shrink-0 text-[#0B7268]" strokeWidth={1.7} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p id={`offer-${kind}`} className="text-lg font-semibold">{title}</p>
                  <p className="text-[15px] text-[#546C68]">{about}</p>
                </div>
                <span className="text-sm font-semibold text-[#546C68]">{STATE_TEXT[state]}</span>
                {canSwitch && (
                  <button type="button" role="switch" aria-checked={on} aria-labelledby={`offer-${kind}`} disabled={busy}
                    onClick={() => { setProblem(''); setCategory(''); if (state === 'off') void save(kind, true); else setAsking(asking === kind ? null : kind); }}
                    className="grid h-11 w-14 shrink-0 place-items-center rounded-full disabled:opacity-60">
                    <span className={`relative h-7 w-12 rounded-full transition-colors ${on ? 'bg-[#0B7268]' : 'bg-[#B9CBC5]'}`}>
                      <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${on ? 'left-6' : 'left-1'}`} />
                    </span>
                  </button>
                )}
              </div>
              {asking === kind && (on ? (
                <div className="mt-4 rounded-xl bg-[#F5F8F6] p-4">
                  <p className="text-[15px]">{off}</p>
                  <div className="mt-3 flex flex-wrap gap-3">
                    <button type="button" disabled={busy} onClick={() => void save(kind, false)} className="min-h-11 rounded-xl bg-[#B42318] px-5 font-semibold text-white disabled:opacity-60">Hide my {kind}</button>
                    <button type="button" onClick={() => setAsking(null)} className="min-h-11 rounded-xl border border-[#CFDDD8] bg-white px-5 font-semibold">Keep them on</button>
                  </div>
                </div>
              ) : (
                <form className="mt-4 rounded-xl bg-[#F5F8F6] p-4" onSubmit={(event) => { event.preventDefault(); void save(kind, true); }}>
                  <label className="block font-semibold">{kind === 'products' ? 'What do you mainly sell?' : 'What do you mainly do?'}
                    <select required value={category} onChange={(event) => setCategory(event.target.value)} className="mt-2 block min-h-12 w-full rounded-xl border border-[#CFDDD8] bg-white px-3 font-normal sm:max-w-sm">
                      <option value="" disabled>Choose one</option>
                      {(kind === 'products' ? SHOP_CATEGORIES : SERVICE_CATEGORIES).map((item) => <option key={item.id}>{item.name}</option>)}
                    </select>
                  </label>
                  <p className="mt-3 text-[15px] text-[#546C68]">We’ll use your saved name, address and document. Our team checks it before customers see it.</p>
                  <button disabled={busy} className="mt-3 min-h-11 rounded-xl bg-[#0B7268] px-5 font-semibold text-white hover:bg-[#095A54] disabled:opacity-60">{busy ? 'Sending…' : 'Turn on'}</button>
                </form>
              ))}
            </li>
          );
        })}
      </ul>
      {problem && <p role="alert" className="mt-4 rounded-xl bg-[#FEF3F2] p-4 text-[#B42318]">{problem}</p>}
    </section>
  );
}
