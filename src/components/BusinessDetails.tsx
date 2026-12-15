'use client';



import React, { useState, useEffect } from 'react';

import Link from 'next/link';

import { useRouter } from 'next/navigation';

import { 

  ArrowLeft, 

  MapPin, 

  Phone, 

  Share2, 

  Heart, 

  CheckCircle, 

  Clock, 

  Store, 

  MessageSquare, 

  Send, 

  Star, 

  ExternalLink, 

  Play, 

  Sparkles,

  ShieldCheck,

  Tag

} from 'lucide-react';

import Header from '@/components/Header';

import Footer from '@/components/Footer';

import BookingModal from '@/components/BookingModal';
import GoogleMapsView from '@/components/maps/GoogleMapsView';

import { 

  getStoredBusinesses, 

  getStoredVideos, 

  toggleFollowMerchant, 

  toggleSaveBusiness, 

  getCurrentUser, 

  StoredBusiness, 

  StoredVideo 

} from '@/lib/storage';



export default function BusinessDetails({businessId}:{businessId:string}) {
  const router=useRouter();
  const [error, setError] = useState('');

  const [business, setBusiness] = useState<StoredBusiness | null>(null);

  const [reels, setReels] = useState<StoredVideo[]>([]);

  const [currentUser, setCurrentUser] = useState(getCurrentUser());

  const [isFollowing, setIsFollowing] = useState(false);

  const [isSaved, setIsSaved] = useState(false);

  const [enquiryModalOpen, setEnquiryModalOpen] = useState(false);

  const [selectedVideo, setSelectedVideo] = useState<StoredVideo | null>(null);

  const [copied, setCopied] = useState(false);



  useEffect(() => {

    const controller = new AbortController();

    setBusiness(null);

    Promise.all([

      fetch('/api/businesses/' + encodeURIComponent(businessId), { signal: controller.signal }).then(async response => {

        const data = await response.json();

        if (!response.ok) throw new Error(data.error || 'Unable to load business.');

        return data.business;

      }),

      fetch('/api/videos?merchantId=' + encodeURIComponent(businessId), { signal: controller.signal }).then(response => response.json()),

    ]).then(([row, videos]) => {

      const branch = row.branches[0] || {};

      setBusiness({
        ...row,
        category: row.category?.name || row.primary_category || '',
        city: branch.city || row.city || 'Nidamanuru',
        pincode: branch.pincode || row.pincode || '',
        address: branch.address || row.address_line || '',
        phone: branch.phone || row.contact_phone || '',
        ownerName: row.legal_name || row.ownerName || 'Verified Store Owner',
        status: 'active',
        latitude: branch.latitude ?? row.latitude ?? 16.4326,
        longitude: branch.longitude ?? row.longitude ?? 80.6542,
        coverImage: row.coverImage || row.cover_image_url || row.logo_url || row.profile_image_url || undefined,
        hours: row.hours || row.working_hours || '09:00 AM - 09:00 PM',
        followersCount: row.followersCount || 0,
      });

      setReels(videos.data || []);

    }).catch(error => { if (!controller.signal.aborted) setError(error.message); });

    return () => controller.abort();

  }, [businessId]);



  useEffect(() => {

    const loadIdentity = () => {

      const user = getCurrentUser();

      setCurrentUser(user);

      setIsFollowing(Boolean(user?.following.includes(businessId)));

      setIsSaved(Boolean(user?.savedBusinesses.includes(businessId)));

    };

    loadIdentity();

    window.addEventListener('needora_storage_update', loadIdentity);

    return () => window.removeEventListener('needora_storage_update', loadIdentity);

  }, [businessId]);



  const [notice, setNotice] = useState('');

  if (!business) {
    return (
      <div className="premium-site min-h-screen text-[#ecfdf5] flex flex-col">
        <Header />
        {error && <p role="alert" className="bg-rose-500/15 border-b border-rose-400/30 p-4 text-sm text-rose-200">{error}</p>}
        <div className="flex-1 flex items-center justify-center p-8">
          {error ? <p role="alert" className="text-rose-200">{error}</p> : <p className="text-[#9ecbb5]">Loading business…</p>}
        </div>
        <Footer />
      </div>
    );
  }

  const handleFollow = async () => {
    try {
      const res = await fetch('/api/account/saved', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'follow', entityType: 'retailer', entityId: business.id, value: !isFollowing }),
      });
      if (res.ok) {
        const next = !isFollowing;
        setIsFollowing(next);
        setBusiness(prev => prev ? { ...prev, followersCount: Math.max(0, (prev.followersCount || 0) + (next ? 1 : -1)) } : null);
        setNotice(next ? `Now following ${business.name}.` : `Unfollowed ${business.name}.`);
      } else if (res.status === 401) {
        router.push('/login?next=' + encodeURIComponent(window.location.pathname));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to follow retailer.');
    }
  };

  const handleSave = async () => {
    try {
      const res = await fetch('/api/account/saved', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save', entityType: 'retailer', entityId: business.id, value: !isSaved }),
      });
      if (res.ok) {
        setIsSaved(!isSaved);
      } else {
        setIsSaved(await toggleSaveBusiness(business.id));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save retailer.');
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: `${business.name} on Needora`,
        text: `Discover ${business.name} - ${business.category} in ${business.city}. Send a direct enquiry on Needora!`,
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const storeProducts: Array<Record<string, any>> = Array.isArray((business as any).products) ? (business as any).products : [];

  return (
    <div className="premium-site min-h-screen text-[#ecfdf5] flex flex-col">
      <Header />
      {error && <p role="alert" className="bg-rose-500/15 border-b border-rose-400/30 p-4 text-sm text-rose-200">{error}</p>}
      {notice && (
        <div role="status" className="bg-emerald-500/15 border-b border-emerald-400/30 px-4 py-3 text-center text-xs font-semibold text-[#d9fceb]">
          {notice} <Link href="/my-enquiries" className="underline text-[#34d399] ml-2">Open My Enquiries →</Link>
        </div>
      )}

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <div className="flex items-center justify-between text-xs text-[#9ecbb5]">
          <Link href="/shops" className="hover:text-[#ecfdf5] flex items-center gap-1 font-semibold">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Local Shops &amp; Partners
          </Link>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSave}
              className={`p-2 rounded-xl border transition-all cursor-pointer ${
                isSaved ? 'bg-rose-500/20 text-rose-300 border-rose-400/40' : 'bg-white/[0.06] text-[#9ecbb5] border-emerald-400/25 hover:bg-white/[0.12]'
              }`}
              title="Bookmark Business"
            >
              <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="p-2 rounded-xl border border-emerald-400/25 bg-white/[0.06] hover:bg-white/[0.12] text-[#9ecbb5] transition-all cursor-pointer"
              title="Share Profile"
            >
              <Share2 className="w-4 h-4" />
            </button>
            {copied && <span className="text-[#34d399] font-bold text-xs">Link copied!</span>}
          </div>
        </div>

        <div className="nd-3d-surface rounded-3xl overflow-hidden">
          <div className="h-48 sm:h-64 bg-gradient-to-br from-[#062d20] via-[#0c4a35] to-[#041d15] relative overflow-hidden">
            {business.coverImage && (
              <img
                src={business.coverImage}
                alt={business.name}
                className="absolute inset-0 w-full h-full object-cover opacity-55"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#03140e]/95 via-[#041f16]/45 to-transparent" />
            <div className="absolute bottom-4 left-6 right-6 flex items-end justify-between">
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-[#052319] shadow-xl border-2 border-emerald-400/40 flex items-center justify-center font-display font-bold text-2xl text-[#34d399] overflow-hidden">
                  {business.coverImage ? (
                    <img src={business.coverImage} alt={business.name} className="w-full h-full object-cover" />
                  ) : (
                    business.name.slice(0, 1)
                  )}
                </div>
                <div className="text-white drop-shadow-md pb-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="font-display text-xl sm:text-3xl font-bold">{business.name}</h1>
                    {business.verified && (
                      <span className="glass-badge text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" />
                        <span>Verified Store</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-[#a8d5be] mt-1">{business.category}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleFollow}
                className={`hidden sm:inline-flex px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                  isFollowing
                    ? 'bg-emerald-500/25 border-emerald-400/45 text-[#ecfdf5]'
                    : 'bg-white/[0.12] border-white/25 text-white hover:bg-white/[0.2] backdrop-blur-md'
                }`}
              >
                {isFollowing ? 'Following ✓' : '+ Follow Merchant'}
              </button>
            </div>
          </div>

          <div className="p-4 sm:p-6 bg-white/[0.03] border-b border-emerald-400/15 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[#c8e7d7]">
              <MapPin className="w-4 h-4 text-[#34d399] shrink-0" />
              <span>{business.address}, {business.city} ({business.pincode})</span>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setEnquiryModalOpen(true)}
                className="nd-3d-btn flex-1 sm:flex-none px-5 py-2.5 font-bold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Send Free Enquiry</span>
              </button>

              <a
                href={`tel:${business.phone}`}
                className="px-4 py-2.5 bg-white/[0.06] hover:bg-white/[0.12] text-[#ecfdf5] border border-emerald-400/25 font-bold text-xs rounded-xl transition-all flex items-center gap-1.5"
              >
                <Phone className="w-3.5 h-3.5 text-[#34d399]" />
                <span>Call Store</span>
              </a>

              <a
                href={`https://wa.me/91${business.phone.replace(/[^0-9]/g, '').slice(-10)}?text=${encodeURIComponent(`Hi ${business.name}, I discovered your store on Needora and would like to enquire about your services.`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 bg-emerald-500/20 hover:bg-emerald-500/30 text-[#d9fceb] border border-emerald-400/35 font-bold text-xs rounded-xl transition-all flex items-center gap-1.5"
              >
                <span>WhatsApp</span>
              </a>

              <a
                href={
                  (business as any).latitude && (business as any).longitude
                    ? `https://www.google.com/maps/dir/?api=1&destination=${(business as any).latitude},${(business as any).longitude}`
                    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${business.name} ${business.address} ${business.city}`)}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex px-3 py-2.5 bg-white/[0.06] hover:bg-white/[0.12] text-[#c8e7d7] border border-emerald-400/25 font-semibold text-xs rounded-xl transition-all items-center gap-1"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Directions</span>
              </a>
            </div>
          </div>

          <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="md:col-span-2 space-y-6">
              <div>
                <h3 className="font-display font-bold text-[#ecfdf5] text-base mb-2">About {business.name}</h3>
                <p className="text-xs sm:text-sm text-[#c8e7d7] leading-relaxed whitespace-pre-line">
                  {business.description}
                </p>
              </div>

              <div className="p-4 bg-emerald-500/10 border border-emerald-400/25 rounded-2xl flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[#34d399] shrink-0 mt-0.5" />
                <div className="text-xs text-[#c8e7d7]">
                  <span className="font-bold block text-[#34d399]">100% Free Enquiry Guarantee</span>
                  Needora does not charge checkout commission fees. Your enquiry is delivered directly to the store owner via SMS and WhatsApp.
                </div>
              </div>

              {storeProducts.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-display font-bold text-[#ecfdf5] text-base">Available in Store ({storeProducts.length})</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {storeProducts.map((prod) => (
                      <Link
                        key={prod.id}
                        href={'/products/' + (prod.slug || prod.id)}
                        className="nd-3d-card flex items-center gap-3.5 rounded-2xl p-3.5 transition-all"
                      >
                        <img
                          src={prod.images?.[0]?.media?.url || '/images/catalog/electronics-daikin-ac.jpg'}
                          alt={prod.name}
                          className="w-16 h-16 rounded-xl object-cover shrink-0 border border-emerald-400/20"
                        />
                        <div className="min-w-0 flex-1">
                          <h4 className="text-xs font-bold text-[#ecfdf5] line-clamp-2">{prod.name}</h4>
                          <p className="mt-1 text-sm font-bold text-[#34d399]">₹{Number(prod.indicativePrice || 0).toLocaleString('en-IN')}</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h3 className="font-display font-bold text-[#ecfdf5] text-base mb-3">Popular Services & Specialties</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    'Custom Consultations & On-Site Estimates',
                    'Direct Store Walk-in & Inspection',
                    'Quality Warranties & Verified Staff',
                    'Fast Local Delivery & Responsive After-Sales'
                  ].map((srv, idx) => (
                    <div key={idx} className="p-3 bg-white/[0.04] border border-emerald-400/20 rounded-xl text-xs text-[#d9fceb] flex items-center gap-2">
                      <Tag className="w-3.5 h-3.5 text-[#34d399] shrink-0" />
                      <span>{srv}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="bg-white/[0.04] p-5 rounded-2xl border border-emerald-400/20 space-y-3">
                <h4 className="font-bold text-xs uppercase tracking-wider text-[#84d8ae]">Business Info</h4>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#9ecbb5]">Working Hours:</span>
                  <span className="font-bold text-[#ecfdf5]">{business.hours || '09:00 AM - 09:00 PM'}</span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#9ecbb5]">Owner / Manager:</span>
                  <span className="font-bold text-[#ecfdf5]">{business.ownerName || 'Verified Store Owner'}</span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#9ecbb5]">Primary Phone:</span>
                  <span className="font-mono font-bold text-[#34d399]">{business.phone}</span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#9ecbb5]">Community Followers:</span>
                  <span className="font-bold text-[#ecfdf5]">{business.followersCount} Followers</span>
                </div>

                {business.gstin && (
                  <div className="flex items-center justify-between text-xs pt-1 border-t border-emerald-400/15">
                    <span className="text-[#9ecbb5]">GSTIN Registered:</span>
                    <span className="font-mono text-[11px] font-bold text-[#ecfdf5]">{business.gstin}</span>
                  </div>
                )}
              </div>

              <GoogleMapsView
                mode="directory"
                heightClass="h-48"
                markers={[
                  {
                    id: business.id,
                    name: business.name,
                    category: business.category || 'Local Business',
                    address: business.address || '',
                    city: business.city || 'Nidamanuru',
                    latitude: Number((business as any).latitude || 16.5262),
                    longitude: Number((business as any).longitude || 80.7066),
                    businessType: 'retailer',
                    verified: business.verified,
                  },
                ]}
              />
            </div>
          </div>
        </div>

        {reels.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-[#ecfdf5]">Featured Video Reels from {business.name}</h3>
                <p className="text-xs text-[#9ecbb5]">Watch authentic store walkthroughs and seasonal demonstrations</p>
              </div>
              <Link href="/videos" className="text-xs font-bold text-[#34d399] hover:underline">
                Explore All Reels →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {reels.map(reel => (
                <div
                  key={reel.id}
                  onClick={() => setSelectedVideo(reel)}
                  className="nd-3d-card group relative h-64 rounded-2xl overflow-hidden cursor-pointer flex flex-col justify-between p-3"
                >
                  {reel.videoUrl && !/\.(jpg|jpeg|png|webp)$/i.test(reel.videoUrl) ? (
                    <video src={reel.videoUrl} poster={reel.thumbnailUrl || undefined} className="absolute inset-0 w-full h-full object-cover" muted playsInline />
                  ) : (
                    <img src={reel.thumbnailUrl || reel.videoUrl || '/images/catalog/electronics-daikin-ac.jpg'} alt={reel.title} className="absolute inset-0 w-full h-full object-cover" />
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-[#03140e] via-[#041d15]/30 to-black/30 pointer-events-none" />

                  <div className="relative z-10 flex justify-end">
                    {reel.isPremium && (
                      <span className="glass-badge font-bold text-[9px] px-2 py-0.5 rounded-full">
                        FEATURED
                      </span>
                    )}
                  </div>

                  <div className="relative z-10 flex items-center justify-center my-auto pointer-events-none">
                    <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-md group-hover:bg-[#10b981] text-white flex items-center justify-center transition-all">
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    </div>
                  </div>

                  <div className="relative z-10 text-white">
                    <h4 className="text-xs font-bold line-clamp-2">{reel.title}</h4>
                    <span className="text-[10px] text-[#9ecbb5]">{reel.views || 120} views</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      <BookingModal
        isOpen={enquiryModalOpen}
        businessId={business.id}
        businessName={business.name}
        category={business.category}
        onClose={() => setEnquiryModalOpen(false)}
        onOrderPlaced={() => {
          setEnquiryModalOpen(false);
          setNotice(`Your enquiry was saved for ${business.name}. Track its status in My Enquiries.`);
        }}
      />

      <Footer />
    </div>
  );
}