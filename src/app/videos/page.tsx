'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Heart,
  MessageCircle,
  Share2,
  PlusCircle,
  Store,
  Send,
  X,
  Volume2,
  VolumeX,
  Play,
  Pause,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BookingModal from '@/components/BookingModal';
import { useSupabaseRealtimeSync } from '@/hooks/useSupabaseRealtimeSync';
import {
  getStoredVideos,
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
    setCurrentUser(getCurrentUser());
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
      setVideos(data.previewMode ? [] : data.data);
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
    <div className="min-h-screen bg-[#FFFDF9] text-[#584632] flex flex-col font-sans">
      <Header />
      {actionError && (
        <div role="alert" className="bg-[#FAF3E3] border-b border-[#584632]/15 px-4 py-3 text-sm text-[#584632] flex flex-wrap items-center justify-center gap-3">
          <span>{actionError}</span>
          {needsSignIn && (
            <Link href="/login?next=%2Fvideos" className="underline font-bold text-[#584632] hover:text-[#C8792C]">
              Sign in now →
            </Link>
          )}
        </div>
      )}

      <main className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6 relative bg-[#FFFDF9]">
        {/* Top Back Navigation */}
        <div className="w-full max-w-lg flex items-center justify-between py-2 mb-2">
          <Link href="/explore" className="text-xs font-semibold text-[#6E5A47] hover:text-[#584632] flex items-center gap-1.5 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to Explore
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[#584632]">Needora Reels</span>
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
                  ? 'bg-[#584632] text-white border-[#584632] shadow-sm'
                  : 'bg-[#FAF3E3]/70 text-[#584632] border-[#584632]/15 hover:border-[#C8792C]'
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
                  ? 'bg-[#C8792C] text-white shadow-sm'
                  : 'bg-white hover:bg-[#FAF3E3] text-[#584632] border border-[#584632]/20'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Empty State */}
        {filteredVideos.length === 0 ? (
          <div className="bg-white border border-[#584632]/15 rounded-3xl p-10 max-w-md w-full text-center my-12 shadow-sm">
            <div className="w-16 h-16 rounded-2xl bg-[#FAF3E3] text-[#C8792C] flex items-center justify-center mx-auto mb-4 border border-[#584632]/10">
              <PlusCircle className="w-8 h-8" />
            </div>
            <h2 className="font-serif text-xl font-bold text-[#584632] mb-2">
              No {reelFeed !== 'all' ? `${reelFeed} ` : ''}{selectedCategory !== 'All' ? selectedCategory : ''} reels yet
            </h2>
            <p className="text-xs text-[#6E5A47] mb-6 leading-relaxed">
              Verified local retailers and service partners publish product walkthroughs and service showcases here.
            </p>
            <Link
              href={reelFeed === 'service' ? '/services' : '/shops'}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#584632] hover:bg-[#C8792C] text-white text-sm font-bold rounded-full transition-all"
            >
              {reelFeed === 'service' ? 'Browse Services' : 'Browse Local Shops'}
            </Link>
          </div>
        ) : (
          <div className="relative w-full max-w-[420px] aspect-[9/16] max-h-[80vh] bg-[#584632] rounded-3xl overflow-hidden shadow-xl border border-[#584632]/20 flex flex-col justify-end">
            {/* Real HTML5 Video Player with thumbnail fallback */}
            {currentVideo.videoUrl && !/\.(jpg|jpeg|png|webp)$/i.test(currentVideo.videoUrl) ? (
              <video
                key={currentVideo.id}
                src={currentVideo.videoUrl}
                poster={currentVideo.thumbnailUrl || undefined}
                className="absolute inset-0 w-full h-full object-cover"
                controls
                playsInline
                autoPlay
                muted
                loop
              />
            ) : (
              <img
                key={currentVideo.id}
                src={currentVideo.thumbnailUrl || currentVideo.videoUrl}
                alt={currentVideo.title}
                className="absolute inset-0 w-full h-full object-cover"
              />
            )}

            {/* Top Reel Counter */}
            <div className="absolute top-4 left-4 z-20 bg-black/60 backdrop-blur-md px-3 py-1 rounded-full text-[11px] font-semibold text-white/90">
              {currentIndex + 1} / {filteredVideos.length}
            </div>

            {/* Vertical Video Navigation Arrows */}
            <div className="absolute top-4 right-4 z-20 flex flex-col gap-2">
              <button
                type="button"
                onClick={handlePrev}
                disabled={currentIndex === 0}
                className={`p-2 rounded-full bg-black/60 backdrop-blur-md transition-all ${
                  currentIndex === 0 ? 'opacity-30 cursor-not-allowed' : 'hover:bg-black/90 text-white'
                }`}
                title="Previous video"
              >
                <ChevronUp className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                disabled={currentIndex === filteredVideos.length - 1}
                className={`p-2 rounded-full bg-black/60 backdrop-blur-md transition-all ${
                  currentIndex === filteredVideos.length - 1 ? 'opacity-30 cursor-not-allowed' : 'hover:bg-black/90 text-white'
                }`}
                title="Next video"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>

            {/* Overlay Action Bar on Right */}
            <div className="absolute right-3 bottom-24 z-20 flex flex-col items-center gap-4">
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
                    <div className="w-11 h-11 rounded-full bg-black/75 border border-white/25 backdrop-blur-md flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform">
                      <Heart className={`w-6 h-6 ${isLiked ? 'text-[#C8792C] fill-[#C8792C]' : 'text-white'}`} />
                    </div>
                    <span className="rounded-full bg-black/75 px-2.5 py-0.5 text-[11px] font-bold text-white shadow">
                      {currentVideo.likes.length}
                    </span>
                  </button>
                );
              })()}

              {/* Comments Button */}
              <button
                type="button"
                onClick={() => setCommentsModalOpen(true)}
                className="flex flex-col items-center gap-1 group cursor-pointer"
                aria-label="Open reel comments"
              >
                <div className="w-11 h-11 rounded-full bg-black/75 border border-white/25 backdrop-blur-md flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform">
                  <MessageCircle className="w-6 h-6 text-white" />
                </div>
                <span className="rounded-full bg-black/75 px-2.5 py-0.5 text-[11px] font-bold text-white shadow">
                  {currentVideo.comments.length}
                </span>
              </button>

              {/* Share Button */}
              <button
                type="button"
                onClick={() => {
                  if (navigator.share) {
                    navigator.share({
                      title: currentVideo.title,
                      text: currentVideo.caption,
                      url: window.location.href,
                    }).catch(() => {});
                  } else {
                    navigator.clipboard.writeText(window.location.href);
                    alert('Video link copied to clipboard!');
                  }
                }}
                className="flex flex-col items-center gap-1 group cursor-pointer"
                aria-label="Share reel"
              >
                <div className="w-11 h-11 rounded-full bg-black/75 border border-white/25 backdrop-blur-md flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform">
                  <Share2 className="w-6 h-6 text-white" />
                </div>
                <span className="rounded-full bg-black/75 px-2.5 py-0.5 text-[11px] font-bold text-white shadow">
                  Share
                </span>
              </button>
            </div>

            {/* Bottom Content Info Overlay with Premium Badge */}
            <div className="relative z-10 p-5 bg-gradient-to-t from-black via-black/70 to-transparent pointer-events-auto">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                {currentVideo.isPremium && (
                  <span className="bg-gradient-to-r from-[#F4D9A0] via-[#C8792C] to-[#F4D9A0] text-[#2D2116] font-black text-[10px] px-2.5 py-0.5 rounded-full shadow-md flex items-center gap-1 border border-[#F4D9A0]">
                    <Sparkles className="w-3 h-3 text-slate-950 fill-current" />
                    <span>PREMIUM</span>
                  </span>
                )}
                <div className="w-7 h-7 rounded-full bg-[#584632] border border-[#F4D9A0]/60 flex items-center justify-center text-xs font-bold text-white">
                  {currentVideo.merchantName.slice(0, 1)}
                </div>
                <span className="text-sm font-bold text-white truncate max-w-[150px]">{currentVideo.merchantName}</span>
                <span className="text-[10px] font-bold text-[#F4D9A0] bg-[#2D2116]/70 px-2 py-0.5 rounded-full">
                  {currentVideo.category}
                </span>
              </div>

              <h3 className="text-sm font-bold text-white mb-1">{currentVideo.title}</h3>
              <p className="text-xs text-slate-300 line-clamp-2 mb-4">{currentVideo.caption}</p>

              {/* Free Enquiry CTA & Store Profile Actions */}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedBusinessForEnquiry({
                    id: currentVideo.merchantId,
                    name: currentVideo.merchantName,
                    category: currentVideo.category,
                  })}
                  className="flex-1 py-2.5 bg-[#584632] hover:bg-[#C8792C] text-white text-xs font-bold rounded-xl shadow-lg transition-all flex items-center justify-center gap-1 cursor-pointer"
                >
                  <span>Send Free Enquiry</span>
                </button>
                <Link
                  href={`/explore?category=${encodeURIComponent(currentVideo.category)}`}
                  className="px-3 py-2.5 bg-white/20 hover:bg-white/30 text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center"
                >
                  Profile
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Real Comments Sheet/Modal */}
        {commentsModalOpen && currentVideo && (
          <div 
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-xs"
            onClick={() => setCommentsModalOpen(false)}
          >
            <div 
              className="bg-[#2D2116] border border-[#584632] w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl p-5 max-h-[75vh] flex flex-col text-[#FFFDF9]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#584632] mb-4">
                <h4 className="font-bold text-sm text-white">
                  Comments ({currentVideo.comments.length})
                </h4>
                <button
                  type="button"
                  onClick={() => setCommentsModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-full"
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
                    <div key={c.id} className="bg-[#584632]/45 p-3 rounded-xl border border-[#6E5A47]/50">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold text-[#F4D9A0]">{c.userName}</span>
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
              <form onSubmit={handleAddComment} className="pt-2 border-t border-slate-800 space-y-2">
                {!activeUid && (
                  <p className="text-[11px] text-[#F4D9A0] flex items-center justify-between">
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
                    className="w-full px-3 py-1.5 bg-[#584632] border border-[#6E5A47] rounded-lg text-xs text-white placeholder-[#E7D8C2] focus:outline-none focus:border-[#C8792C]"
                  />
                )}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Write a comment..."
                    className="flex-1 px-3 py-2 bg-[#584632] border border-[#6E5A47] rounded-xl text-xs text-white placeholder-[#E7D8C2] focus:outline-none focus:border-[#C8792C]"
                  />
                  <button
                    type="submit"
                    disabled={!newComment.trim()}
                    className="p-2 bg-[#C8792C] hover:bg-[#584632] disabled:opacity-40 text-white rounded-xl transition-all"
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
