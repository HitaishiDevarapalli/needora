'use client';

import Link from 'next/link';
import SavedList, { type SavedRow } from '@/components/app/SavedList';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';
import { useAccountRecords } from '@/hooks/useAccountRecords';

/** Shops and service providers. Products and services are under Saved items. */
export default function ProfileFavouritesPage() {
  const { records, error, loading, mutate } = useAccountRecords<SavedRow>('favourites');
  return (
    <ProfileSubpageShell error={error} loading={loading} title="Favourite businesses" subtitle="Shops and service providers you saved.">
      {records.length
        ? <SavedList rows={records} onRemove={(id) => void mutate('DELETE', { id })} />
        : <p className="py-6 text-base text-[#546C68]">No favourite businesses yet. Open a <Link href="/shops" className="font-semibold text-[#0B7268] underline">shop</Link> and tap the heart to keep it here.</p>}
    </ProfileSubpageShell>
  );
}
