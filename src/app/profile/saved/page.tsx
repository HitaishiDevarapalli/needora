'use client';

import { useState } from 'react';
import Link from 'next/link';
import SavedList, { type SavedRow } from '@/components/app/SavedList';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';
import { useAccountRecords } from '@/hooks/useAccountRecords';

const TABS = [['all', 'All'], ['product', 'Products'], ['service', 'Services'], ['reel', 'Reels']] as const;

/** Things to buy, book or watch. Shops are under Favourite businesses. */
export default function ProfileSavedPage() {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('all');
  const { records, error, loading, mutate } = useAccountRecords<SavedRow>('saved');
  const rows = records.filter((row) => tab === 'all' || row.entity_type === tab);
  return (
    <ProfileSubpageShell error={error} loading={loading} title="Saved items" subtitle="Products, services and reels you saved.">
      <div className="mb-6 flex gap-6 overflow-x-auto border-b border-[#DAE5E1]" role="group" aria-label="Show">
        {TABS.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)} className={`-mb-px min-h-12 shrink-0 border-b-2 text-base ${tab === id ? 'border-[#0B7268] font-semibold text-[#0B7268]' : 'border-transparent font-medium text-[#546C68] hover:text-[#0B7268]'}`}>{label}</button>
        ))}
      </div>
      {rows.length
        ? <SavedList rows={rows} onRemove={(id) => void mutate('DELETE', { id })} />
        : <p className="py-6 text-base text-[#546C68]">Nothing saved here yet. Tap the heart on a <Link href="/products" className="font-semibold text-[#0B7268] underline">product</Link> or <Link href="/services" className="font-semibold text-[#0B7268] underline">service</Link> to keep it.</p>}
    </ProfileSubpageShell>
  );
}
