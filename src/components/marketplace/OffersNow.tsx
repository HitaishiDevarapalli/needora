'use client';

import ListingCard from './ListingCard';
import { useMarketplace } from './useMarketplace';
import { Button, Loading } from '../ui/Controls';
import { percentOff } from '@/lib/offer';

/** Everything a shop or service partner has marked down, the biggest saving first. */
export default function OffersNow() {
  const market = useMarketplace();
  const best = (rows: Record<string, any>[], price: string) => rows
    .map((item) => ({ item, off: percentOff(item[price], item.originalPrice) }))
    .filter((row) => row.off > 0 && row.item.availabilityStatus !== 'out_of_stock')
    .sort((a, b) => b.off - a.off)
    .map((row) => row.item);
  const products = best(market.data.products, 'price');
  const services = best(market.data.services, 'priceRange');
  if (market.error) return <p role="alert" className="flex flex-wrap items-center gap-3 text-[#546C68]">{market.error} <Button tone="soft" onClick={() => void market.refresh()}>Try again</Button></p>;
  if (market.loading && !products.length && !services.length) return <Loading>Finding offers…</Loading>;
  if (!products.length && !services.length) return <p className="text-[#546C68]">No shop has an item on offer right now.</p>;
  return (
    <div className="space-y-12">
      {([['products', 'Products on offer', products], ['services', 'Services on offer', services]] as const).map(([kind, title, items]) => items.length > 0 && (
        <section key={kind}>
          <h2 className="mb-4 text-xl font-bold text-[#0C2422]">{title}</h2>
          <div className="shelf-grid">{items.map((item) => <ListingCard key={item.id} kind={kind} item={item} />)}</div>
        </section>
      ))}
    </div>
  );
}
