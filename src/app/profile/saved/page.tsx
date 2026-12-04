'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Trash2, ArrowUpRight } from 'lucide-react';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';

interface SavedRow {
  id: string;
  entity_type: 'product' | 'service' | 'reel';
  title: string;
  subtitle: string;
  href: string;
}

const INITIAL_SAVED: SavedRow[] = [
  { id: 'sv-1', entity_type: 'product', title: 'Daikin 1.5T 5-Star Inverter Split AC', subtitle: 'Vijay Digitals · Vijayawada · ₹39,490', href: '/products' },
  { id: 'sv-2', entity_type: 'service', title: 'Split AC Gas Refill & Cooling Service', subtitle: 'Sai CoolTech · Hyderabad · Starts ₹499', href: '/services' },
  { id: 'sv-3', entity_type: 'reel', title: '4K QLED TV Live Store Demo (10s Reel)', subtitle: 'Vijay Digitals · Benz Circle', href: '/videos' },
];

export default function ProfileSavedPage() {
  const [tab, setTab] = useState<'all' | 'product' | 'service' | 'reel'>('all');
  const [items, setItems] = useState<SavedRow[]>(INITIAL_SAVED);

  const visible = items.filter((i) => tab === 'all' || i.entity_type === tab);

  return (
    <ProfileSubpageShell
      title="Saved Items"
      subtitle="Manage saved products, services, and 9:16 merchant reels from saved_list."
    >
      <div className="flex flex-wrap gap-2 mb-5">
        {(['all', 'product', 'service', 'reel'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-bold capitalize transition ${
              tab === t ? 'bg-navy-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
          No saved items in this category yet.
        </p>
      ) : (
        <div className="space-y-3">
          {visible.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between rounded-xl border border-slate-200 p-4"
            >
              <div>
                <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-navy-900">
                  {item.entity_type}
                </span>
                <p className="mt-1 font-bold text-navy-900">{item.title}</p>
                <p className="text-xs text-slate-500">{item.subtitle}</p>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href={item.href}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-navy-900 hover:bg-slate-50"
                >
                  Open <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
                  className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </ProfileSubpageShell>
  );
}
