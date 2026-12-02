'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Play,
  Heart,
  Share2,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  X,
  Eye,
  Check,
  Store,
} from 'lucide-react';
import { LOCAL_REELS, LocalReelItem, LocalReelType } from '@/data/futuristicCatalog';

type ReelTab = 'All' | 'Shop Reels' | 'Product Reels' | 'Service Reels';

const REEL_TABS: ReelTab[] = ['All', 'Shop Reels', 'Product Reels', 'Service Reels'];

export default function VideoReelsSection() {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState<ReelTab>('All');
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [sharedId, setSharedId] = useState<string | null>(null);
  const [selectedReel, setSelectedReel] = useState<LocalReelItem | null>(null);

  const tabToType: Record<Exclude<ReelTab, 'All'>, LocalReelType> = {
    'Shop Reels': 'Shop',
    'Product Reels': 'Product',
    'Service Reels': 'Service',
  };

  const displayedReels =
    activeTab === 'All'
      ? LOCAL_REELS
      : LOCAL_REELS.filter((r) => r.type === tabToType[activeTab]);

  const scrollStrip = (dir: 'left' | 'right') => {
    if (!scrollContainerRef.current) return;
    const offset = dir === 'left' ? -320 : 320;
    scrollContainerRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  const toggleLike = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setLikedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleSave = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setSavedIds((prev) => ({ ...prev, [id]: !prev[id] }));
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
    <section id="local-reels" className="py-12 sm:py-16 bg-white border-t border-slate-100/80 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header Row matching Reference */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-7">
          <div className="flex items-center gap-2.5">
            <span className="w-6 h-[2.5px] bg-brand-500 rounded-full" />
            <h2 className="font-display text-2xl sm:text-[26px] font-bold text-navy-900 tracking-tight">
              Local Reels
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            {REEL_TABS.map((tab) => {
              const isActive = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-brand-500 text-white shadow-glow'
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

        {/* Horizontal Carousel with Swipe + Arrow Controls */}
        <div className="relative group/strip">
          {/* Left Arrow */}
          <button
            type="button"
            onClick={() => scrollStrip('left')}
            aria-label="Scroll reels left"
            className="hidden md:flex absolute -left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white shadow-lg border border-slate-100 items-center justify-center text-navy-900 hover:bg-brand-500 hover:text-white transition-all cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          {/* Right Arrow */}
          <button
            type="button"
            onClick={() => scrollStrip('right')}
            aria-label="Scroll reels right"
            className="hidden md:flex absolute -right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white shadow-lg border border-slate-100 items-center justify-center text-navy-900 hover:bg-brand-500 hover:text-white transition-all cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          <div
            ref={scrollContainerRef}
            className="flex gap-5 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2"
          >
            {displayedReels.map((reel, idx) => {
              const isLiked = !!likedIds[reel.id];
              const isSaved = !!savedIds[reel.id];
              const wasShared = sharedId === reel.id;

              return (
                <motion.div
                  key={reel.id}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.35, delay: idx * 0.05 }}
                  onClick={() => setSelectedReel(reel)}
                  className="snap-start shrink-0 w-[260px] sm:w-[285px] lg:w-[295px] aspect-[10/11] relative rounded-2xl overflow-hidden bg-navy-900 shadow-card hover:shadow-glass transition-all cursor-pointer group"
                >
                  <img
                    src={reel.thumbnail}
                    alt={reel.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />

                  {/* Subtle Dark Vignette */}
                  <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-950/15 to-black/15" />

                  {/* Top Action Icons (Like, Save, Share) */}
                  <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => toggleSave(e, reel.id)}
                      aria-label="Save reel"
                      className={`w-8 h-8 rounded-full backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer ${
                        isSaved
                          ? 'bg-brand-500 text-white'
                          : 'bg-white/90 text-navy-900 hover:bg-white'
                      }`}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleShare(e, reel)}
                      aria-label="Share reel"
                      className="w-8 h-8 rounded-full bg-white/90 hover:bg-white backdrop-blur-md flex items-center justify-center text-navy-900 transition-colors cursor-pointer"
                    >
                      {wasShared ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Share2 className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => toggleLike(e, reel.id)}
                      aria-label="Like reel"
                      className={`w-8 h-8 rounded-full backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer ${
                        isLiked
                          ? 'bg-rose-500 text-white'
                          : 'bg-white/90 text-navy-900 hover:bg-white'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  {/* Animated Center Play Button */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="relative flex items-center justify-center">
                      <span className="absolute -inset-2 rounded-full bg-white/25 group-hover:scale-125 opacity-0 group-hover:opacity-100 transition-all duration-300" />
                      <div className="w-12 h-12 rounded-full bg-black/45 group-hover:bg-brand-500 backdrop-blur-sm border border-white/70 flex items-center justify-center text-white shadow-lg transition-colors duration-300">
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      </div>
                    </div>
                  </div>

                  {/* Bottom Details matching Reference */}
                  <div className="absolute bottom-3.5 left-3.5 right-3.5 text-white space-y-1.5">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold shadow-xs ${reel.badgeBg}`}
                    >
                      {reel.badgeLabel}
                    </span>

                    <h3 className="text-base font-bold leading-tight drop-shadow-xs line-clamp-1">
                      {reel.title}
                    </h3>

                    <div className="flex items-center justify-between text-[11px] text-white/85">
                      <span className="truncate pr-2 font-medium">{reel.businessName}</span>
                      <span className="shrink-0 flex items-center gap-1 text-white/75">
                        <Eye className="w-3 h-3" />
                        {reel.views}
                      </span>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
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
