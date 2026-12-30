'use client';

import { useCallback, useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import GoldBadge from '@/components/GoldBadge';
import { loadCheckout, type GatewayConstructor } from '@/components/PayOrdersButton';

interface Gold { businesses: { name: string; given: boolean; until: string | null; open: boolean }[]; price: number; onSale: boolean; test: boolean }
const day = (value: string) => new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

/** Buy or renew the gold badge for the open business. */
export default function GoldPlan({ onChanged }: { onChanged: () => void }) {
  const [gold, setGold] = useState<Gold | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const response = await fetch('/api/business/gold', { cache: 'no-store' }).catch(() => null);
    const body = await response?.json().catch(() => null);
    if (response?.ok) setGold(body); else setError(body?.error || 'We couldn’t load this. Please try again.');
  }, []);
  useEffect(() => { void load(); }, [load]);

  const send = async (body: object) => {
    const response = await fetch('/api/business/gold', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = await response.json().catch(() => null);
    if (!response.ok) throw new Error(data?.error || 'We couldn’t finish the payment. Please try again.');
    return data;
  };
  const buy = async () => {
    setBusy(true); setError(''); setNotice('');
    try {
      const [payment] = await Promise.all([send({ action: 'start' }), loadCheckout()]);
      const Checkout = (window as unknown as { Razorpay: GatewayConstructor }).Razorpay;
      new Checkout({
        key: payment.keyId, order_id: payment.orderId, amount: payment.amount, currency: 'INR', name: 'Needora', description: 'Gold badge for one month',
        prefill: payment.prefill, theme: { color: '#0B7268' },
        modal: { ondismiss: () => setBusy(false) },
        handler: async (result: Record<string, string>) => {
          try {
            const done = await send({ action: 'confirm', razorpay_order_id: result.razorpay_order_id, razorpay_payment_id: result.razorpay_payment_id, razorpay_signature: result.razorpay_signature });
            setNotice(`Payment received. Your gold badge is on until ${day(done.until)}.`);
            await load();
            onChanged();
          } catch (problem) { setError(problem instanceof Error ? problem.message : 'We couldn’t confirm the payment.'); }
          setBusy(false);
        },
      }).open();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'We couldn’t start the payment.');
      setBusy(false);
    }
  };

  const mine = gold?.businesses.find((business) => business.open);
  const has = Boolean(mine?.given || mine?.until);
  return (
    <section className="max-w-2xl">
      <h2 className="mb-1 text-2xl font-bold">Gold badge</h2>
      <p className="mb-5 text-[#546C68]">Customers see it next to your name on your page, your listings and your jobs.</p>
      {error && <p role="alert" className="mb-4 rounded-xl bg-[#FDECEA] p-4 font-semibold text-[#B42318]">{error}</p>}
      {notice && <p role="status" className="mb-4 rounded-xl bg-[#E3F1EC] p-4 font-semibold text-[#0A3B39]">{notice}</p>}
      {!gold ? !error && <p role="status" className="text-[#546C68]">Loading…</p> : (
        <div className="rounded-2xl border border-[#DAE5E1] p-5 sm:p-6">
          <p className="flex flex-wrap items-center gap-2 text-lg font-bold">{mine?.name || 'Your business'} <GoldBadge className={has ? '' : 'opacity-60 grayscale'} /></p>
          <p className="mt-1 text-[#546C68]">
            {mine?.until ? `Your badge is on until ${day(mine.until)}.` : mine?.given ? 'Needora gave you this badge. You don’t need to pay for it.' : 'You don’t have the badge yet.'}
          </p>
          {(!mine?.given || mine.until) && (gold.onSale ? (
            <>
              <p className="mt-5"><strong className="text-3xl">₹{gold.price.toLocaleString('en-IN')}</strong> <span className="text-[#546C68]">for one month</span></p>
              <ul className="mt-3 grid gap-2">
                {['Your badge starts as soon as you pay.', 'No automatic payments. You choose when to renew.', mine?.until ? 'Renewing now adds one more month.' : 'It ends after a month if you don’t renew.'].map((line) => (
                  <li key={line} className="flex items-start gap-2"><Check className="mt-0.5 h-5 w-5 shrink-0 text-[#0B7268]" aria-hidden="true" /> {line}</li>
                ))}
              </ul>
              {gold.test && <p className="mt-4 rounded-xl bg-[#F5F8F6] p-3 text-sm">Test mode: no real money is taken.</p>}
              <button type="button" disabled={busy} onClick={() => void buy()} className="mt-5 min-h-12 w-full rounded-xl bg-[#0B7268] px-6 font-semibold text-white hover:bg-[#095A54] disabled:opacity-50 sm:w-auto">
                {busy ? 'Opening payment…' : mine?.until ? `Renew for ₹${gold.price.toLocaleString('en-IN')}` : `Get gold for ₹${gold.price.toLocaleString('en-IN')}`}
              </button>
            </>
          ) : <p className="mt-4 rounded-xl bg-[#F5F8F6] p-4">{mine?.until ? 'Renewals are closed for now.' : 'The gold badge isn’t on sale yet. Please check again soon.'}</p>)}
        </div>
      )}
    </section>
  );
}

/** Shown on the dashboard in the last days of a paid month. */
export function GoldReminder({ onOpen }: { onOpen: () => void }) {
  const [until, setUntil] = useState('');
  useEffect(() => {
    let live = true;
    void fetch('/api/business/gold', { cache: 'no-store' }).then((response) => (response.ok ? response.json() : null)).then((body: Gold | null) => {
      const mine = body?.businesses.find((business) => business.open);
      if (live && body?.onSale && mine?.until && !mine.given && Date.parse(mine.until) - Date.now() < 5 * 86400000) setUntil(mine.until);
    }).catch(() => null);
    return () => { live = false; };
  }, []);
  if (!until) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F5F8F6] p-4">
      <p><GoldBadge className="mr-2" /> Your badge ends on {day(until)}.</p>
      <button type="button" onClick={onOpen} className="min-h-11 rounded-xl border border-[#CFDDD8] bg-white px-4 font-semibold hover:border-[#0B7268]">Renew</button>
    </div>
  );
}
