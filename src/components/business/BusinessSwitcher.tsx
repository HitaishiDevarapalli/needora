'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Check, ChevronDown, Loader2, Plus } from 'lucide-react';
import type { BusinessSummary } from '@/lib/businessOffers';
import { openBusiness } from '@/lib/chooseBusiness';

const STATE = { open: '', waiting: 'Being checked', rejected: 'Needs a change', closed: 'Off' } as const;

/** Shows which business is open, and changes to another. */
export default function BusinessSwitcher({ businesses, current, align = 'left' }: { businesses: BusinessSummary[]; current: string; align?: 'left' | 'right' }) {
  const [open, setOpen] = useState(false);
  const [going, setGoing] = useState('');
  const [problem, setProblem] = useState('');
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => { if (!box.current?.contains(event.target as Node)) setOpen(false); };
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', key); };
  }, [open]);

  const mine = businesses.find((business) => business.id === current);
  const elsewhere = businesses.reduce((sum, business) => sum + (business.id === current ? 0 : business.waiting || 0), 0);

  const change = async (id: string) => {
    if (id === current) return setOpen(false);
    setGoing(id);
    setProblem('');
    // A full load, so nothing of the first business stays on the screen.
    if (await openBusiness(id).catch(() => false)) window.location.assign('/business');
    else { setGoing(''); setProblem('We couldn’t open it. Please try again.'); }
  };

  return (
    <div ref={box} className="relative min-w-0">
      <button type="button" aria-expanded={open} aria-label={`${mine?.name || 'Your business'}. Change business`} onClick={() => setOpen(!open)}
        className="flex min-h-11 w-full min-w-0 items-center gap-2 rounded-xl border border-[#CFDDD8] bg-white px-3 text-left text-[15px] font-bold hover:border-[#0B7268]">
        <span className="min-w-0 flex-1 truncate">{mine?.name || 'Your business'}</span>
        {elsewhere > 0 && <span className="rounded-full bg-[#0B7268] px-2 py-0.5 text-xs text-white" title="New in your other businesses">{elsewhere}</span>}
        <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className={`absolute top-full z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-[#DAE5E1] bg-white p-2 text-[#0C2422] shadow-xl ${align === 'right' ? 'right-0' : 'left-0'}`}>
          <ul className="max-h-[50dvh] overflow-y-auto">
            {businesses.map((business) => (
              <li key={business.id}>
                <button type="button" disabled={Boolean(going)} aria-current={business.id === current || undefined} onClick={() => void change(business.id)}
                  className="flex min-h-14 w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-[#F5F8F6]">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{business.name}</span>
                    <span className="block truncate text-sm text-[#546C68]">{[business.city, business.state && STATE[business.state]].filter(Boolean).join(' · ')}</span>
                  </span>
                  {going === business.id ? <Loader2 className="h-5 w-5 animate-spin text-[#0B7268]" />
                    : business.id === current ? <Check className="h-5 w-5 text-[#0B7268]" />
                      : !!business.waiting && <span className="rounded-full bg-[#0B7268] px-2 py-0.5 text-xs font-bold text-white">{business.waiting} new</span>}
                </button>
              </li>
            ))}
          </ul>
          {problem && <p role="alert" className="px-3 py-2 text-sm font-semibold text-[#B42318]">{problem}</p>}
          <Link href="/sell?new=1" className="mt-1 flex min-h-12 items-center gap-2 rounded-xl border-t border-[#DAE5E1] px-3 font-semibold text-[#0B7268] hover:bg-[#F5F8F6]"><Plus className="h-5 w-5" /> Add another business</Link>
        </div>
      )}
    </div>
  );
}
