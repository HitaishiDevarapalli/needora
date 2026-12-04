'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Heart, MessageCircle, Share2, Bookmark, ArrowLeft, MapPin, Store, ShoppingCart, Send } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export default function IndividualReelPage() {
  const params = useParams();
  const reelId = String(params.id || 'reel-vijay-ac');
  const [liked, setLiked] = useState(false);
  const [likes, setLikes] = useState(1420);
  const [followed, setFollowed] = useState(false);
  const [comments, setComments] = useState([
    { id: 'c1', author: 'Kiran R.', text: 'Visited Benz Circle store after seeing this reel — got great discount!' },
  ]);
  const [commentInput, setCommentInput] = useState('');

  const addComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentInput.trim()) return;
    setComments((prev) => [...prev, { id: `c-${Date.now()}`, author: 'You', text: commentInput.trim() }]);
    setCommentInput('');
  };

  return (
    <div className="min-h-screen bg-[#101A43] text-white flex flex-col">
      <Header />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <Link href="/videos" className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-white mb-4">
          <ArrowLeft className="h-4 w-4" /> Back to Local Reels Feed
        </Link>

        <div className="grid gap-6 lg:grid-cols-5 items-start">
          {/* Vertical 9:16 Player Frame */}
          <div className="lg:col-span-2 mx-auto w-full max-w-[340px] aspect-[9/16] rounded-3xl border border-white/15 bg-gradient-to-b from-[#18275B] to-[#0A112D] p-5 flex flex-col justify-between shadow-2xl relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-[#FF681E] px-3 py-1 text-[11px] font-bold">LIVE STORE DEMO</span>
              <span className="text-xs text-slate-300 font-mono">#{reelId}</span>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-display text-lg font-extrabold">Vijay Digitals</p>
                  <p className="inline-flex items-center gap-1 text-xs text-slate-300">
                    <MapPin className="h-3.5 w-3.5 text-[#FF681E]" /> Benz Circle, Vijayawada
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setFollowed((v) => !v)}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold ${
                    followed ? 'bg-white text-[#101A43]' : 'bg-[#FF681E] text-white'
                  }`}
                >
                  {followed ? 'Following' : '+ Follow'}
                </button>
              </div>
              <p className="text-xs text-slate-200">
                Unboxing Daikin 1.5T 5-Star Inverter Split AC — In Stock Today with Same-Day Installation!
              </p>

              <div className="flex items-center justify-between pt-3 border-t border-white/15">
                <button
                  type="button"
                  onClick={() => {
                    setLiked((v) => !v);
                    setLikes((n) => (liked ? n - 1 : n + 1));
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold"
                >
                  <Heart className={`h-5 w-5 ${liked ? 'text-[#FF681E] fill-current' : 'text-white'}`} />
                  {likes}
                </button>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                  <MessageCircle className="h-5 w-5" /> {comments.length}
                </span>
                <button
                  type="button"
                  onClick={() => navigator.clipboard?.writeText(window.location.href)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold"
                >
                  <Share2 className="h-5 w-5" /> Share
                </button>
                <Bookmark className="h-5 w-5" />
              </div>
            </div>
          </div>

          {/* Right Panel: Linked Store, Product CTA & Comments */}
          <div className="lg:col-span-3 rounded-3xl bg-white text-[#151B35] p-6 space-y-5 shadow-xl">
            <div className="rounded-2xl border border-[#E8EAF0] bg-[#F7F8FC] p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase text-[#FF681E]">Featured Product in Reel</span>
                <h2 className="font-display text-lg font-extrabold text-[#101A43]">
                  Daikin 1.5 Ton 5-Star Inverter AC
                </h2>
                <p className="text-sm font-extrabold text-[#16865C]">₹39,490</p>
              </div>
              <div className="flex gap-2">
                <Link
                  href="/checkout"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF681E] px-4 py-2 text-xs font-bold text-white"
                >
                  <ShoppingCart className="h-3.5 w-3.5" /> Buy Now
                </Link>
                <Link
                  href="/businesses/vijay-digitals"
                  className="inline-flex items-center gap-1 rounded-xl border border-[#E8EAF0] bg-white px-4 py-2 text-xs font-bold text-[#101A43]"
                >
                  <Store className="h-3.5 w-3.5" /> Store Profile
                </Link>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="font-display text-sm font-extrabold text-[#101A43]">
                Community Comments ({comments.length})
              </h3>
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {comments.map((c) => (
                  <div key={c.id} className="rounded-xl bg-[#F7F8FC] p-3 text-xs">
                    <span className="font-bold text-[#101A43] mr-1.5">{c.author}:</span>
                    <span className="text-[#70778A]">{c.text}</span>
                  </div>
                ))}
              </div>
              <form onSubmit={addComment} className="flex gap-2">
                <input
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  placeholder="Write a comment…"
                  className="flex-1 rounded-xl border border-[#E8EAF0] px-3.5 py-2 text-xs outline-none focus:border-[#101A43]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-xl bg-[#101A43] px-4 py-2 text-xs font-bold text-white"
                >
                  <Send className="h-3.5 w-3.5" /> Post
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
