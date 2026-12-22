'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Search,
  MapPin,
  Store,
  Video,
  Heart,
  MessageCircle,
  PlusCircle,
  Sparkles,
  CheckCircle2,
  Compass,
  Phone,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BookingModal from '@/components/BookingModal';
import { useSupabaseRealtimeSync } from '@/hooks/useSupabaseRealtimeSync';
import {
  getStoredBusinesses,
  getStoredPosts,
  getStoredVideos,
  getCurrentUser,
  toggleFollowMerchant,
  togglePostLike,
  StoredBusiness,
  StoredPost,
  StoredVideo,
} from '@/lib/storage';
import { CATEGORIES } from '@/data/mockData';

export default function ExplorePage() {
  const [activeTab, setActiveTab] = useState<'all' | 'businesses' | 'posts' | 'videos'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [businesses, setBusinesses] = useState<StoredBusiness[]>([]);
  const [posts, setPosts] = useState<StoredPost[]>([]);
  const [videos, setVideos] = useState<StoredVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState('');
  const [currentUser, setCurrentUser] = useState(getCurrentUser());
  const [selectedBusinessForEnquiry, setSelectedBusinessForEnquiry] = useState<{
    id: string;
    name: string;
    category: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    setCurrentUser(getCurrentUser());
    try {
      const [bizRes, vidRes, postRes] = await Promise.all([
        fetch('/api/businesses?limit=50', { cache: 'no-store' }),
        fetch('/api/videos', { cache: 'no-store' }),
        fetch('/api/posts?limit=25', { cache: 'no-store' }),
      ]);

      const [bizJson, vidJson, postJson] = await Promise.all([
        bizRes.ok ? bizRes.json() : { data: [] },
        vidRes.ok ? vidRes.json() : { data: [] },
        postRes.ok ? postRes.json() : { data: [] },
      ]);

      const dbBusinesses: StoredBusiness[] = Array.isArray(bizJson.data)
        ? bizJson.data.map((s: Record<string, any>) => ({
            id: s.id,
            name: s.name || s.businessName || 'Local Store',
            slug: s.slug || s.id,
            category: s.category || 'Local Business',
            city: s.city || '',
            pincode: s.pincode || '',
            address: s.address || s.locality || '',
            phone: s.phone || '',
            ownerName: s.ownerName || '',
            verified: Boolean(s.verified ?? true),
            status: 'active',
            description: s.description || '',
            hours: s.workingHours || '',
            coverImage: s.logo || s.coverImage || s.imageUrl || undefined,
            followersCount: s.followersCount || 0,
            createdAt: s.createdAt || new Date().toISOString(),
          }))
        : [];

      const dbVideos: StoredVideo[] = !vidJson.previewMode && Array.isArray(vidJson.data) ? vidJson.data : [];
      const dbPosts: StoredPost[] = Array.isArray(postJson.data) ? postJson.data : [];

      setBusinesses(dbBusinesses.length ? dbBusinesses : getStoredBusinesses());
      setVideos(dbVideos.length ? dbVideos : getStoredVideos());
      setPosts(dbPosts.length ? dbPosts : getStoredPosts());
    } catch {
      setBusinesses(getStoredBusinesses());
      setPosts(getStoredPosts());
      setVideos(getStoredVideos());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
    const handler = () => void loadData();
    window.addEventListener('needora_storage_update', handler);
    return () => window.removeEventListener('needora_storage_update', handler);
  }, [loadData]);

  useSupabaseRealtimeSync({
    channelName: 'needora-discover-sync',
    tables: ['retailer_profiles', 'product_reels', 'community_posts'],
    onSync: () => void loadData(),
  });

  const handleLikePost = async (postId: string) => {
    const uid = currentUser?.id || 'guest_user';
    try {
      await togglePostLike(postId, uid);
      await loadData();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to update like.');
    }
  };

  const handleFollow = async (merchantId: string) => {
    const uid = currentUser?.id || 'guest_user';
    try {
      await toggleFollowMerchant(merchantId, uid);
      await loadData();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to follow merchant.');
    }
  };

  const q = searchQuery.trim().toLowerCase();
  const filteredBusinesses = businesses.filter((b) => {
    const catOk =
      selectedCategory === 'all' ||
      (b.category || '').toLowerCase().includes(selectedCategory.toLowerCase());
    const qOk =
      !q ||
      [b.name, b.category, b.city, b.address, b.description].join(' ').toLowerCase().includes(q);
    return catOk && qOk;
  });

  const filteredVideos = videos.filter((v) => {
    const catOk =
      selectedCategory === 'all' ||
      (v.category || '').toLowerCase().includes(selectedCategory.toLowerCase());
    const qOk =
      !q ||
      [v.title, v.caption, v.merchantName, v.category].join(' ').toLowerCase().includes(q);
    return catOk && qOk;
  });

  return (
    <div className="premium-site min-h-screen flex flex-col">
      <Header />

      <main className="directory-page flex-1">
        <div className="premium-container">
          <nav className="directory-breadcrumb">
            <Link href="/">The neighbourhood</Link>
            <ArrowRight size={11} />
            <span>Discover Community</span>
          </nav>

          <div className="directory-intro">
            <div>
              <span className="eyebrow">THERE&apos;S SOMETHING GOOD AROUND HERE</span>
              <h1>Explore Hyperlocal Needora</h1>
              <p>
                Discover verified local shops, store updates, and short reels shared directly by neighbourhood merchants.
              </p>
            </div>
            <div className="hidden sm:flex items-center gap-3">
              <Link
                href="/locations"
                className="inline-flex items-center gap-2 rounded-full border border-[#C8792C]/55 bg-[#584632] px-4 py-2.5 text-xs font-bold text-[#f7e8bf] hover:bg-[#1a3666] transition"
              >
                <MapPin size={15} className="text-[#F4D9A0]" /> Open Live Google Map
              </Link>
              <span className="directory-stamp">
                <Compass size={30} strokeWidth={1} />
                <small>LOOK LOCAL.<br />FIND MORE.</small>
              </span>
            </div>
          </div>

          {actionError && (
            <div role="alert" className="mb-5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-800">
              {actionError}
            </div>
          )}

          {/* Warm Cream Search Bar matching MarketplaceDirectory */}
          <form
            className="directory-search"
            onSubmit={(e) => {
              e.preventDefault();
            }}
          >
            <Search size={20} />
            <input
              aria-label="Search local shops, reels, and updates"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search verified shops, video reels, categories, or cities…"
            />
            <button type="submit">
              Find nearby <ArrowRight size={17} />
            </button>
          </form>

          {/* Editorial Underline Tabs */}
          <div className="editorial-tabs directory-tabs" role="tablist" aria-label="Discover sections">
            {(['all', 'businesses', 'videos', 'posts'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={activeTab === tab}
                onClick={() => setActiveTab(tab)}
                className={`${activeTab === tab ? 'active' : ''} cursor-pointer`}
              >
                {tab === 'all'
                  ? 'All Content'
                  : tab === 'businesses'
                    ? 'Verified Merchants'
                    : tab === 'videos'
                      ? 'Merchant Reels'
                      : 'Local Updates'}
                <span>
                  {tab === 'all'
                    ? filteredBusinesses.length + filteredVideos.length + posts.length
                    : tab === 'businesses'
                      ? filteredBusinesses.length
                      : tab === 'videos'
                        ? filteredVideos.length
                        : posts.length}
                </span>
              </button>
            ))}
          </div>

          {/* Royal Heritage Category Filters */}
          <div className="flex items-center gap-2 overflow-x-auto py-5 no-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all border cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-[#584632] text-[#f7e8bf] border-[#584632]'
                  : 'bg-white text-[#2D2116] border-[#584632]/20 hover:border-[#C8792C] hover:bg-[#faf4e6]'
              }`}
            >
              All Categories
            </button>
            {CATEGORIES.slice(0, 8).map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCategory(c.name)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all border cursor-pointer ${
                  selectedCategory === c.name
                    ? 'bg-[#584632] text-[#f7e8bf] border-[#584632]'
                    : 'bg-white text-[#2D2116] border-[#584632]/20 hover:border-[#C8792C] hover:bg-[#faf4e6]'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>

          {/* CONTENT SECTIONS */}
          <div className="space-y-14 mt-4">
            {/* 1. Verified Local Merchants */}
            {(activeTab === 'all' || activeTab === 'businesses') && (
              <section>
                <div className="flex items-center justify-between mb-5">
                  <div className="flex items-center gap-2.5">
                    <Store className="w-5 h-5 text-[#C8792C]" />
                    <h2 className="text-xl font-bold tracking-tight text-[#584632]">
                      Verified Local Merchants ({filteredBusinesses.length})
                    </h2>
                  </div>
                  <Link href="/profile/become-merchant" className="text-arrow">
                    Add Your Business <ArrowRight size={13} />
                  </Link>
                </div>

                {loading ? (
                  <div className="listing-grid">
                    {[1, 2, 3].map((k) => (
                      <div key={k} className="listing-skeleton" />
                    ))}
                  </div>
                ) : filteredBusinesses.length === 0 ? (
                  <div className="premium-empty">
                    <Store size={34} strokeWidth={1.2} />
                    <h3>No registered businesses in this view yet</h3>
                    <p>
                      Be the first local merchant listed in your neighbourhood or invite a store you love to join Needora with ₹0 commission.
                    </p>
                    <div>
                      <Link href="/profile/become-merchant" className="premium-button">
                        Register Business Free <ArrowRight size={15} />
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="listing-grid">
                    {filteredBusinesses.map((biz) => {
                      const isFollowing = currentUser?.following?.includes(biz.id);
                      return (
                        <div key={biz.id} className="listing-card flex flex-col justify-between">
                          <div className="listing-details">
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <div>
                                <div className="listing-meta">
                                  <span>{biz.category}</span>
                                  {biz.verified && (
                                    <span className="inline-flex items-center gap-1 text-[#8c6419] font-bold">
                                      <CheckCircle2 className="w-3.5 h-3.5 text-[#C8792C]" /> Verified
                                    </span>
                                  )}
                                </div>
                                <Link href={`/businesses/${biz.slug}`}>
                                  <h3 className="hover:text-[#8c6419] transition-colors">{biz.name}</h3>
                                </Link>
                              </div>
                              <button
                                type="button"
                                onClick={() => void handleFollow(biz.id)}
                                className={`px-3 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                                  isFollowing
                                    ? 'bg-[#faf4e6] text-[#8c6419] border border-[#C8792C]/55'
                                    : 'bg-[#584632] text-[#f7e8bf] hover:bg-[#1a3666]'
                                }`}
                              >
                                {isFollowing ? 'Following' : 'Follow'}
                              </button>
                            </div>
                            <p>
                              {biz.description ||
                                'Verified local partner ready to serve your neighbourhood.'}
                            </p>
                            <div className="listing-bottom">
                              <span>
                                <MapPin className="w-3.5 h-3.5 text-[#C8792C]" />
                                <span className="truncate max-w-[160px]">
                                  {biz.address ? `${biz.address}, ` : ''}
                                  {biz.city}
                                </span>
                              </span>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSelectedBusinessForEnquiry({
                                      id: biz.id,
                                      name: biz.name,
                                      category: biz.category,
                                    })
                                  }
                                  className="px-3 py-1.5 rounded-md bg-gradient-to-r from-[#F4D9A0] to-[#C8792C] text-[#1b130e] text-[11px] font-bold hover:brightness-105 cursor-pointer"
                                >
                                  Enquire
                                </button>
                                {biz.phone && (
                                  <a
                                    href={`tel:${biz.phone}`}
                                    className="px-2.5 py-1.5 rounded-md border border-[#584632]/20 text-[#584632] text-[11px] font-semibold hover:bg-[#faf4e6]"
                                  >
                                    <Phone className="w-3 h-3" />
                                  </a>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* 2. Published Merchant Video Reels */}
            {(activeTab === 'all' || activeTab === 'videos') && (
              <section>
                <div className="flex items-center justify-between mb-5">
                  <div className="flex items-center gap-2.5">
                    <Video className="w-5 h-5 text-[#C8792C]" />
                    <h2 className="text-xl font-bold tracking-tight text-[#584632]">
                      Merchant Video Reels ({filteredVideos.length})
                    </h2>
                  </div>
                  <Link href="/videos" className="text-arrow">
                    Full Video Player <ArrowRight size={13} />
                  </Link>
                </div>

                {filteredVideos.length === 0 ? (
                  <div className="premium-empty">
                    <Video size={34} strokeWidth={1.2} />
                    <h3>No merchant reels published yet</h3>
                    <p>
                      Merchants can share product showcases, workshop walkthroughs, and local offers for nearby customers.
                    </p>
                    <div>
                      <Link href="/videos" className="premium-button">
                        Explore Reels <ArrowRight size={15} />
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                    {filteredVideos.map((vid) => (
                      <Link
                        key={vid.id}
                        href={`/videos?reel=${encodeURIComponent(vid.id)}`}
                        className="bg-[#584632] rounded-2xl overflow-hidden relative aspect-[9/16] max-h-[420px] shadow-xl flex flex-col justify-end border border-[#C8792C]/35 group"
                      >
                        {vid.videoUrl && !/\.(jpg|jpeg|png|webp)$/i.test(vid.videoUrl) ? (
                          <video
                            src={vid.videoUrl}
                            poster={vid.thumbnailUrl || undefined}
                            className="absolute inset-0 w-full h-full object-cover"
                            controls
                            playsInline
                          />
                        ) : (
                          <img
                            src={vid.thumbnailUrl || vid.videoUrl || '/images/catalog/electronics-daikin-ac.webp'}
                            alt={vid.title}
                            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        )}
                        <div className="relative z-10 p-3.5 bg-gradient-to-t from-[#584632]/95 via-[#584632]/45 to-transparent pointer-events-none">
                          <span className="text-[10px] font-bold text-[#1b130e] bg-[#F4D9A0] px-2 py-0.5 rounded">
                            {vid.merchantName || 'Needora Partner'}
                          </span>
                          <h4 className="text-white text-xs font-bold truncate mt-1">{vid.title}</h4>
                          <p className="text-[#e8dfd2] text-[11px] truncate">{vid.caption}</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* 3. Community Posts */}
            {(activeTab === 'all' || activeTab === 'posts') && (
              <section>
                <div className="flex items-center justify-between mb-5">
                  <div className="flex items-center gap-2.5">
                    <Sparkles className="w-5 h-5 text-[#C8792C]" />
                    <h2 className="text-xl font-bold tracking-tight text-[#584632]">
                      Local Merchant Updates &amp; Posts ({posts.length})
                    </h2>
                  </div>
                  <Link href="/shops" className="text-arrow">
                    Browse Shops <ArrowRight size={13} />
                  </Link>
                </div>

                {posts.length === 0 ? (
                  <div className="premium-empty">
                    <Sparkles size={34} strokeWidth={1.2} />
                    <h3>No merchant announcements yet</h3>
                    <p>
                      Approved local stores and service partners share seasonal offers and fresh arrivals here for nearby residents.
                    </p>
                    <div>
                      <Link href="/shops" className="premium-button">
                        Explore Local Shops <ArrowRight size={15} />
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="max-w-2xl space-y-4">
                    {posts.map((post) => {
                      const isLiked = post.likes.includes(currentUser?.id || 'guest_user');
                      return (
                        <div key={post.id} className="nd-3d-card rounded-2xl p-5">
                          <div className="mb-3">
                            <h4 className="font-bold text-[#584632] text-sm">{post.businessName}</h4>
                            <span className="text-[10px] text-[#6E5A47]">
                              By {post.authorName} · {new Date(post.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="text-sm text-[#2D2116] mb-4 whitespace-pre-line">{post.content}</p>
                          {post.imageUrl && (
                            <div className="mb-4 rounded-xl overflow-hidden max-h-80 bg-[#FAF3E3] border border-[#584632]/15">
                              <img src={post.imageUrl} alt="Post attachment" className="w-full h-full object-cover" />
                            </div>
                          )}
                          <div className="flex items-center gap-4 pt-3 border-t border-[#584632]/15 text-xs text-[#6E5A47]">
                            <button
                              type="button"
                              onClick={() => void handleLikePost(post.id)}
                              className={`flex items-center gap-1.5 font-semibold cursor-pointer ${
                                isLiked ? 'text-[#8c6419]' : 'hover:text-[#584632]'
                              }`}
                            >
                              <Heart className={`w-4 h-4 ${isLiked ? 'fill-[#C8792C] text-[#C8792C]' : ''}`} />
                              <span>{post.likes.length} Likes</span>
                            </button>
                            <div className="flex items-center gap-1.5 font-semibold">
                              <MessageCircle className="w-4 h-4" />
                              <span>{post.comments.length} Comments</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}
          </div>
        </div>
      </main>

      {selectedBusinessForEnquiry && (
        <BookingModal
          isOpen={true}
          onClose={() => setSelectedBusinessForEnquiry(null)}
          serviceName={selectedBusinessForEnquiry.name}
          category={selectedBusinessForEnquiry.category}
          providerName={selectedBusinessForEnquiry.name}
        />
      )}

      <Footer />
    </div>
  );
}
