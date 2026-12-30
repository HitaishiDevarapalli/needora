'use client';

import { reelFromPath, reelPath } from '@/lib/urls';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import PageHead from '@/components/ui/PageHead';
import ReelGrid from '@/components/reels/ReelGrid';
import ReelViewer from '@/components/reels/ReelViewer';
import { useSupabaseRealtimeSync } from '@/hooks/useSupabaseRealtimeSync';
import type { StoredVideo } from '@/lib/storage';

type Reel = StoredVideo & { reelType?: string };
const KINDS = [['all', 'All'], ['product', 'Shops and products'], ['service', 'Services']] as const;

export default function VideosPage() {
  const [reels, setReels] = useState<Reel[] | null>(null);
  const [error, setError] = useState('');
  const [kind, setKind] = useState<(typeof KINDS)[number][0]>('all');
  const [open, setOpen] = useState('');

  const load = useCallback(() => {
    fetch('/api/videos', { cache: 'no-store' }).then(async (response) => {
      const body = await response.json();
      if (!response.ok) throw new Error(body.error);
      setReels(body.previewMode ? [] : body.data || []);
      setError('');
    }).catch(() => setError('Reels could not be loaded. Please refresh the page.'));
  }, []);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const type = params.get('type');
    if (type === 'product' || type === 'service') setKind(type);
    // /reels/fresh-biryani-9e745f65, or an older link with ?reel=
    setOpen(params.get('reel') || window.location.pathname.split('/')[2] || '');
    load();
  }, [load]);
  useSupabaseRealtimeSync({ channelName: 'needora-customer-reels', tables: ['product_reels', 'retailer_profiles'], onSync: load });

  const shown = useMemo(() => (reels || []).filter((reel) => kind === 'all' || (reel.reelType === 'service') === (kind === 'service')), [kind, reels]);
  const current = open ? reelFromPath(reels || [], open) : undefined;
  const watch = (id: string) => {
    setOpen(id);
    const reel = reels?.find((row) => row.id === id);
    if (reel) window.history.replaceState(null, '', reelPath(reel));
  };
  const close = useCallback(() => {
    setOpen('');
    window.history.replaceState(null, '', '/reels');
    // Likes and comments made while watching.
    load();
  }, [load]);

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#0C2422]">
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-9 sm:px-6 lg:px-8">
        <PageHead title="Reels" text="Short videos from shops and service providers near you." />
        <div className="mb-7 flex gap-7 overflow-x-auto border-b border-[#DAE5E1]" role="group" aria-label="Show">
          {KINDS.map(([id, label]) => (
            <button key={id} type="button" aria-pressed={kind === id} onClick={() => setKind(id)} className={`-mb-px min-h-12 shrink-0 border-b-2 text-base ${kind === id ? 'border-[#0B7268] font-semibold text-[#0B7268]' : 'border-transparent font-medium text-[#546C68] hover:text-[#0B7268]'}`}>{label}</button>
          ))}
        </div>
        {error && <p role="alert" className="text-[#B42318]">{error}</p>}
        {!reels && !error && <p role="status" className="text-[#546C68]">Loading reels…</p>}
        {reels && !shown.length && <p className="py-10 text-[#546C68]">No reels here yet.</p>}
        <ReelGrid reels={shown} onOpen={watch} />
      </main>
      <Footer />
      {/* A shared link opens its reel even when another tab is chosen. */}
      {current && reels && (
        <ReelViewer reels={shown.includes(current) ? shown : reels} startId={current.id} onClose={close} />
      )}
    </div>
  );
}
