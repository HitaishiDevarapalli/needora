'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Play,
  Heart,
  Share2,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  X,
  Check,
  Store,
} from 'lucide-react';
import { LocalReelItem, LocalReelType } from '@/data/futuristicCatalog';

type ReelTab = 'All' | 'Shop Reels' | 'Product Reels' | 'Service Reels';

const REEL_TABS: ReelTab[] = ['All', 'Shop Reels', 'Product Reels', 'Service Reels'];

export default function VideoReelsSection() {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState<ReelTab>('All');
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [sharedId, setSharedId] = useState<string | null>(null);
  const [selectedReel, setSelectedReel] = useState<LocalReelItem | null>(null);
  const [liveReels, setLiveReels] = useState<LocalReelItem[]>([]);

  useEffect(() => {
    fetch('/api/videos', { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => {
        if (Array.isArray(json.data)) {
          setLiveReels(
            json.data.map((r: any) => ({
              id: r.id,
              type:
                r.reelType === 'product'
                  ? 'Product'
                  : r.reelType === 'service'
                  ? 'Service'
                  : 'Shop',
              badgeLabel: `${(r.reelType || 'shop').toUpperCase()} REEL`,
              badgeBg: 'bg-navy-900 text-white',
              title: r.caption,
              businessName: r.merchantName || 'Verified Store',
              subjectName: r.caption,
              city: 'Local',
              views: `${r.views || 0} views`,
              likes: r.likes?.length || 0,
              duration: '0:30',
              thumbnail:
                r.thumbnailUrl ||
                'https://images.unsplash.com/photo-1567401893414-76b7b1e5a7a5?w=600&auto=format&fit=crop&q=80',
              description: r.caption,
            }))
          );
        }
      })
      .catch(() => {});
  }, []);

  const pool = liveReels;
  const tabToType: Record<Exclude<ReelTab, 'All'>, LocalReelType> = {
    'Shop Reels': 'Shop',
    'Product Reels': 'Product',
    'Service Reels': 'Service',
  };

  const displayedReels =
    activeTab === 'All' ? pool : pool.filter((r) => r.type === tabToType[activeTab]);

  const scrollStrip = (dir: 'left' | 'right') => {
    if (!scrollContainerRef.current) return;
    const offset = dir === 'left' ? -280 : 280;
    scrollContainerRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  const [error, setError] = useState('');
  const toggleLike = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    try {
      const response = await fetch('/api/posts/' + id + '/like', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Unable to like reel.');
      setLikedIds(previous => ({ ...previous, [id]: data.liked }));
      setLiveReels(previous => previous.map(reel => reel.id === id ? { ...reel, likes: Math.max(0, reel.likes + (data.liked ? 1 : -1)) } : reel));
    } catch (error) { setError(error instanceof Error ? error.message : 'Unable to like reel.'); }
  };
  const toggleSave = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    try {
      const value = !savedIds[id];
      const response = await fetch('/api/account/saved', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'save', entityType: 'reel', entityId: id, value }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Unable to save reel.');
      setSavedIds(previous => ({ ...previous, [id]: value }));
    } catch (error) { setError(error instanceof Error ? error.message : 'Unable to save reel.'); }
  };

  const handleShare = (e: React.MouseEvent, reel: LocalReelItem) => {
    e.stopPropagation();
    if (navigator.clipboard) {
      navigator.clipboard.writeText(`${window.location.origin}/videos#${reel.id}`).catch(() => {});
    }
    setSharedId(reel.id);
    setTimeout(() => setSharedId(null), 1800);
  };

  return (
    <section id="local-reels" className="py-10 sm:py-12 bg-white overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {error && <p role="alert" className="mb-4 text-red-700">{error}</p>}
        {/* Top Row matching Reference */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold text-brand-500 mb-1">
              <span className="w-5 h-[2px] bg-brand-500 rounded-full" />
              <span>Local Reels</span>
            </div>
            <h2 className="font-display text-2xl sm:text-[26px] font-bold text-navy-900 tracking-tight">
              Watch. Discover. Connect.
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Explore trending shops, products and services near you.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {REEL_TABS.map((tab) => {
              const isActive = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-navy-900 text-white shadow-sm'
                      : 'bg-slate-100 hover:bg-brand-50 text-navy-800'
                  }`}
                >
                  {tab === 'All' ? 'All Reels' : tab}
                </button>
              );
            })}

            <Link
              href="/videos"
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-navy-900 hover:text-brand-600 transition-colors ml-1 group"
            >
              <span>View All</span>
              <ArrowRight className="w-4 h-4 text-brand-500 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>

        {/* Horizontal 5-Card Reel Strip matching Reference */}
        <div className="relative flex items-center gap-3">
          <button
            type="button"
            onClick={() => scrollStrip('left')}
            aria-label="Scroll reels left"
            className="hidden sm:flex shrink-0 w-9 h-9 rounded-full bg-white shadow-md border border-slate-100 items-center justify-center text-navy-900 hover:bg-brand-500 hover:text-white transition-all cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div
            ref={scrollContainerRef}
            className="flex-1 flex gap-4 overflow-x-auto no-scrollbar snap-x snap-mandatory py-1"
          >
            {displayedReels.map((reel) => {
              const isLiked = !!likedIds[reel.id];
              const isSaved = !!savedIds[reel.id];
              const wasShared = sharedId === reel.id;
              const shortViews = reel.views.replace(' views', '');

              return (
                <div
                  key={reel.id}
                  onClick={() => { window.location.href = '/videos?reel=' + reel.id; }}
                  className="snap-start shrink-0 w-[200px] sm:w-[215px] h-[136px] relative rounded-xl overflow-hidden bg-navy-900 shadow-xs hover:shadow-card transition-all cursor-pointer group"
                >
                  <img
                    src={reel.thumbnail}
                    alt={reel.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />

                  <div className="absolute inset-0 bg-gradient-to-t from-navy-950/85 via-black/15 to-black/20" />

                  {/* Top-Left Frosted Play Badge matching Reference */}
                  <div className="absolute top-2.5 left-2.5 w-7 h-7 rounded-full bg-white/30 backdrop-blur-md border border-white/60 flex items-center justify-center text-white group-hover:bg-brand-500 transition-colors">
                    <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                  </div>

                  {/* Top-Right Compact Action Icons */}
                  <div className="absolute top-2.5 right-2.5 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={(e) => toggleSave(e, reel.id)}
                      aria-label="Save reel"
                      className={`w-6 h-6 rounded-full flex items-center justify-center cursor-pointer ${
                        isSaved ? 'bg-brand-500 text-white' : 'bg-white/90 text-navy-900'
                      }`}
                    >
                      <Bookmark className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleShare(e, reel)}
                      aria-label="Share reel"
                      className="w-6 h-6 rounded-full bg-white/90 text-navy-900 flex items-center justify-center cursor-pointer"
                    >
                      {wasShared ? <Check className="w-3 h-3 text-emerald-600" /> : <Share2 className="w-3 h-3" />}
                    </button>
                  </div>

                  {/* Bottom Metrics & Title matching Reference */}
                  <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-white">
                    <button
                      type="button"
                      onClick={(e) => toggleLike(e, reel.id)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold cursor-pointer"
                    >
                      <Heart
                        className={`w-3.5 h-3.5 ${
                          isLiked ? 'fill-rose-500 text-rose-500' : 'text-white fill-white/85'
                        }`}
                      />
                      <span>{shortViews}</span>
                    </button>
                    <span className="text-[10px] font-medium text-white/85 truncate max-w-[95px]">
                      {reel.type}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => scrollStrip('right')}
            aria-label="Scroll reels right"
            className="hidden sm:flex shrink-0 w-9 h-9 rounded-full bg-white shadow-md border border-slate-100 items-center justify-center text-navy-900 hover:bg-brand-500 hover:text-white transition-all cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Interactive Reel Player Modal */}
      {selectedReel && (
        <div
          className="fixed inset-0 z-50 bg-navy-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedReel(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-navy-900 rounded-3xl w-full max-w-md overflow-hidden border border-white/15 shadow-2xl text-white"
          >
            <div className="relative h-80 bg-black">
              <img
                src={selectedReel.thumbnail}
                alt={selectedReel.title}
                className="w-full h-full object-cover opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-transparent to-black/30" />

              <button
                type="button"
                onClick={() => setSelectedReel(null)}
                aria-label="Close reel preview"
                className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-black/50 hover:bg-black/75 flex items-center justify-center text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <span
                className={`absolute top-3.5 left-3.5 px-3 py-1 rounded-full text-xs font-bold ${selectedReel.badgeBg}`}
              >
                {selectedReel.badgeLabel} &bull; {selectedReel.duration}
              </span>

              <div className="absolute bottom-4 left-4 right-4">
                <h3 className="text-xl font-bold">{selectedReel.title}</h3>
                <p className="text-xs text-white/80 mt-0.5 flex items-center gap-1.5">
                  <Store className="w-3.5 h-3.5 text-brand-400" />
                  <span>
                    {selectedReel.businessName} &bull; {selectedReel.subjectName}
                  </span>
                </p>
              </div>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {selectedReel.description}
              </p>

              <div className="flex items-center justify-between pt-2 border-t border-white/10">
                <div className="flex items-center gap-3 text-xs text-slate-300">
                  <span>{selectedReel.views}</span>
                  <span>&bull;</span>
                  <span>
                    {selectedReel.likes + (likedIds[selectedReel.id] ? 1 : 0)} likes
                  </span>
                </div>

                <Link
                  href="/videos"
                  className="px-4 py-2 rounded-full bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold transition-colors"
                >
                  Open Full Feed
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
