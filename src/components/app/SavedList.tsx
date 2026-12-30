'use client';

import Link from 'next/link';
import { Heart } from 'lucide-react';

export interface SavedRow { id: string; entity_type: string; title: string; subtitle: string; href: string; image?: string | null; price?: number | null }

/** Saved things as plain rows: photo, name, price and a heart that removes it. */
export default function SavedList({ rows, onRemove }: { rows: SavedRow[]; onRemove: (id: string) => void }) {
  return (
    <ul className="divide-y divide-[#E6EEEB] border-y border-[#E6EEEB]">
      {rows.map((row) => (
        <li key={row.id} className="flex items-center gap-4 py-4">
          <Link href={row.href} className="flex min-w-0 flex-1 items-center gap-4">
            {row.image
              ? <img src={row.image} alt="" loading="lazy" className="h-[72px] w-[72px] shrink-0 rounded-xl object-cover" />
              : <span aria-hidden="true" className="grid h-[72px] w-[72px] shrink-0 place-items-center rounded-xl bg-[#E3F1EC] text-xl font-bold text-[#0B7268]">{row.title.slice(0, 1).toUpperCase()}</span>}
            <span className="min-w-0">
              <span className="block text-base font-semibold text-[#0C2422] [overflow-wrap:anywhere]">{row.title}</span>
              {row.subtitle && <span className="mt-0.5 block text-[15px] text-[#546C68]">{row.subtitle}</span>}
              {Number(row.price) > 0 && <span className="mt-0.5 block text-[15px] font-semibold text-[#0C2422]">₹{Number(row.price).toLocaleString('en-IN')}</span>}
            </span>
          </Link>
          <button type="button" onClick={() => onRemove(row.id)} aria-label={`Remove ${row.title}`} title="Remove" className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-[#0B7268] hover:bg-[#E3F1EC]"><Heart size={22} fill="currentColor" aria-hidden="true" /></button>
        </li>
      ))}
    </ul>
  );
}
