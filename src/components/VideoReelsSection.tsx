'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Play,
  Eye,
  Heart,
  ArrowRight,
  X,
  Sparkles,
} from 'lucide-react';
import {
  getStoredVideos,
  toggleVideoLike,
  getCurrentUser,
  StoredVideo,
} from '@/lib/storage';

export default function VideoReelsSection() {
  const [videos, setVideos] = useState<StoredVideo[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<StoredVideo | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [currentUser, setCurrentUser] = useState(getCurrentUser());

  const loadVideos = async () => {
    const localVideos = getStoredVideos();
    setCurrentUser(getCurrentUser());

    try {
      const res = await fetch('/api/videos');
      if (res.ok) {
        const json = await res.json();
        const remoteVideos: StoredVideo[] = Array.isArray(json.data) ? json.data : [];
        const merged = [...localVideos];
        for (const rv of remoteVideos) {
          if (!merged.some((lv) => lv.id === rv.id)) {
            merged.push(rv);
          }
        }
        setVideos(merged);
        return;
      }
    } catch {
      // Fallback to local storage videos
    }
    setVideos(localVideos);
  };

  useEffect(() => {
    loadVideos();
    const onUpdate = () => loadVideos();
    window.addEventListener('needora_storage_update', onUpdate);
    return () => window.removeEventListener('needora_storage_update', onUpdate);
  }, []);

  // Hide the Reels section completely when there are no videos
  if (videos.length === 0) {
    return null;
  }

  const REEL_CATEGORIES = [
    'All',
    ...Array.from(new Set(videos.map((v) => v.category).filter(Boolean))),
  ];

  const displayedVideos =
    selectedCategory === 'All'
      ? videos
      : videos.filter(
          (v) =>
            v.category.toLowerCase().includes(selectedCategory.toLowerCase()) ||
            selectedCategory.toLowerCase().includes(v.category.toLowerCase())
        );

  const handleLike = (e: React.MouseEvent, vidId: string) => {
    e.stopPropagation();
    const uid = currentUser?.id || 'guest_user';
    toggleVideoLike(vidId, uid);
    loadVideos();
  };

  return (
    <section className="py-16 bg-slate-50 border-t border-slate-100 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Local Merchant Reels
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-1">
              Short walkthroughs and offers shared directly by neighborhood stores.
            </p>
          </div>

          <Link
            href="/videos"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700 transition-colors self-start sm:self-auto group"
          >
            <span>Watch All Reels</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        {REEL_CATEGORIES.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-6 no-scrollbar">
            {REEL_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-brand-600 text-white shadow-xs'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {displayedVideos.map((vid) => {
            const isLiked = vid.likes.includes(currentUser?.id || 'guest_user');
            return (
              <div
                key={vid.id}
                onClick={() => setSelectedVideo(vid)}
                className="group relative h-[360px] rounded-2xl overflow-hidden bg-slate-900 shadow-sm hover:shadow-lg transition-all cursor-pointer flex flex-col justify-between p-4"
              >
                <video
                  src={vid.videoUrl}
                  className="absolute inset-0 w-full h-full object-cover"
                  muted
                  playsInline
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-black/30 pointer-events-none" />

                <div className="relative z-10 flex items-center justify-between text-white text-xs font-semibold">
                  {vid.isPremium ? (
                    <span className="bg-amber-400 text-slate-950 font-bold text-[10px] px-2.5 py-0.5 rounded-full flex items-center gap-1">
                      <Sparkles className="w-3 h-3 fill-current" />
                      <span>Featured</span>
                    </span>
                  ) : (
                    <span className="bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-full flex items-center gap-1 text-[11px]">
                      <Eye className="w-3 h-3 text-slate-300" />
                      <span>{vid.views}</span>
                    </span>
                  )}
                  <span className="bg-brand-600/90 px-2.5 py-0.5 rounded-full text-[11px]">
                    {vid.category}
                  </span>
                </div>

                <div className="relative z-10 flex items-center justify-center my-auto pointer-events-none">
                  <div className="w-12 h-12 rounded-full bg-white/25 backdrop-blur-md group-hover:bg-brand-600 text-white flex items-center justify-center transition-colors border border-white/40">
                    <Play className="w-5 h-5 fill-current ml-0.5" />
                  </div>
                </div>

                <div className="relative z-10 space-y-2 text-white">
                  <h3 className="text-sm font-bold line-clamp-2 leading-snug">
                    {vid.title}
                  </h3>
                  <div className="flex items-center justify-between pt-2 border-t border-white/15 text-xs text-slate-200">
                    <span className="truncate max-w-[140px] font-medium">
                      {vid.merchantName}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => handleLike(e, vid.id)}
                      className={`flex items-center gap-1 font-semibold cursor-pointer ${
                        isLiked ? 'text-rose-400' : 'text-slate-200 hover:text-rose-300'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-current' : ''}`} />
                      <span>{vid.likes.length}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Video Player Modal */}
      {selectedVideo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md cursor-pointer"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedVideo(null);
          }}
        >
          <div
            className="relative w-full max-w-sm sm:max-w-md h-[85vh] bg-slate-900 rounded-2xl overflow-hidden shadow-2xl border border-slate-800 flex flex-col justify-end cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            <video
              src={selectedVideo.videoUrl}
              className="absolute inset-0 w-full h-full object-cover"
              controls
              autoPlay
              playsInline
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-black/40 pointer-events-none" />

            <button
              type="button"
              aria-label="Close video player"
              onClick={() => setSelectedVideo(null)}
              className="absolute top-4 right-4 z-30 p-2 rounded-full bg-black/60 hover:bg-black/90 text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="relative z-10 p-5 space-y-3 text-white bg-gradient-to-t from-black via-black/80 to-transparent">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold bg-brand-600 px-2.5 py-0.5 rounded-md">
                  {selectedVideo.merchantName}
                </span>
                <span className="text-xs text-slate-300 bg-white/10 px-2 py-0.5 rounded-md">
                  {selectedVideo.category}
                </span>
              </div>

              <h3 className="text-base font-bold leading-snug">{selectedVideo.title}</h3>
              <p className="text-xs text-slate-300 leading-relaxed">{selectedVideo.caption}</p>

              <div className="pt-2 flex gap-2">
                <Link
                  href={`/services?category=${encodeURIComponent(selectedVideo.category)}`}
                  className="flex-1 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-semibold text-center transition-colors"
                >
                  Send Free Enquiry
                </Link>
                <Link
                  href="/videos"
                  className="py-2.5 px-4 bg-white/20 hover:bg-white/30 text-white rounded-xl text-xs font-semibold text-center transition-colors"
                >
                  Full Feed
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
