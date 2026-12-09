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



  if (!business) {

    return (

      <div className="min-h-screen bg-slate-50 flex flex-col">

        <Header />

      {error && <p role="alert" className="bg-red-50 p-4 text-sm text-red-700">{error}</p>}

        <div className="flex-1 flex items-center justify-center p-8">

          {error ? <p role="alert" className="text-red-700">{error}</p> : <p>Loading business…</p>}

        </div>

        <Footer />

      </div>

    );

  }



  const handleFollow = async () => {

    if (!currentUser) {

      alert('Please sign in to follow this merchant.');

      return;

    }

    try {

    const newStatus = await toggleFollowMerchant(business.id, currentUser.id);

    setIsFollowing(newStatus);

    setBusiness(prev => prev ? { ...prev, followersCount: Math.max(0, (prev.followersCount || 0) + (newStatus ? 1 : -1)) } : null);

    } catch (error) { setError(error instanceof Error ? error.message : 'Unable to follow retailer.'); }

  };



  const handleSave = async () => {

    try { setIsSaved(await toggleSaveBusiness(business.id)); }

    catch (error) { setError(error instanceof Error ? error.message : 'Unable to save retailer.'); }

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



  return (
    <div className="premium-site min-h-screen bg-[#faf9f5] text-[#182b2a] flex flex-col">
      <Header />
      {error && <p role="alert" className="bg-red-50 p-4 text-sm text-red-700">{error}</p>}

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between text-xs text-[#687761]">
          <Link href="/shops" className="hover:text-[#183f36] flex items-center gap-1 font-semibold">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Local Shops &amp; Partners
          </Link>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSave}
              className={`p-2 rounded-xl border transition-all cursor-pointer ${
                isSaved ? 'bg-rose-50 text-rose-600 border-rose-200' : 'bg-white text-[#687761] border-[#e5e7df] hover:bg-[#f5f4ec]'
              }`}
              title="Bookmark Business"
            >
              <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="p-2 rounded-xl border border-[#e5e7df] bg-white hover:bg-[#f5f4ec] text-[#687761] transition-all cursor-pointer"
              title="Share Profile"
            >
              <Share2 className="w-4 h-4" />
            </button>
            {copied && <span className="text-[#183f36] font-bold text-xs">Link copied!</span>}
          </div>
        </div>

        {/* Business Hero Banner */}
        <div className="bg-white rounded-3xl border border-[#e5e7df] overflow-hidden shadow-xs">
          {/* Cover Header — Needora Beige & Forest Green Theme */}
          <div className="h-48 sm:h-64 bg-gradient-to-br from-[#183f36] via-[#214f44] to-[#122f28] relative overflow-hidden">
            {business.coverImage && (
              <img
                src={business.coverImage}
                alt={business.name}
                className="absolute inset-0 w-full h-full object-cover opacity-50"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#122f28]/85 via-[#183f36]/45 to-transparent" />
            <div className="absolute bottom-4 left-6 right-6 flex items-end justify-between">
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-[#faf9f5] shadow-xl border-4 border-white flex items-center justify-center font-display font-bold text-2xl text-[#183f36] overflow-hidden">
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
                      <span className="bg-[#eef3e8] text-[#183f36] text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-sm">
                        <CheckCircle className="w-3 h-3" />
                        <span>Verified Store</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-[#dce6d5] mt-1">{business.category}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleFollow}
                className={`hidden sm:inline-flex px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer ${
                  isFollowing
                    ? 'bg-white/20 text-white hover:bg-white/30 backdrop-blur-md'
                    : 'bg-[#faf9f5] text-[#183f36] hover:bg-[#eef3e8]'
                }`}
              >
                {isFollowing ? 'Following' : '+ Follow Merchant'}
              </button>
            </div>
          </div>

          {/* Quick Actions Strip */}
          <div className="p-4 sm:p-6 bg-[#f5f4ec] border-b border-[#e5e7df] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[#4f5d55]">
              <MapPin className="w-4 h-4 text-[#183f36] shrink-0" />
              <span>{business.address}, {business.city} ({business.pincode})</span>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              {/* Direct Free Enquiry CTA */}
              <button
                type="button"
                onClick={() => setEnquiryModalOpen(true)}
                className="flex-1 sm:flex-none px-5 py-2.5 bg-[#183f36] hover:bg-[#102c25] text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Send Free Enquiry</span>
              </button>

              {/* Direct Phone Call */}
              <a
                href={`tel:${business.phone}`}
                className="px-4 py-2.5 bg-white hover:bg-[#faf9f5] text-[#182b2a] border border-[#dce1d2] font-bold text-xs rounded-xl transition-all flex items-center gap-1.5"
              >
                <Phone className="w-3.5 h-3.5 text-[#183f36]" />
                <span>Call Store</span>
              </a>

              {/* Direct WhatsApp */}
              <a
                href={`https://wa.me/91${business.phone.replace(/[^0-9]/g, '').slice(-10)}?text=${encodeURIComponent(`Hi ${business.name}, I discovered your store on Needora and would like to enquire about your services.`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 bg-[#eef5ea] hover:bg-[#dfebd8] text-[#183f36] border border-[#c7d6c0] font-bold text-xs rounded-xl transition-all flex items-center gap-1.5"
              >
                <span>WhatsApp</span>
              </a>

              {/* Get Directions */}
              <a
                href={
                  (business as any).latitude && (business as any).longitude
                    ? `https://www.google.com/maps/dir/?api=1&destination=${(business as any).latitude},${(business as any).longitude}`
                    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${business.name} ${business.address} ${business.city}`)}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex px-3 py-2.5 bg-white hover:bg-[#faf9f5] text-[#4f5d55] border border-[#dce1d2] font-semibold text-xs rounded-xl transition-all items-center gap-1"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Directions</span>
              </a>
            </div>
          </div>

          {/* Details Body */}
          <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="md:col-span-2 space-y-6">
              <div>
                <h3 className="font-display font-bold text-[#182b2a] text-base mb-2">About {business.name}</h3>
                <p className="text-xs sm:text-sm text-[#4f5d55] leading-relaxed whitespace-pre-line">
                  {business.description}
                </p>
              </div>

              {/* Verified Business Guarantees */}
              <div className="p-4 bg-[#eef5ea] border border-[#d8e6c9] rounded-2xl flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[#183f36] shrink-0 mt-0.5" />
                <div className="text-xs text-[#182b2a]">
                  <span className="font-bold block text-[#183f36]">100% Free Enquiry Guarantee</span>
                  Needora does not charge checkout payments or commission fees. Your enquiry is delivered directly to the store owner via SMS and WhatsApp.
                </div>
              </div>

              {/* Services & Offerings Preview */}
              <div>
                <h3 className="font-display font-bold text-[#182b2a] text-base mb-3">Popular Services & Specialties</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    'Custom Consultations & On-Site Estimates',
                    'Direct Store Walk-in & Inspection',
                    'Quality Warranties & Verified Staff',
                    'Fast Local Delivery & Responsive After-Sales'
                  ].map((srv, idx) => (
                    <div key={idx} className="p-3 bg-[#faf9f5] border border-[#e5e7df] rounded-xl text-xs text-[#182b2a] flex items-center gap-2">
                      <Tag className="w-3.5 h-3.5 text-[#183f36] shrink-0" />
                      <span>{srv}</span>
                    </div>
                  ))}
                </div>

              </div>

            </div>



            {/* Sidebar Meta Info */}
            <div className="space-y-4">
              <div className="bg-[#faf9f5] p-5 rounded-2xl border border-[#e5e7df] space-y-3">
                <h4 className="font-bold text-xs uppercase tracking-wider text-[#687761]">Business Info</h4>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#687761]">Working Hours:</span>
                  <span className="font-bold text-[#182b2a]">{business.hours || '09:00 AM - 09:00 PM'}</span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#687761]">Owner / Manager:</span>
                  <span className="font-bold text-[#182b2a]">{business.ownerName || 'Verified Store Owner'}</span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#687761]">Primary Phone:</span>
                  <span className="font-mono font-bold text-[#183f36]">{business.phone}</span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#687761]">Community Followers:</span>
                  <span className="font-bold text-[#182b2a]">{business.followersCount} Followers</span>
                </div>

                {business.gstin && (
                  <div className="flex items-center justify-between text-xs pt-1 border-t border-[#e5e7df]">
                    <span className="text-[#687761]">GSTIN Registered:</span>
                    <span className="font-mono text-[11px] font-bold text-[#182b2a]">{business.gstin}</span>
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
                    latitude: Number((business as any).latitude || 16.4326),
                    longitude: Number((business as any).longitude || 80.6542),
                    businessType: 'retailer',
                    verified: business.verified,
                  },
                ]}
              />
            </div>
          </div>
        </div>

        {/* Store Video Reels Showcase */}
        {reels.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-[#182b2a]">Featured Video Reels from {business.name}</h3>
                <p className="text-xs text-[#687761]">Watch authentic store walkthroughs and seasonal demonstrations</p>
              </div>
              <Link href="/videos" className="text-xs font-bold text-[#183f36] hover:underline">
                Explore All Reels →
              </Link>
            </div>



            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">

              {reels.map(reel => (

                <div

                  key={reel.id}

                  onClick={() => setSelectedVideo(reel)}

                  className="group relative h-64 rounded-2xl overflow-hidden bg-slate-950 shadow-md cursor-pointer flex flex-col justify-between p-3"

                >

                  {reel.videoUrl && !/\.(jpg|jpeg|png|webp)$/i.test(reel.videoUrl) ? (
                    <video src={reel.videoUrl} poster={reel.thumbnailUrl || undefined} className="absolute inset-0 w-full h-full object-cover" muted playsInline />
                  ) : (
                    <img src={reel.thumbnailUrl || reel.videoUrl || '/images/catalog/electronics-daikin-ac.jpg'} alt={reel.title} className="absolute inset-0 w-full h-full object-cover" />
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-[#122f28] via-[#122f28]/30 to-black/30 pointer-events-none" />

                  <div className="relative z-10 flex justify-end">
                    {reel.isPremium && (
                      <span className="bg-[#eef3e8] text-[#183f36] font-bold text-[9px] px-2 py-0.5 rounded-full shadow-sm">
                        FEATURED
                      </span>
                    )}
                  </div>

                  <div className="relative z-10 flex items-center justify-center my-auto pointer-events-none">
                    <div className="w-10 h-10 rounded-full bg-white/30 backdrop-blur-md group-hover:bg-[#183f36] text-white flex items-center justify-center transition-all">
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    </div>
                  </div>



                  <div className="relative z-10 text-white">

                    <h4 className="text-xs font-bold line-clamp-2">{reel.title}</h4>

                    <span className="text-[10px] text-slate-300">{reel.views} views</span>

                  </div>

                </div>

              ))}

            </div>

          </div>

        )}



      </main>



      {/* Enquiry Modal */}

      <BookingModal

        isOpen={enquiryModalOpen}

        businessId={business.id}

        businessName={business.name}

        category={business.category}

        onClose={() => setEnquiryModalOpen(false)}

        onOrderPlaced={() => {

          setEnquiryModalOpen(false);

          alert(`Your enquiry was saved for ${business.name}. You can follow its progress in My Enquiries.`);

        }}

      />



      <Footer />

    </div>

  );

}