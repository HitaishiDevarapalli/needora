'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Heart,
  MessageCircle,
  Share2,
  Bookmark,
  PlusCircle,
  Send,
  X,
  Volume2,
  VolumeX,
  Play,
  Pause,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Loader2,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BookingModal from '@/components/BookingModal';
import { useSupabaseRealtimeSync } from '@/hooks/useSupabaseRealtimeSync';
import {
  getStoredVideos,
  noteSaved,
  toggleVideoLike,
  addVideoComment,
  getCurrentUser,
  StoredVideo,
} from '@/lib/storage';

export default function VideosPage() {
  const [videos, setVideos] = useState<StoredVideo[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [reelFeed, setReelFeed] = useState<'all' | 'product' | 'service'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [currentUser, setCurrentUser] = useState(getCurrentUser());
  const [sessionUser, setSessionUser] = useState<{ userId: string; name: string } | null>(null);
  const [commentsModalOpen, setCommentsModalOpen] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [commentAuthor, setCommentAuthor] = useState('');
  const [selectedBusinessForEnquiry, setSelectedBusinessForEnquiry] = useState<{
    id: string;
    name: string;
    category: string;
  } | null>(null);
  const [isMuted, setIsMuted] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [savedReels, setSavedReels] = useState<Record<string, boolean>>({});
  const [shareToast, setShareToast] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const wheelLockRef = useRef(0);

  const REEL_CATEGORIES = [
    'All',
    'Home Decor',
    'Food & Dining',
    'Home Cleaning',
    'Beauty & Salon',
    'Repairs & Services',
    'Electricians',
    'Plumbers',
    'AC Services',
    'Real Estate',
    'Healthcare',
  ];

  const [actionError, setActionError] = useState('');
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const loadVideos = useCallback(() => {
    const account = getCurrentUser();
    setCurrentUser(account);
    if (account) setSavedReels(Object.fromEntries((account.savedReels || []).map((id) => [id, true])));
    fetch('/api/auth/session', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.authenticated && json?.session?.userId) {
          setSessionUser({ userId: json.session.userId, name: json.session.name || 'Customer' });
        } else {
          setSessionUser(null);
        }
      })
      .catch(() => {});
    fetch('/api/videos', { cache: 'no-store' }).then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to load reels.');
      const list = data.previewMode ? [] : (Array.isArray(data.data) ? data.data : []);
      setVideos(list);
      if (typeof window !== 'undefined' && list.length > 0) {
        const reelId = new URLSearchParams(window.location.search).get('reel');
        if (reelId) {
          const foundIdx = list.findIndex((item: StoredVideo) => item.id === reelId);
          if (foundIdx >= 0) setCurrentIndex(foundIdx);
        }
      }
    }).catch(error => setActionError(error.message));
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const typeParam = new URLSearchParams(window.location.search).get('type');
      if (typeParam === 'product' || typeParam === 'service') {
        setReelFeed(typeParam);
      }
    }
    loadVideos();
    window.addEventListener('needora_storage_update', loadVideos);
    return () => window.removeEventListener('needora_storage_update', loadVideos);
  }, [loadVideos]);

  useSupabaseRealtimeSync({
    channelName: 'needora-customer-reels',
    tables: ['product_reels', 'retailer_profiles'],
    onSync: loadVideos,
  });

  const feedFilteredVideos =
    reelFeed === 'all'
      ? videos
      : videos.filter((v: any) => {
          const rType = String(v.reelType || v.reel_type || v.type || '').toLowerCase();
          const cat = String(v.category || '').toLowerCase();
          const isService =
            rType.includes('service') ||
            /clean|salon|repair|plumb|electric|health|ac|service/i.test(cat);
          return reelFeed === 'service' ? isService : !isService;
        });

  const filteredVideos =
    selectedCategory === 'All'
      ? feedFilteredVideos
      : feedFilteredVideos.filter((v) => {
          const cat = (v.category || '').toLowerCase();
          const sel = selectedCategory.toLowerCase();
          return cat.includes(sel) || sel.includes(cat);
        });

  const currentVideo = filteredVideos[currentIndex] || filteredVideos[0];

  const activeUid = sessionUser?.userId || currentUser?.id || '';

  const handleLike = async (videoId: string) => {
    setActionError('');
    setNeedsSignIn(false);
    const uid = activeUid || 'guest_user';
    try {
      const liked = await toggleVideoLike(videoId, uid);
      setVideos((prev) =>
        prev.map((row) => {
          if (row.id !== videoId) return row;
          const nextLikes = liked
            ? Array.from(new Set([...(row.likes || []), uid]))
            : (row.likes || []).filter((id) => id !== uid);
          return { ...row, likes: nextLikes };
        })
      );
      loadVideos();
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to update like.';
      if (/sign in/i.test(msg)) setNeedsSignIn(true);
      setActionError(msg);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !currentVideo) return;
    setActionError('');
    setNeedsSignIn(false);
    const author = commentAuthor.trim() || sessionUser?.name || currentUser?.name || 'Verified Customer';
    try {
      await addVideoComment(currentVideo.id, author, newComment.trim());
      setNewComment('');
      loadVideos();
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to save comment.';
      if (/sign in/i.test(msg)) setNeedsSignIn(true);
      setActionError(msg);
    }
  };

  const handleNext = () => {
    if (currentIndex < filteredVideos.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  return (
    <div className="min-h-screen bg-[#062B2A] text-[#F5F8F6] flex flex-col font-sans">
      <div className="text-[#0C2422]">
        <Header />
      </div>
      {actionError && (
        <div role="alert" className="bg-[#0A3B39] border-b border-white/15 px-4 py-3 text-sm text-[#F5F8F6] flex flex-wrap items-center justify-center gap-3">
          <span>{actionError}</span>
          {needsSignIn && (
            <Link href="/login?next=%2Fvideos" className="underline font-bold text-[#1FB592] hover:text-white">
              Sign in now →
            </Link>
          )}
        </div>
      )}
      {shareToast && (
        <div role="status" className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-full border border-[#1FB592]/40 bg-[#0A3B39]/95 px-4 py-2 text-xs font-semibold text-[#F5F8F6] shadow-xl backdrop-blur-md">
          {shareToast}
        </div>
      )}

      <main className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6 relative bg-[#062B2A]">
        {/* Top Back Navigation */}
        <div className="w-full max-w-lg flex items-center justify-between py-2 mb-2">
          <Link href="/explore" className="text-xs font-semibold text-slate-300 hover:text-white flex items-center gap-1.5 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to Explore
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-white">Needora Reels</span>
          </div>
        </div>

        {/* Separate Product Reels & Service Reels Feed Switcher */}
        <div className="w-full max-w-lg flex items-center gap-2 mb-3">
          {([
            { id: 'all', label: 'All Reels' },
            { id: 'product', label: 'Product Reels' },
            { id: 'service', label: 'Service Reels' },
          ] as const).map((feed) => (
            <button
              key={feed.id}
              type="button"
              onClick={() => {
                setReelFeed(feed.id);
                setCurrentIndex(0);
              }}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                reelFeed === feed.id
                  ? 'bg-[#0B7268] text-white border-[#0B7268] shadow-sm'
                  : 'bg-[#0A3B39] text-slate-200 border-white/15 hover:border-[#0B7268]'
              }`}
            >
              {feed.label}
            </button>
          ))}
        </div>

        {/* Category Discovery Pills */}
        <div className="w-full max-w-lg flex items-center gap-2 overflow-x-auto pb-3 mb-2 no-scrollbar">
          {REEL_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setSelectedCategory(cat);
                setCurrentIndex(0);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#0B7268] text-white shadow-sm'
                  : 'bg-[#0A3B39] hover:bg-white/10 text-slate-200 border border-white/15'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Empty State */}
        {filteredVideos.length === 0 ? (
          <div className="bg-[#0A3B39] border border-white/15 rounded-3xl p-10 max-w-md w-full text-center my-12 shadow-xl">
            <div className="w-16 h-16 rounded-2xl bg-[#0B7268]/15 text-[#1FB592] flex items-center justify-center mx-auto mb-4 border border-[#0B7268]/30">
              <PlusCircle className="w-8 h-8" />
            </div>
            <h2 className="font-display text-xl font-bold text-white mb-2">
              No {reelFeed !== 'all' ? `${reelFeed} ` : ''}{selectedCategory !== 'All' ? selectedCategory : ''} reels yet
            </h2>
            <p className="text-xs text-slate-300 mb-6 leading-relaxed">
              Verified local retailers and service partners stream approved product walkthroughs and service showcases directly from our media database.
            </p>
            <Link
              href={reelFeed === 'service' ? '/services' : '/shops'}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#0B7268] hover:bg-[#095A54] text-white text-sm font-bold rounded-full transition-all"
            >
              {reelFeed === 'service' ? 'Browse Services' : 'Browse Local Shops'}
            </Link>
          </div>
        ) : (
          <div
            tabIndex={0}
            aria-label="Vertical reel player"
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                handleNext();
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                handlePrev();
              } else if (e.key === ' ' && videoRef.current) {
                e.preventDefault();
                if (videoRef.current.paused) {
                  void videoRef.current.play();
                  setIsPaused(false);
                } else {
                  videoRef.current.pause();
                  setIsPaused(true);
                }
              } else if (e.key.toLowerCase() === 'm') {
                setIsMuted((prev) => !prev);
              }
            }}
            onWheel={(e) => {
              const now = Date.now();
              if (now - wheelLockRef.current < 420 || Math.abs(e.deltaY) < 28) return;
              wheelLockRef.current = now;
              if (e.deltaY > 0) handleNext();
              else handlePrev();
            }}
            onTouchStart={(e) => {
              touchStartYRef.current = e.touches[0]?.clientY ?? null;
            }}
            onTouchEnd={(e) => {
              const startY = touchStartYRef.current;
              touchStartYRef.current = null;
              if (startY === null) return;
              const endY = e.changedTouches[0]?.clientY ?? startY;
              const dy = endY - startY;
              if (Math.abs(dy) < 44) return;
              if (dy < 0) handleNext();
              else handlePrev();
            }}
            className="relative w-full max-w-[420px] aspect-[9/16] max-h-[82vh] bg-[#062B2A] rounded-3xl overflow-hidden shadow-2xl border border-white/15 flex flex-col justify-end focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B7268]"
          >
            {/* Real HTML5 Video Player with thumbnail fallback & buffering UI */}
            {currentVideo.videoUrl && !/\.(jpg|jpeg|png|webp)$/i.test(currentVideo.videoUrl) ? (
              <video
                ref={videoRef}
                key={currentVideo.id}
                src={currentVideo.videoUrl}
                poster={currentVideo.thumbnailUrl || undefined}
                className="absolute inset-0 w-full h-full object-cover transition-opacity duration-200"
                playsInline
                autoPlay
                muted={isMuted}
                loop
                preload="metadata"
                onClick={() => {
                  const vid = videoRef.current;
                  if (!vid) return;
                  if (vid.paused) {
                    void vid.play();
                    setIsPaused(false);
                  } else {
                    vid.pause();
                    setIsPaused(true);
                  }
                }}
                onWaiting={() => setIsBuffering(true)}
                onCanPlay={() => setIsBuffering(false)}
                onPlaying={() => {
                  setIsBuffering(false);
                  setIsPaused(false);
                }}
                onPause={() => setIsPaused(true)}
              />
            ) : (
              <img
                key={currentVideo.id}
                src={currentVideo.thumbnailUrl || currentVideo.videoUrl}
                alt={currentVideo.title}
                className="absolute inset-0 w-full h-full object-cover transition-opacity duration-200"
              />
            )}

            {isBuffering && (
              <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-black/25 backdrop-blur-[1px]">
                <Loader2 className="h-9 w-9 animate-spin text-[#1FB592]" />
              </div>
            )}

            {/* Top Controls: Counter + Playback / Mute */}
            <div className="absolute top-4 left-4 z-20 flex items-center gap-2">
              <span className="bg-[#062B2A]/75 border border-white/15 backdrop-blur-md px-3 py-1 rounded-full text-[11px] font-semibold text-white">
                {currentIndex + 1} / {filteredVideos.length}
              </span>
              {currentVideo.videoUrl && !/\.(jpg|jpeg|png|webp)$/i.test(currentVideo.videoUrl) && (
                <>
                  <button
                    type="button"
                    aria-label={isPaused ? 'Play reel' : 'Pause reel'}
                    onClick={() => {
                      const vid = videoRef.current;
                      if (!vid) return;
                      if (vid.paused) {
                        void vid.play();
                        setIsPaused(false);
                      } else {
                        vid.pause();
                        setIsPaused(true);
                      }
                    }}
                    className="grid h-7 w-7 place-items-center rounded-full bg-[#062B2A]/75 border border-white/15 text-white backdrop-blur-md hover:bg-[#0B7268] cursor-pointer transition-colors"
                  >
                    {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    aria-label={isMuted ? 'Unmute reel' : 'Mute reel'}
                    onClick={() => setIsMuted((prev) => !prev)}
                    className="grid h-7 w-7 place-items-center rounded-full bg-[#062B2A]/75 border border-white/15 text-white backdrop-blur-md hover:bg-[#0B7268] cursor-pointer transition-colors"
                  >
                    {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  </button>
                </>
              )}
            </div>

            {/* Vertical Video Navigation Arrows */}
            <div className="absolute top-4 right-4 z-20 flex flex-col gap-2">
              <button
                type="button"
                onClick={handlePrev}
                disabled={currentIndex === 0}
                aria-label="Previous video"
                className={`p-2 rounded-full bg-[#062B2A]/75 border border-white/15 backdrop-blur-md transition-all ${
                  currentIndex === 0 ? 'opacity-30 cursor-not-allowed text-slate-400' : 'hover:bg-[#0B7268] text-white cursor-pointer'
                }`}
                title="Previous video"
              >
                <ChevronUp className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                disabled={currentIndex === filteredVideos.length - 1}
                aria-label="Next video"
                className={`p-2 rounded-full bg-[#062B2A]/75 border border-white/15 backdrop-blur-md transition-all ${
                  currentIndex === filteredVideos.length - 1 ? 'opacity-30 cursor-not-allowed text-slate-400' : 'hover:bg-[#0B7268] text-white cursor-pointer'
                }`}
                title="Next video"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>

            {/* Overlay Action Bar on Right */}
            <div className="absolute right-3 bottom-28 z-20 flex flex-col items-center gap-3.5">
              {/* Like Button */}
              {(() => {
                const isLiked = Boolean(activeUid && (currentVideo.likes || []).includes(activeUid));
                return (
                  <button
                    type="button"
                    onClick={() => void handleLike(currentVideo.id)}
                    className="flex flex-col items-center gap-1 group cursor-pointer"
                    aria-label={isLiked ? 'Unlike reel' : 'Like reel'}
                  >
                    <div className="w-11 h-11 rounded-full bg-[#062B2A]/80 border border-white/20 backdrop-blur-md flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform">
                      <Heart className={`w-6 h-6 ${isLiked ? 'text-[#1FB592] fill-[#1FB592]' : 'text-white'}`} />
                    </div>
                    <span className="rounded-full bg-[#062B2A]/80 px-2.5 py-0.5 text-[11px] font-bold text-white shadow">
                      {currentVideo.likes.length}
                    </span>
                  </button>
                );
              })()}

              {/* Save Reel Button */}
              <button
                type="button"
                onClick={async () => {
                  const nextVal = !savedReels[currentVideo.id];
                  try {
                    const r = await fetch('/api/account/saved', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        action: 'save',
                        entityType: 'reel',
                        entityId: currentVideo.id,
                        value: nextVal,
                      }),
                    });
                    if (r.status === 401) {
                      setNeedsSignIn(true);
                      setActionError('Sign in to save reels to your account.');
                      return;
                    }
                    setSavedReels((prev) => ({ ...prev, [currentVideo.id]: nextVal }));
                    noteSaved('savedReels', currentVideo.id, nextVal);
                    setShareToast(nextVal ? 'Saved to your profile' : 'Removed from saved');
                    setTimeout(() => setShareToast(''), 2200);
                  } catch {
                    setActionError('Unable to update saved status.');
                  }
                }}
                className="flex flex-col items-center gap-1 group cursor-pointer"
                aria-label={savedReels[currentVideo.id] ? 'Remove saved reel' : 'Save reel'}
              >
                <div className="w-11 h-11 rounded-full bg-[#062B2A]/80 border border-white/20 backdrop-blur-md flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform">
                  <Bookmark className={`w-5 h-5 ${savedReels[currentVideo.id] ? 'text-[#0B7268] fill-[#0B7268]' : 'text-white'}`} />
                </div>
                <span className="rounded-full bg-[#062B2A]/80 px-2.5 py-0.5 text-[11px] font-bold text-white shadow">
                  {savedReels[currentVideo.id] ? 'Saved' : 'Save'}
                </span>
              </button>

              {/* Comments Button */}
              <button
                type="button"
                onClick={() => setCommentsModalOpen(true)}
                className="flex flex-col items-center gap-1 group cursor-pointer"
                aria-label="Open reel comments"
              >
                <div className="w-11 h-11 rounded-full bg-[#062B2A]/80 border border-white/20 backdrop-blur-md flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform">
                  <MessageCircle className="w-6 h-6 text-white" />
                </div>
                <span className="rounded-full bg-[#062B2A]/80 px-2.5 py-0.5 text-[11px] font-bold text-white shadow">
                  {currentVideo.comments.length}
                </span>
              </button>

              {/* Share Button */}
              <button
                type="button"
                onClick={() => {
                  const shareUrl = `${window.location.origin}/reels?reel=${encodeURIComponent(currentVideo.id)}`;
                  if (navigator.share) {
                    navigator.share({
                      title: currentVideo.title,
                      text: currentVideo.caption,
                      url: shareUrl,
                    }).catch(() => {});
                  } else {
                    void navigator.clipboard.writeText(shareUrl).then(() => {
                      setShareToast('Reel link copied to clipboard');
                      setTimeout(() => setShareToast(''), 2200);
                    });
                  }
                }}
                className="flex flex-col items-center gap-1 group cursor-pointer"
                aria-label="Share reel"
              >
                <div className="w-11 h-11 rounded-full bg-[#062B2A]/80 border border-white/20 backdrop-blur-md flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform">
                  <Share2 className="w-6 h-6 text-white" />
                </div>
                <span className="rounded-full bg-[#062B2A]/80 px-2.5 py-0.5 text-[11px] font-bold text-white shadow">
                  Share
                </span>
              </button>
            </div>

            {/* Bottom Content Info Overlay with Contrast Scrim */}
            <div className="relative z-10 p-5 pt-16 bg-gradient-to-t from-[#062B2A] via-[#062B2A]/85 to-transparent pointer-events-auto">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                {currentVideo.isPremium && (
                  <span className="bg-gradient-to-r from-[#0B7268] to-[#1FB592] text-white font-bold text-[10px] px-2.5 py-0.5 rounded-full shadow-md flex items-center gap-1 border border-white/20">
                    <Sparkles className="w-3 h-3 fill-current" />
                    <span>VERIFIED SPOTLIGHT</span>
                  </span>
                )}
                <div className="w-7 h-7 rounded-full bg-[#0B7268] border border-white/30 flex items-center justify-center text-xs font-bold text-white">
                  {currentVideo.merchantName.slice(0, 1)}
                </div>
                <span className="text-sm font-bold text-white truncate max-w-[150px]">{currentVideo.merchantName}</span>
                <span className="text-[10px] font-bold text-[#99F6E4] bg-[#062B2A]/85 border border-white/15 px-2 py-0.5 rounded-full">
                  {currentVideo.category}
                </span>
              </div>

              <h3 className="text-sm font-bold text-white mb-1">{currentVideo.title}</h3>
              <p className="text-xs text-slate-200 line-clamp-2 mb-4">{currentVideo.caption}</p>

              {/* Free Enquiry CTA & Store Profile Actions */}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedBusinessForEnquiry({
                    id: currentVideo.merchantId,
                    name: currentVideo.merchantName,
                    category: currentVideo.category,
                  })}
                  className="flex-1 py-2.5 bg-[#0B7268] hover:bg-[#095A54] text-white text-xs font-bold rounded-xl shadow-lg transition-all flex items-center justify-center gap-1 cursor-pointer"
                >
                  <span>Send Free Enquiry</span>
                </button>
                <Link
                  href={currentVideo.merchantId ? `/businesses/${currentVideo.merchantId}` : `/explore?category=${encodeURIComponent(currentVideo.category)}`}
                  className="px-3.5 py-2.5 bg-white/15 hover:bg-white/25 text-white text-xs font-bold rounded-xl border border-white/15 backdrop-blur-md transition-all flex items-center justify-center"
                >
                  Storefront
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Real Comments Sheet/Modal */}
        {commentsModalOpen && currentVideo && (
          <div 
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-xs"
            onClick={() => setCommentsModalOpen(false)}
          >
            <div 
              className="bg-[#0A3B39] border border-white/15 w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl p-5 max-h-[75vh] flex flex-col text-[#F5F8F6]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-4">
                <h4 className="font-bold text-sm text-white">
                  Comments ({currentVideo.comments.length})
                </h4>
                <button
                  type="button"
                  aria-label="Close comments"
                  onClick={() => setCommentsModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-full cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Comments List */}
              <div className="flex-1 overflow-y-auto space-y-3 pr-1 mb-4 no-scrollbar">
                {currentVideo.comments.length === 0 ? (
                  <div className="text-center py-8 text-xs text-slate-400">
                    No comments yet. Be the first to start the conversation!
                  </div>
                ) : (
                  currentVideo.comments.map(c => (
                    <div key={c.id} className="bg-white/5 p-3 rounded-xl border border-white/10">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold text-[#1FB592]">{c.userName}</span>
                        <span className="text-[10px] text-slate-500">
                          {new Date(c.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300">{c.text}</p>
                    </div>
                  ))
                )}
              </div>

              {/* Add Comment Form */}
              <form onSubmit={handleAddComment} className="pt-2 border-t border-white/10 space-y-2">
                {!activeUid && (
                  <p className="text-[11px] text-[#99F6E4] flex items-center justify-between">
                    <span>Sign in to post a comment cleanly.</span>
                    <Link href="/login?next=%2Fvideos" className="underline font-bold text-white">Sign in →</Link>
                  </p>
                )}
                {!activeUid && (
                  <input
                    type="text"
                    value={commentAuthor}
                    onChange={(e) => setCommentAuthor(e.target.value)}
                    placeholder="Your Name (optional)..."
                    className="w-full px-3 py-1.5 bg-[#062B2A] border border-white/15 rounded-lg text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#0B7268]"
                  />
                )}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Write a comment..."
                    className="flex-1 px-3 py-2 bg-[#062B2A] border border-white/15 rounded-xl text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#0B7268]"
                  />
                  <button
                    type="submit"
                    disabled={!newComment.trim()}
                    aria-label="Post comment"
                    className="p-2 bg-[#0B7268] hover:bg-[#095A54] disabled:opacity-40 text-white rounded-xl transition-all cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>

      {/* Direct Enquiry Modal */}
      {selectedBusinessForEnquiry && (
        <BookingModal
          isOpen={true}
          onClose={() => setSelectedBusinessForEnquiry(null)}
          businessId={selectedBusinessForEnquiry.id}
          businessName={selectedBusinessForEnquiry.name}
          serviceName={selectedBusinessForEnquiry.name}
          category={selectedBusinessForEnquiry.category}
          providerName={selectedBusinessForEnquiry.name}
        />
      )}

      <Footer />
    </div>
  );
}
