'use client';

import { reelFromPath, reelPath } from '@/lib/urls';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import PageHead from '@/components/ui/PageHead';
import ReelGrid from '@/components/reels/ReelGrid';
import ReelViewer from '@/components/reels/ReelViewer';
import { useSupabaseRealtimeSync } from '@/hooks/useSupabaseRealtimeSync';
import { Search, X } from 'lucide-react';
import { clearTaste, favourites, noteTaste, rankReels, readTaste, searchReels, topicName, topicsIn } from '@/lib/reelTaste';
import type { StoredVideo } from '@/lib/storage';
import { withHouseReels } from '@/lib/catalog/needoraReels';
import { OUR_CATEGORIES } from '@/lib/catalog/ourCategories';
import { sameCategory } from '@/lib/catalog/subcategories';

type Reel = StoredVideo & { reelType?: string };
const KINDS = [['all', 'All'], ...OUR_CATEGORIES.map((item) => [item.slug, item.name])];

export default function VideosPage() {
  const [reels, setReels] = useState<Reel[] | null>(null);
  const [error, setError] = useState('');
  const [kind, setKind] = useState('all');
  const [open, setOpen] = useState('');
  const [words, setWords] = useState('');
  const [likes, setLikes] = useState<string[]>([]);

  const load = useCallback(() => {
    fetch('/api/videos', { cache: 'no-store' }).then(async (response) => {
      const body = await response.json();
      if (!response.ok) throw new Error(body.error);
      const taste = readTaste();
      setLikes(favourites(taste));
      setReels(withHouseReels(body.previewMode ? [] : rankReels(body.data || [], taste)));
      setError('');
    }).catch(() => setError('Reels could not be loaded. Please refresh the page.'));
  }, []);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const type = params.get('category') || '';
    if (OUR_CATEGORIES.some((item) => item.slug === type)) setKind(type);
    setWords((params.get('q') || '').slice(0, 80));
    // /reels/fresh-biryani-9e745f65, or an older link with ?reel=
    setOpen(params.get('reel') || window.location.pathname.split('/')[2] || '');
    load();
  }, [load]);
  useSupabaseRealtimeSync({ channelName: 'needora-customer-reels', tables: ['product_reels', 'retailer_profiles'], onSync: load });

  // What someone looks for is remembered once they stop typing.
  useEffect(() => {
    if (words.trim().length < 2) return;
    const timer = setTimeout(() => noteTaste(topicsIn(words), 4), 1200);
    return () => clearTimeout(timer);
  }, [words]);

  const shown = useMemo(() => searchReels(reels || [], words).filter((reel) => kind === 'all' || sameCategory(kind, reel.category || '')), [kind, reels, words]);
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
        <form role="search" onSubmit={(event) => { event.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); }} className="mb-5 flex h-[52px] items-center gap-3 rounded-2xl border border-[#CFDDD8] bg-[#F5F8F6] px-4 focus-within:border-[#0B7268] focus-within:bg-white">
          <Search className="h-5 w-5 shrink-0 text-[#0B7268]" aria-hidden="true" />
          <input value={words} maxLength={80} enterKeyHint="search" onChange={(event) => setWords(event.target.value)} aria-label="Search reels" placeholder="Search reels: parlour, biryani, flexi" className="min-w-0 flex-1 bg-transparent text-base outline-none focus-visible:!outline-none" />
          {words && <button type="button" aria-label="Clear search" onClick={() => setWords('')} className="grid h-10 w-10 shrink-0 place-items-center rounded-full hover:bg-[#E3F1EC]"><X className="h-5 w-5" aria-hidden="true" /></button>}
        </form>
        <div className="mb-7 flex gap-7 overflow-x-auto border-b border-[#DAE5E1]" role="group" aria-label="Show">
          {KINDS.map(([id, label]) => (
            <button key={id} type="button" aria-pressed={kind === id} onClick={() => setKind(id)} className={`-mb-px min-h-12 shrink-0 border-b-2 text-base ${kind === id ? 'border-[#0B7268] font-semibold text-[#0B7268]' : 'border-transparent font-medium text-[#546C68] hover:text-[#0B7268]'}`}>{label}</button>
          ))}
        </div>
        {likes.length > 0 && !words && reels && reels.length > 0 && (
          <p className="mb-6 flex flex-wrap items-center gap-x-3 text-[15px] text-[#546C68]">
            You see more {likes.map(topicName).join(', ').replace(/, ([^,]*)$/, ' and $1')} first, from what you searched and watched.
            <button type="button" onClick={() => { clearTaste(); load(); }} className="min-h-11 font-semibold text-[#0B7268] hover:underline">Start fresh</button>
          </p>
        )}
        {error && <p role="alert" className="text-[#B42318]">{error}</p>}
        {!reels && !error && <p role="status" className="text-[#546C68]">Loading reels…</p>}
        {reels && !shown.length && <p className="py-10 text-[#546C68]">{words.trim() ? `No reels for “${words.trim()}” yet.` : 'No reels here yet.'}</p>}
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
