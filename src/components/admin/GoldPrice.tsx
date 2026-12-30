'use client';

import { useCallback, useEffect, useState } from 'react';
import GoldBadge from '@/components/GoldBadge';
import type { Say } from '@/components/admin/AdminRecords';
import { Button, INPUT, Panel } from '@/components/admin/kit';

type Offer = { price: number; onSale: boolean; configured: boolean; test: boolean };

/** What the gold badge costs, and whether businesses can buy it. */
export default function GoldPrice({ say }: { say: Say }) {
  const [offer, setOffer] = useState<Offer | null>(null);
  const [price, setPrice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const response = await fetch('/api/admin/gold', { cache: 'no-store' }).catch(() => null);
    const body = await response?.json().catch(() => null);
    if (response?.ok) { setOffer(body); setPrice(String(body.price || '')); setError(''); } else setError(body?.error || 'We couldn’t load the gold badge price.');
  }, []);
  useEffect(() => { void load(); }, [load]);
  const save = async (onSale: boolean) => {
    setBusy(true);
    const response = await fetch('/api/admin/gold', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ price: Number(price), onSale }) }).catch(() => null);
    const body = await response?.json().catch(() => null);
    if (response?.ok) { say(onSale === offer?.onSale ? 'Price saved.' : onSale ? 'Businesses can buy the gold badge now.' : 'The gold badge is no longer on sale.'); await load(); } else say(body?.error || 'We couldn’t save that. Try again.', true);
    setBusy(false);
  };
  return (
    <div className="mb-6">
      <Panel title="Gold badge" note="A business pays for one month, and customers see the badge next to its name. It ends by itself if they don’t pay again.">
        {error ? <p role="alert" className="flex items-center gap-3 p-5 text-sm font-semibold text-[#B42318]">{error}<Button onClick={() => void load()}>Try again</Button></p> : !offer ? <p className="p-5 text-sm text-[#546C68]">Loading…</p> : (
          <form className="space-y-4 p-5" onSubmit={(event) => { event.preventDefault(); void save(offer.onSale); }}>
            <p className="flex flex-wrap items-center gap-2 text-sm"><GoldBadge /> {offer.onSale ? 'On sale. Businesses can buy it in their dashboard.' : 'Not on sale. Only you can give it, from a shop’s or partner’s page.'}</p>
            {offer.test && <p className="rounded-lg bg-[#F5F8F6] px-4 py-3 text-sm"><strong>Razorpay is in test mode.</strong> A business could get the badge with a test card, without real money. Add your live Razorpay keys before you put it on sale.</p>}
            {!offer.configured && <p className="rounded-lg bg-[#F5F8F6] px-4 py-3 text-sm">Razorpay isn’t connected, so nobody can pay yet.</p>}
            <div className="flex flex-wrap items-end gap-3">
              <label><span className="mb-1.5 block text-sm font-semibold text-[#0C2422]">Price for one month (₹)</span><input required type="number" min="1" max="100000" step="1" value={price} onChange={(event) => setPrice(event.target.value)} className={INPUT} /></label>
              <Button type="submit" busy={busy}>Save price</Button>
              <Button tone={offer.onSale ? 'danger' : 'primary'} disabled={busy || !(Number(price) >= 1)} onClick={() => void save(!offer.onSale)}>{offer.onSale ? 'Stop selling' : 'Put on sale'}</Button>
            </div>
          </form>
        )}
      </Panel>
    </div>
  );
}
