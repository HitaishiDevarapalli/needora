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
  CheckCircle2,
  MessageSquare,
  ExternalLink,
  Play,
  ShieldCheck,
  Award,
  X,
  MessageCircle,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BookingModal from '@/components/BookingModal';
import GoogleMapsView from '@/components/maps/GoogleMapsView';
import {
  toggleSaveBusiness,
  getCurrentUser,
  StoredBusiness,
  StoredVideo,
} from '@/lib/storage';

interface StoreProductPreview {
  id: string;
  slug?: string | null;
  name: string;
  indicativePrice?: number | string | null;
  images?: Array<{ media?: { url?: string | null } | null }>;
}

const POPULAR_SPECIALITIES = [
  'Custom Consultations & On-Site Estimates',
  'Direct Store Walk-in & Inspection',
  'Quality Warranties & Verified Staff',
  'Fast Local Delivery & Responsive After-Sales',
];

function BotanicalCornerLeaves({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 180 120"
      fill="none"
      className={className}
    >
      <path
        d="M168 6C136 28 112 58 92 98"
        stroke="#7D8C5B"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M150 20C140 10 124 8 114 14C122 24 138 28 150 20Z"
        fill="#8E9E69"
        fillOpacity="0.45"
      />
      <path
        d="M134 38C121 30 105 31 96 39C106 48 122 48 134 38Z"
        fill="#7D8C5B"
        fillOpacity="0.4"
      />
      <path
        d="M148 34C158 43 166 56 164 68C152 62 144 49 148 34Z"
        fill="#8E9E69"
        fillOpacity="0.42"
      />
      <path
        d="M116 60C102 53 86 55 77 65C89 72 105 71 116 60Z"
        fill="#7D8C5B"
        fillOpacity="0.35"
      />
      <path
        d="M128 56C140 64 148 78 145 90C133 84 125 71 128 56Z"
        fill="#8E9E69"
        fillOpacity="0.36"
      />
    </svg>
  );
}

export default function BusinessDetails({ businessId }: { businessId: string }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [business, setBusiness] = useState<StoredBusiness | null>(null);
  const [reels, setReels] = useState<StoredVideo[]>([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [enquiryModalOpen, setEnquiryModalOpen] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState<StoredVideo | null>(null);
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setBusiness(null);

    Promise.all([
      fetch('/api/businesses/' + encodeURIComponent(businessId), { signal: controller.signal }).then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Unable to load business.');
        return data.business;
      }),
      fetch('/api/videos?merchantId=' + encodeURIComponent(businessId), { signal: controller.signal }).then((response) =>
        response.json()
      ),
    ])
      .then(([row, videos]) => {
        const branch = row.branches?.[0] || {};
        const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        let displayHours = row.hours || row.working_hours || '09:00 AM - 09:00 PM';
        if (row.temporarilyClosed) {
          displayHours = 'Temporarily closed';
        } else if (row.businessHours && typeof row.businessHours === 'object') {
          displayHours = dayNames
            .map((dayName, index) => {
              const hours = row.businessHours[String(index)];
              if (!hours) return null;
              return hours.isClosed ? `${dayName}: Closed` : `${dayName}: ${hours.open}–${hours.close}`;
            })
            .filter(Boolean)
            .join('  |  ');
        }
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
          hours: displayHours,
          followersCount: row.followersCount || 0,
        });
        setReels(videos.previewMode ? [] : videos.data || []);
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Unable to load business.');
        }
      });

    return () => controller.abort();
  }, [businessId]);

  useEffect(() => {
    const loadIdentity = () => {
      const user = getCurrentUser();
      setIsFollowing(Boolean(user?.following.includes(businessId)));
      setIsSaved(Boolean(user?.savedBusinesses.includes(businessId)));
    };

    loadIdentity();
    window.addEventListener('needora_storage_update', loadIdentity);
    return () => window.removeEventListener('needora_storage_update', loadIdentity);
  }, [businessId]);

  if (!business) {
    return (
      <div className="premium-site min-h-screen bg-[#FAF7F0] text-[#2F2116] flex flex-col">
        <Header />
        {error && <p role="alert" className="bg-rose-50 border-b border-rose-200 p-4 text-sm text-rose-800">{error}</p>}
        <div className="flex-1 flex items-center justify-center p-8">
          {error ? <p role="alert" className="text-rose-700">{error}</p> : <p className="text-[#6E5A47]">Loading storefront…</p>}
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
        setBusiness((prev) =>
          prev ? { ...prev, followersCount: Math.max(0, (prev.followersCount || 0) + (next ? 1 : -1)) } : null
        );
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
      navigator
        .share({
          title: `${business.name} on Needora`,
          text: `Discover ${business.name} - ${business.category} in ${business.city}. Send a direct enquiry on Needora!`,
          url: window.location.href,
        })
        .catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const businessRecord = business as StoredBusiness & {
    products?: StoreProductPreview[];
    latitude?: number;
    longitude?: number;
  };
  const storeProducts: StoreProductPreview[] = Array.isArray(businessRecord.products)
    ? businessRecord.products
    : [];
  const addressParts = [business.address, business.city].filter(Boolean).join(', ');
  const fullAddressLine = business.pincode ? `${addressParts} (${business.pincode})` : addressParts;
  const cleanPhoneDigits = (business.phone || '').replace(/[^0-9]/g, '').slice(-10);

  return (
    <div className="premium-site min-h-screen bg-[#FAF7F0] text-[#2F2116] flex flex-col">
      <Header />

      {error && (
        <p role="alert" className="bg-rose-50 border-b border-rose-200 p-4 text-sm text-rose-800">
          {error}
        </p>
      )}
      {notice && (
        <div role="status" className="bg-[#F6EBD5] border-b border-[#D8B982] px-4 py-3 text-center text-xs font-semibold text-[#4A3521]">
          {notice}{' '}
          <Link href="/my-enquiries" className="underline text-[#9A6320] ml-2">
            Open My Enquiries →
          </Link>
        </div>
      )}

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        <div className="flex items-center justify-between text-xs text-[#6E5A47]">
          <Link href="/shops" className="hover:text-[#3A2919] flex items-center gap-1.5 font-semibold transition-colors">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Local Shops &amp; Partners
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSave}
              className={`p-2 rounded-xl border transition-all cursor-pointer ${
                isSaved
                  ? 'bg-rose-50 text-rose-700 border-rose-300'
                  : 'bg-[#FCF8EE] text-[#584632] border-[#E4D7BE] hover:border-[#C8792C]'
              }`}
              title="Bookmark Business"
              aria-label="Bookmark Business"
            >
              <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="p-2 rounded-xl border border-[#E4D7BE] bg-[#FCF8EE] hover:border-[#C8792C] text-[#584632] transition-all cursor-pointer"
              title="Share Storefront"
              aria-label="Share Storefront"
            >
              <Share2 className="w-4 h-4" />
            </button>
            {copied && <span className="text-[#9A6320] font-bold text-xs">Link copied!</span>}
          </div>
        </div>

        {/* Main Elegant Beige Storefront Card */}
        <div className="rounded-[26px] bg-[#FAF4E8] border border-[#E5D8BF] shadow-[0_18px_46px_rgba(88,70,50,0.08)] overflow-hidden">
          {/* Top Elegant Beige Header */}
          <div className="relative overflow-hidden bg-gradient-to-br from-[#F1E2C5] via-[#FAF0DC] to-[#EDDDBB] border-b border-[#E4D4B5] px-5 sm:px-8 py-6 sm:py-7">
            {business.coverImage && (
              <img loading="lazy" decoding="async"
                src={business.coverImage}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover opacity-[0.09] pointer-events-none select-none"
              />
            )}
            <BotanicalCornerLeaves className="pointer-events-none absolute -top-2 -left-3 w-40 h-28 -scale-x-100 opacity-65" />
            <BotanicalCornerLeaves className="pointer-events-none absolute -top-2 right-0 w-44 h-32 opacity-75" />

            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#FFFCF6] shadow-md border-2 border-white flex items-center justify-center font-display font-bold text-2xl text-[#584632] overflow-hidden shrink-0">
                  {business.coverImage ? (
                    <img loading="lazy" decoding="async" src={business.coverImage} alt={business.name} className="w-full h-full object-cover" />
                  ) : (
                    <span>{business.name.slice(0, 1)}</span>
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h1 className="font-display text-xl sm:text-[28px] font-bold tracking-tight text-[#2B1D12] leading-tight">
                      {business.name}
                    </h1>
                    {business.verified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#EAC578] border border-[#C89B4B]/55 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#4A3214] shrink-0">
                        <Award className="w-3 h-3 text-[#7A5117]" />
                        <span>Gold Verified Store</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm font-medium text-[#6C5742] mt-1">
                    {business.category || 'Verified Local Store'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleFollow}
                className={`self-start sm:self-center inline-flex items-center justify-center px-5 py-2.5 rounded-full text-xs font-bold transition-all cursor-pointer shrink-0 shadow-xs ${
                  isFollowing
                    ? 'bg-[#EAC578] border border-[#C89B4B]/60 text-[#3B2814] hover:bg-[#E1B968]'
                    : 'bg-[#584632] border border-[#584632] text-[#FCF6E8] hover:bg-[#433322]'
                }`}
              >
                {isFollowing ? 'Following ✓' : '+ Follow Merchant'}
              </button>
            </div>
          </div>

          {/* Address & Action Bar */}
          <div className="px-5 sm:px-8 py-4 bg-[#FDF9F1] border-b border-[#E9DEC8] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5">
            <div className="flex items-start sm:items-center gap-2 text-xs sm:text-[13px] text-[#4C3A29] font-medium">
              <MapPin className="w-4 h-4 text-[#584632] shrink-0 mt-0.5 sm:mt-0" />
              <span>{fullAddressLine || 'Local Verified Neighbourhood Address'}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
              <button
                type="button"
                onClick={() => setEnquiryModalOpen(true)}
                className="flex-1 sm:flex-none px-4 py-2.5 bg-[#584632] hover:bg-[#433322] text-[#FCF6E8] font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Send Free Enquiry</span>
              </button>

              {business.phone && (
                <a
                  href={`tel:${business.phone}`}
                  className="px-3.5 py-2.5 bg-[#FFFCF6] hover:bg-[#F5EBD7] text-[#3B2B1C] border border-[#DDD0B5] font-semibold text-xs rounded-xl transition-all flex items-center justify-center gap-1.5"
                >
                  <Phone className="w-3.5 h-3.5 text-[#584632]" />
                  <span>Call Store</span>
                </a>
              )}

              {cleanPhoneDigits && (
                <a
                  href={`https://wa.me/91${cleanPhoneDigits}?text=${encodeURIComponent(
                    `Hi ${business.name}, I discovered your store on Needora and would like to enquire about your products.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2.5 bg-[#FFFCF6] hover:bg-[#F5EBD7] text-[#3B2B1C] border border-[#DDD0B5] font-semibold text-xs rounded-xl transition-all flex items-center justify-center gap-1.5"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[#584632]" />
                  <span>WhatsApp</span>
                </a>
              )}

              <a
                href={
                  businessRecord.latitude && businessRecord.longitude
                    ? `https://www.openstreetmap.org/search?query=${businessRecord.latitude},${businessRecord.longitude}`
                    : `https://www.openstreetmap.org/search?query=${encodeURIComponent(
                        `${business.name} ${business.address} ${business.city}`
                      )}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex px-3.5 py-2.5 bg-[#FFFCF6] hover:bg-[#F5EBD7] text-[#3B2B1C] border border-[#DDD0B5] font-semibold text-xs rounded-xl transition-all items-center justify-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#584632]" />
                <span>Directions</span>
              </a>
            </div>
          </div>

          {/* 2-Column Body */}
          <div className="p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-7">
            {/* Left Main Content */}
            <div className="lg:col-span-8 space-y-6">
              <div>
                <h2 className="font-display font-bold text-[#2B1D12] text-lg sm:text-xl mb-2">
                  About {business.name}
                </h2>
                <p className="text-xs sm:text-sm text-[#5F4D3B] leading-relaxed whitespace-pre-line">
                  {business.description ||
                    `${business.name} is a Needora-verified local store serving ${business.city} with quality products and direct merchant support.`}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-[#F4E7CC] border border-[#E2CA9E] flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-[#FCF5E6] border border-[#DEC28F] flex items-center justify-center shrink-0 mt-0.5">
                  <ShieldCheck className="w-4 h-4 text-[#B67022]" />
                </div>
                <div className="text-xs text-[#6A5540] leading-relaxed">
                  <span className="font-bold block text-sm text-[#3A2919] mb-0.5">
                    100% Free Enquiry Guarantee
                  </span>
                  Needora does not charge checkout commission fees. Your enquiry is delivered directly to the store owner via SMS and WhatsApp.
                </div>
              </div>

              {storeProducts.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-display font-bold text-[#2B1D12] text-base sm:text-lg">
                    Available in Store ({storeProducts.length})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {storeProducts.map((prod) => (
                      <Link
                        key={prod.id}
                        href={'/products/' + (prod.slug || prod.id)}
                        className="group flex items-center gap-3 rounded-2xl bg-[#FDF9F2] hover:bg-[#F6ECDA] border border-[#E6DAC1] p-2.5 transition-all shadow-[0_2px_8px_rgba(88,70,50,0.03)]"
                      >
                        <img loading="lazy" decoding="async"
                          src={prod.images?.[0]?.media?.url || '/images/catalog/electronics-daikin-ac.webp'}
                          alt={prod.name}
                          className="w-14 h-14 rounded-xl object-cover shrink-0 border border-[#E6DAC1]"
                        />
                        <div className="min-w-0 flex-1">
                          <h4 className="text-xs sm:text-[13px] font-semibold text-[#2B1D12] group-hover:text-[#584632] line-clamp-2 leading-snug">
                            {prod.name}
                          </h4>
                          <p className="mt-1 text-xs sm:text-sm font-bold text-[#9C631E] tabular-nums">
                            ₹{Number(prod.indicativePrice || 0).toLocaleString('en-IN')}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h3 className="font-display font-bold text-[#2B1D12] text-base sm:text-lg mb-3">
                  Popular Services &amp; Specialities
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {POPULAR_SPECIALITIES.map((srv) => (
                    <div
                      key={srv}
                      className="px-3.5 py-2.5 rounded-full bg-[#F2E7D0]/85 border border-[#E3D3B4] text-xs font-medium text-[#473626] flex items-center gap-2.5"
                    >
                      <span className="w-5 h-5 rounded-full bg-[#E8C57B]/75 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#7A5117]" />
                      </span>
                      <span>{srv}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Sidebar */}
            <div className="lg:col-span-4 space-y-5">
              <div className="rounded-2xl bg-[#FDF9F2] border border-[#E6DAC1] p-5 space-y-3 shadow-[0_4px_16px_rgba(88,70,50,0.04)]">
                <h3 className="font-bold text-xs uppercase tracking-wider text-[#584632] pb-2 border-b border-[#EDE3CE]">
                  Business Info
                </h3>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#6E5A47]">Working Hours:</span>
                  <span className="font-bold text-[#2B1D12] text-right">
                    {business.hours || '09:00 AM - 09:00 PM'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#6E5A47]">Owner / Manager:</span>
                  <span className="font-bold text-[#2B1D12] text-right">
                    {business.ownerName || 'Verified Store Owner'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#6E5A47]">Primary Phone:</span>
                  <span className="font-mono font-bold text-[#584632] text-right">
                    {business.phone || 'Available via Enquiry'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#6E5A47]">Community Followers:</span>
                  <span className="font-bold text-[#2B1D12] text-right">
                    {business.followersCount || 0} Followers
                  </span>
                </div>

                {business.gstin && (
                  <div className="flex items-center justify-between gap-2 text-xs pt-2 border-t border-[#EDE3CE]">
                    <span className="text-[#6E5A47]">GSTIN Registered:</span>
                    <span className="font-mono text-[11px] font-bold text-[#2B1D12] text-right">
                      {business.gstin}
                    </span>
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-[#FDF9F2] border border-[#E6DAC1] p-1.5 shadow-[0_4px_16px_rgba(88,70,50,0.04)]">
                <GoogleMapsView
                  mode="directory"
                  heightClass="h-56"
                  markers={[
                    {
                      id: business.id,
                      name: business.name,
                      category: business.category || 'Local Business',
                      address: business.address || '',
                      city: business.city || 'Nidamanuru',
                      latitude: Number(businessRecord.latitude || 16.5262),
                      longitude: Number(businessRecord.longitude || 80.7066),
                      businessType: 'retailer',
                      verified: business.verified,
                    },
                  ]}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Store Reels Showcase */}
        {reels.length > 0 && (
          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-[#2B1D12]">
                  Featured Video Reels from {business.name}
                </h3>
                <p className="text-xs text-[#6E5A47]">
                  Watch authentic store walkthroughs and seasonal demonstrations
                </p>
              </div>
              <Link href="/videos" className="text-xs font-bold text-[#9A6320] hover:underline">
                Explore All Reels →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {reels.map((reel) => (
                <button
                  key={reel.id}
                  type="button"
                  onClick={() => setSelectedVideo(reel)}
                  className="group relative h-64 rounded-2xl overflow-hidden cursor-pointer flex flex-col justify-between p-3 text-left border border-[#E5D8BF] shadow-xs"
                >
                  {reel.videoUrl && !/\.(jpg|jpeg|png|webp)$/i.test(reel.videoUrl) ? (
                    <video
                      src={reel.videoUrl}
                      poster={reel.thumbnailUrl || undefined}
                      className="absolute inset-0 w-full h-full object-cover"
                      muted
                      playsInline
                    />
                  ) : (
                    <img loading="lazy" decoding="async"
                      src={reel.thumbnailUrl || reel.videoUrl || '/images/catalog/electronics-daikin-ac.webp'}
                      alt={reel.title}
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-[#3B2A1A]/90 via-[#3B2A1A]/25 to-black/20 pointer-events-none" />

                  <div className="relative z-10 flex justify-end w-full">
                    {reel.isPremium && (
                      <span className="rounded-full bg-[#EAC578] text-[#3B2814] font-bold text-[9px] px-2.5 py-0.5">
                        FEATURED
                      </span>
                    )}
                  </div>

                  <div className="relative z-10 flex items-center justify-center my-auto w-full pointer-events-none">
                    <div className="w-10 h-10 rounded-full bg-white/25 backdrop-blur-md group-hover:bg-[#584632] text-white flex items-center justify-center transition-all">
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    </div>
                  </div>

                  <div className="relative z-10 text-white w-full">
                    <h4 className="text-xs font-bold line-clamp-2">{reel.title}</h4>
                    <span className="text-[10px] text-[#F4D9A0]">{reel.views || 120} views</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </main>

      {selectedVideo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={selectedVideo.title}
        >
          <div className="relative w-full max-w-lg rounded-3xl bg-[#FAF4E8] border border-[#E5D8BF] overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E5D8BF]">
              <h4 className="font-bold text-sm text-[#2B1D12] truncate pr-4">{selectedVideo.title}</h4>
              <button
                type="button"
                onClick={() => setSelectedVideo(null)}
                className="p-1.5 rounded-full hover:bg-[#EFE2C6] text-[#584632] cursor-pointer"
                aria-label="Close reel preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-black aspect-[9/14] max-h-[70vh] w-full flex items-center justify-center">
              {selectedVideo.videoUrl && !/\.(jpg|jpeg|png|webp)$/i.test(selectedVideo.videoUrl) ? (
                <video
                  src={selectedVideo.videoUrl}
                  poster={selectedVideo.thumbnailUrl || undefined}
                  controls
                  autoPlay
                  playsInline
                  className="w-full h-full object-contain"
                />
              ) : (
                <img loading="lazy" decoding="async"
                  src={selectedVideo.thumbnailUrl || selectedVideo.videoUrl || '/images/catalog/electronics-daikin-ac.webp'}
                  alt={selectedVideo.title}
                  className="w-full h-full object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}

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
