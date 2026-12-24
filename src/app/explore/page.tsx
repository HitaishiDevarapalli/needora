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
import { CATEGORIES } from '@/lib/catalog/taxonomy';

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
                className="inline-flex items-center gap-2 rounded-full border border-[#0B7268]/55 bg-[#062B2A] px-4 py-2.5 text-xs font-bold text-[#E3F1EC] hover:bg-[#0A3B39] transition"
              >
                <MapPin size={15} className="text-[#E3F1EC]" /> Open Live Google Map
              </Link>
              <span className="directory-stamp">
                <Compass size={30} strokeWidth={1} />
                <small>LOOK LOCAL.<br />FIND MORE.</small>
              </span>
            </div>
          </div>

          {actionError && (
            <div role="alert" className="mb-5 rounded-xl bg-blue-50 border border-blue-200 px-4 py-3 text-xs font-semibold text-blue-800">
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
                  ? 'bg-[#062B2A] text-[#E3F1EC] border-[#062B2A]'
                  : 'bg-white text-[#2C4643] border-[#062B2A]/20 hover:border-[#0B7268] hover:bg-[#F5F8F6]'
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
                    ? 'bg-[#062B2A] text-[#E3F1EC] border-[#062B2A]'
                    : 'bg-white text-[#2C4643] border-[#062B2A]/20 hover:border-[#0B7268] hover:bg-[#F5F8F6]'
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
                    <Store className="w-5 h-5 text-[#0B7268]" />
                    <h2 className="text-xl font-bold tracking-tight text-[#062B2A]">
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
                                    <span className="inline-flex items-center gap-1 text-[#095A54] font-bold">
                                      <CheckCircle2 className="w-3.5 h-3.5 text-[#0B7268]" /> Verified
                                    </span>
                                  )}
                                </div>
                                <Link href={`/businesses/${biz.slug}`}>
                                  <h3 className="hover:text-[#095A54] transition-colors">{biz.name}</h3>
                                </Link>
                              </div>
                              <button
                                type="button"
                                onClick={() => void handleFollow(biz.id)}
                                className={`px-3 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                                  isFollowing
                                    ? 'bg-[#F5F8F6] text-[#095A54] border border-[#0B7268]/55'
                                    : 'bg-[#062B2A] text-[#E3F1EC] hover:bg-[#0A3B39]'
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
                                <MapPin className="w-3.5 h-3.5 text-[#0B7268]" />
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
                                  className="px-3 py-1.5 rounded-md bg-gradient-to-r from-[#E3F1EC] to-[#0B7268] text-[#062B2A] text-[11px] font-bold hover:brightness-105 cursor-pointer"
                                >
                                  Enquire
                                </button>
                                {biz.phone && (
                                  <a
                                    href={`tel:${biz.phone}`}
                                    className="px-2.5 py-1.5 rounded-md border border-[#062B2A]/20 text-[#062B2A] text-[11px] font-semibold hover:bg-[#F5F8F6]"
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
                    <Video className="w-5 h-5 text-[#0B7268]" />
                    <h2 className="text-xl font-bold tracking-tight text-[#062B2A]">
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
                        className="bg-[#062B2A] rounded-2xl overflow-hidden relative aspect-[9/16] max-h-[420px] shadow-xl flex flex-col justify-end border border-[#0B7268]/35 group"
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
                        <div className="relative z-10 p-3.5 bg-gradient-to-t from-[#062B2A]/95 via-[#062B2A]/45 to-transparent pointer-events-none">
                          <span className="text-[10px] font-bold text-[#062B2A] bg-[#E3F1EC] px-2 py-0.5 rounded">
                            {vid.merchantName || 'Needora Partner'}
                          </span>
                          <h4 className="text-white text-xs font-bold truncate mt-1">{vid.title}</h4>
                          <p className="text-[#D2D9E8] text-[11px] truncate">{vid.caption}</p>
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
                    <Sparkles className="w-5 h-5 text-[#0B7268]" />
                    <h2 className="text-xl font-bold tracking-tight text-[#062B2A]">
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
                            <h4 className="font-bold text-[#062B2A] text-sm">{post.businessName}</h4>
                            <span className="text-[10px] text-[#546C68]">
                              By {post.authorName} · {new Date(post.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="text-sm text-[#2C4643] mb-4 whitespace-pre-line">{post.content}</p>
                          {post.imageUrl && (
                            <div className="mb-4 rounded-xl overflow-hidden max-h-80 bg-[#F5F8F6] border border-[#062B2A]/15">
                              <img src={post.imageUrl} alt="Post attachment" className="w-full h-full object-cover" />
                            </div>
                          )}
                          <div className="flex items-center gap-4 pt-3 border-t border-[#062B2A]/15 text-xs text-[#546C68]">
                            <button
                              type="button"
                              onClick={() => void handleLikePost(post.id)}
                              className={`flex items-center gap-1.5 font-semibold cursor-pointer ${
                                isLiked ? 'text-[#095A54]' : 'hover:text-[#062B2A]'
                              }`}
                            >
                              <Heart className={`w-4 h-4 ${isLiked ? 'fill-[#0B7268] text-[#0B7268]' : ''}`} />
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
