'use client';

import { TOP_PRICE } from '@/lib/topPrice';
import { useState } from 'react';
import { Package, Plus, Wrench, X } from 'lucide-react';
import { SERVICE_CATEGORIES, SHOP_CATEGORIES } from '@/lib/catalog/taxonomy';
import type { OfferKind, Offers } from '@/lib/businessOffers';

const KINDS: { kind: OfferKind; icon: typeof Package; title: string; about: string; off: string }[] = [
  { kind: 'products', icon: Package, title: 'I sell products', about: 'Orders, products and stock.', off: 'Your products will be hidden from customers. Nothing is deleted, and you can turn this on again any time.' },
  { kind: 'services', icon: Wrench, title: 'I offer services', about: 'Bookings, services and working hours.', off: 'Your services will be hidden from customers. Nothing is deleted, and you can turn this on again any time.' },
];
const STATE_TEXT = { none: 'Off', on: 'On', off: 'Off', waiting: 'Our team is checking', rejected: 'Needs a change', suspended: 'Suspended' };
const FIELD = 'mt-2 block min-h-12 w-full rounded-xl border border-[#CFDDD8] bg-white px-3 font-normal';
const EMPTY = { name: '', price: '' };

/** Products, services or both. The dashboard and the public page follow this. */
export default function OfferSettings({ offers, onChanged }: { offers: Offers; onChanged: (message: string) => void }) {
  const [asking, setAsking] = useState<OfferKind | null>(null);
  const [category, setCategory] = useState('');
  const [items, setItems] = useState([EMPTY]);
  const edit = (index: number, change: Partial<typeof EMPTY>) => setItems(items.map((item, other) => (other === index ? { ...item, ...change } : item)));
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  const save = async (kind: OfferKind, on: boolean) => {
    setBusy(true);
    setProblem('');
    try {
      const response = await fetch('/api/business/offer', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, on, ...(category ? { category } : {}), ...(on && asking === kind ? { items: items.map((item) => ({ name: item.name, price: Number(item.price) })) } : {}) }),
      });
      const body = await response.json();
      // Turned off earlier, and nothing is listed in it now.
      if (body.listFirst) { setItems([EMPTY]); setCategory(offers[kind].category || ''); setAsking(kind); return; }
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
                    onClick={() => { setProblem(''); setCategory(''); setItems([EMPTY]); if (state === 'off') void save(kind, true); else setAsking(asking === kind ? null : kind); }}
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
                  <p className="text-lg font-bold">List your {kind} first</p>
                  <p className="mt-1 text-[15px] text-[#546C68]">Add at least one, so customers find something here.</p>
                  <label className="mt-4 block font-semibold">{kind === 'products' ? 'What do you mainly sell?' : 'What do you mainly do?'}
                    <select required value={category} onChange={(event) => setCategory(event.target.value)} className={`${FIELD} sm:max-w-sm`}>
                      <option value="" disabled>Choose one</option>
                      {[...new Set([...(category ? [category] : []), ...(kind === 'products' ? SHOP_CATEGORIES : SERVICE_CATEGORIES).map((item) => item.name)])].map((name) => <option key={name}>{name}</option>)}
                    </select>
                  </label>
                  {items.map((item, index) => (
                    <div key={index} className="mt-4 flex items-end gap-2 sm:max-w-xl">
                      <label className="min-w-0 flex-1 font-semibold">{kind === 'products' ? 'Product' : 'Service'} {items.length > 1 && index + 1}
                        <input required minLength={2} maxLength={150} value={item.name} onChange={(event) => edit(index, { name: event.target.value })} placeholder={kind === 'products' ? 'For example, Rice 1 kg' : 'For example, Haircut'} className={FIELD} />
                      </label>
                      <label className="w-28 shrink-0 font-semibold sm:w-36">{kind === 'products' ? 'Price ₹' : 'Price from ₹'}
                        <input required type="number" inputMode="decimal" min={1} max={TOP_PRICE} step="any" value={item.price} onChange={(event) => edit(index, { price: event.target.value })} className={FIELD} />
                      </label>
                      {items.length > 1 && <button type="button" aria-label={`Remove ${item.name || `row ${index + 1}`}`} onClick={() => setItems(items.filter((_, other) => other !== index))} className="grid h-12 w-10 shrink-0 place-items-center rounded-xl text-[#546C68] hover:text-[#B42318]"><X className="h-5 w-5" /></button>}
                    </div>
                  ))}
                  {items.length < 10 && <button type="button" onClick={() => setItems([...items, EMPTY])} className="mt-2 inline-flex min-h-11 items-center gap-1.5 font-semibold text-[#0B7268] hover:underline"><Plus className="h-5 w-5" /> Add one more</button>}
                  <p className="mt-2 text-[15px] text-[#546C68]">{state === 'off' ? 'Customers will see these as soon as you turn this on.' : 'We’ll use your saved name, address and document. Our team checks it before customers see it.'}</p>
                  <div className="mt-3 flex flex-wrap gap-3">
                    <button disabled={busy} className="min-h-11 rounded-xl bg-[#0B7268] px-5 font-semibold text-white hover:bg-[#095A54] disabled:opacity-60">{busy ? 'Saving…' : 'List and turn on'}</button>
                    <button type="button" onClick={() => setAsking(null)} className="min-h-11 rounded-xl border border-[#CFDDD8] bg-white px-5 font-semibold">Cancel</button>
                  </div>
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
