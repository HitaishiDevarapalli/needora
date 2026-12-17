'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bell,
  Globe,
  Heart,
  Home,
  Laptop,
  Loader2,
  Plus,
  Search,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Upload,
  User,
  Watch,
  Zap,
} from 'lucide-react';

export interface PartnerStoreBuilderProps {
  shopName: string;
  logoUrl?: string;
  description?: string;
  websiteUrl?: string;
  products?: { name: string; price: string; image: string }[];
  saving?: boolean;
  onPublishStorefront?: (payload: {
    logoUrl: string | null;
    description: string;
    websiteUrl: string;
    addedProducts: { name: string; price: string; image: string }[];
  }) => Promise<void> | void;
}

interface AiStorefrontThreeStepsProps {
  partnerStore?: PartnerStoreBuilderProps;
  embedded?: boolean;
}

interface PresetStoreBrand {
  id: string;
  name: string;
  monogram: string;
  tagline: string;
  shortDesc: string;
  bannerPhoto: string;
  products: { name: string; price: string; image: string }[];
}

const PRESET_BRANDS: PresetStoreBrand[] = [
  {
    id: 'vijay-electronix',
    name: 'Vijay Digitals',
    monogram: 'VD',
    tagline: 'Crafted for Performance',
    shortDesc: 'Flagship 4K TVs, studio audio & verified same-day home setup.',
    bannerPhoto: '/images/catalog/electronics-headphones.jpg',
    products: [
      {
        name: '4K OLED Smart TV',
        price: '₹44,990',
        image: '/images/catalog/electronics-smart-tv.jpg',
      },
      {
        name: 'Studio ANC Audio',
        price: '₹6,499',
        image: '/images/catalog/electronics-headphones.jpg',
      },
      {
        name: 'Daikin Inverter AC',
        price: '₹36,900',
        image: '/images/catalog/electronics-daikin-ac.jpg',
      },
    ],
  },
  {
    id: 'vastra-house',
    name: 'Vastra Atelier',
    monogram: 'VA',
    tagline: 'Tailored Royal Heritage',
    shortDesc: 'Handloom kurtas, festive silks & boutique local styling.',
    bannerPhoto: '/images/catalog/fashion-ethnic-wardrobe.jpg',
    products: [
      {
        name: 'Festive Silk Edit',
        price: '₹4,890',
        image: '/images/catalog/fashion-ethnic-wardrobe.jpg',
      },
      {
        name: 'Linen Studio Kurta',
        price: '₹2,450',
        image: '/images/catalog/fashion-kurta-sneakers.jpg',
      },
      {
        name: 'Runner Sneakers',
        price: '₹3,299',
        image: '/images/catalog/fashion-running-sneakers.jpg',
      },
    ],
  },
  {
    id: 'aurelia-botanics',
    name: 'Aurelia Care',
    monogram: 'AC',
    tagline: 'Pure Daily Rituals',
    shortDesc: 'Botanical serums, salon essentials & dermatologist picks.',
    bannerPhoto: '/images/catalog/service-beauty-serum.jpg',
    products: [
      {
        name: 'Glow Vitamin Serum',
        price: '₹1,290',
        image: '/images/catalog/service-beauty-serum.jpg',
      },
      {
        name: 'Barrier Care Kit',
        price: '₹1,850',
        image: '/images/catalog/pharmacy-skincare-care.jpg',
      },
      {
        name: 'Daily Wellness Pack',
        price: '₹940',
        image: '/images/catalog/pharmacy-vitamins.jpg',
      },
    ],
  },
];

const EXTRA_CATALOG_PHOTOS = [
  { name: 'Brass Studio Lamp', price: '₹3,299', image: '/images/catalog/homedecor-warm-lamp.jpg' },
  { name: 'Artisan Filter Roast', price: '₹420', image: '/images/catalog/dining-artisan-coffee.jpg' },
  { name: 'Organic Spice Reserve', price: '₹790', image: '/images/catalog/grocery-spices-grains.jpg' },
];

function getMonogram(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
  return (name.trim().slice(0, 2) || 'ND').toUpperCase();
}

async function uploadMediaOrDataUrl(file: File): Promise<string | null> {
  try {
    const body = new FormData();
    body.append('file', file);
    body.append('purpose', 'image');
    const res = await fetch('/api/media/upload', { method: 'POST', body });
    if (res.ok) {
      const data = await res.json();
      if (data?.url) return String(data.url);
    }
  } catch {
    // Fallback to local data URL preview when offline or in preview mode
  }
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

export default function AiStorefrontThreeSteps({
  partnerStore,
  embedded = false,
}: AiStorefrontThreeStepsProps = {}) {
  const isPartnerMode = Boolean(partnerStore);
  const [brandIdx, setBrandIdx] = useState(0);
  const [customLogoUrl, setCustomLogoUrl] = useState<string | null>(partnerStore?.logoUrl || null);
  const [customProducts, setCustomProducts] = useState<
    { name: string; price: string; image: string }[]
  >([]);
  const [extraIdx, setExtraIdx] = useState(0);
  const [customDesc, setCustomDesc] = useState(partnerStore?.description || '');
  const [customWebsite, setCustomWebsite] = useState(partnerStore?.websiteUrl || '');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  useEffect(() => {
    if (!partnerStore) return;
    setCustomLogoUrl(partnerStore.logoUrl || null);
    setCustomDesc(partnerStore.description || '');
    setCustomWebsite(partnerStore.websiteUrl || '');
  }, [partnerStore?.logoUrl, partnerStore?.description, partnerStore?.websiteUrl]);

  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const fallbackPreset = PRESET_BRANDS[brandIdx] ?? PRESET_BRANDS[0];
  const preset: PresetStoreBrand = partnerStore
    ? {
        id: 'partner-store',
        name: partnerStore.shopName || 'Your Store',
        monogram: getMonogram(partnerStore.shopName || 'Your Store'),
        tagline: partnerStore.description?.trim() || 'Crafted for Your Neighbourhood',
        shortDesc:
          customDesc.trim() ||
          partnerStore.description?.trim() ||
          'Verified local products & same-day neighbourhood fulfilment.',
        bannerPhoto:
          partnerStore.products?.[0]?.image || '/images/catalog/electronics-headphones.jpg',
        products:
          partnerStore.products && partnerStore.products.length > 0
            ? partnerStore.products
            : fallbackPreset.products,
      }
    : fallbackPreset;

  const displayProducts = [...customProducts, ...preset.products].slice(0, 3);
  const activeHeadline = customDesc.trim() ? customDesc.trim() : preset.tagline;

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    const url = await uploadMediaOrDataUrl(file);
    if (url) setCustomLogoUrl(url);
    setUploadingLogo(false);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    const url = await uploadMediaOrDataUrl(file);
    if (url) {
      const cleanName = file.name.replace(/\.[^/.]+$/, '').slice(0, 18) || 'New Listing';
      setCustomProducts((prev) => [
        { name: cleanName, price: '₹1,499', image: url },
        ...prev,
      ]);
    }
    setUploadingPhoto(false);
  };

  const handleAddSamplePhoto = () => {
    if (isPartnerMode) {
      photoInputRef.current?.click();
      return;
    }
    const sample = EXTRA_CATALOG_PHOTOS[extraIdx % EXTRA_CATALOG_PHOTOS.length];
    setExtraIdx((prev) => prev + 1);
    setCustomProducts((prev) => [sample, ...prev]);
  };

  return (
    <section
      aria-label="Launch Your AI Storefront With Just Three Inputs"
      className={
        embedded
          ? 'relative overflow-hidden rounded-2xl border border-[rgba(88,70,50,0.16)] bg-[#FBF7F0] p-6 sm:p-8'
          : 'relative overflow-hidden border-b border-[rgba(88,70,50,0.16)] bg-gradient-to-b from-[#FBF7F0] via-[#FAF3E3]/70 to-[#FBF7F0] py-16 sm:py-20'
      }
    >
      <div className={embedded ? '' : 'premium-container'}>
        {/* Centered Header */}
        <div className="mx-auto max-w-3xl text-center space-y-3 mb-12 sm:mb-14">
          <span className="inline-block text-[11px] font-bold uppercase tracking-[0.2em] text-[#584632]">
            NEEDORA AI STOREFRONT BUILDER
          </span>
          <h2 className="font-serif text-3xl sm:text-[42px] font-semibold leading-[1.12] tracking-tight text-[#584632]">
            Launch Your AI Storefront With Just Three Inputs
          </h2>
          <p className="text-sm sm:text-[15.5px] leading-relaxed text-[#6E5A47] max-w-2xl mx-auto">
            Upload your logo, product photos, and business details. Needora creates your branded
            storefront and publishes it across web, mobile, and neighbourhood discovery.
          </p>
        </div>

        {/* 3-Step Flow -> Dashed Connectors -> Live Mobile Preview */}
        <div className="relative mx-auto grid max-w-5xl grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-4">
          {/* LEFT: Interactive 3 Input Cards */}
          <div className="lg:col-span-6 space-y-5 relative z-10">
            {/* STEP 1: Upload Your Logo */}
            <div className="rounded-2xl border border-[rgba(88,70,50,0.16)] bg-white p-5 shadow-[0_10px_28px_-22px_rgba(17,24,39,0.12)] transition-all hover:border-[#584632]/40">
              <div className="flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#584632]">
                    STEP 1
                  </span>
                  <h3 className="font-serif text-lg sm:text-xl font-bold text-[#584632]">
                    Upload your Logo
                  </h3>
                  <p className="text-xs text-[#6E5A47]">
                    {isPartnerMode
                      ? 'PNG, JPG, or SVG — updates your live Needora store branding'
                      : 'PNG or SVG, any size — or try a sample brand below'}
                  </p>
                  {isPartnerMode ? (
                    <div className="flex flex-wrap items-center gap-1.5 pt-2">
                      <span className="rounded-full bg-[#584632] px-2.5 py-1 text-[10px] font-bold text-white">
                        {preset.name}
                      </span>
                      {customLogoUrl && partnerStore?.logoUrl && customLogoUrl !== partnerStore.logoUrl && (
                        <button
                          type="button"
                          onClick={() => setCustomLogoUrl(partnerStore.logoUrl || null)}
                          className="rounded-full border border-[rgba(88,70,50,0.16)] bg-white px-2.5 py-1 text-[10px] font-bold text-[#6E5A47] hover:border-[#584632] hover:text-[#584632] cursor-pointer"
                        >
                          Reset Logo
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5 pt-2">
                      {PRESET_BRANDS.map((b, idx) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => {
                            setBrandIdx(idx);
                            setCustomLogoUrl(null);
                            setCustomProducts([]);
                            setCustomDesc('');
                          }}
                          className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition-colors cursor-pointer ${
                            brandIdx === idx && !customLogoUrl
                              ? 'bg-[#584632] text-white'
                              : 'border border-[rgba(88,70,50,0.16)] bg-white text-[#6E5A47] hover:border-[#584632] hover:text-[#584632]'
                          }`}
                        >
                          {b.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  title="Upload your store logo"
                  className="group flex h-20 w-20 shrink-0 flex-col items-center justify-center gap-1 overflow-hidden rounded-2xl border border-[#584632]/25 bg-white text-[#584632] transition-all hover:border-[#584632] hover:bg-[#FDFBF7] cursor-pointer"
                >
                  {uploadingLogo ? (
                    <Loader2 className="h-5 w-5 animate-spin text-[#584632]" />
                  ) : customLogoUrl ? (
                    <img
                      src={customLogoUrl}
                      alt="Uploaded brand logo"
                      className="h-full w-full object-contain p-2"
                    />
                  ) : (
                    <>
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#584632] font-serif text-sm font-bold text-white shadow-sm">
                        {preset.monogram}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[9px] font-bold text-[#584632]">
                        <Upload className="h-2.5 w-2.5" /> Upload
                      </span>
                    </>
                  )}
                </button>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                  aria-label="Upload store logo"
                />
              </div>
            </div>

            {/* STEP 2: Add Product Photos */}
            <div className="rounded-2xl border border-[rgba(88,70,50,0.16)] bg-white p-5 shadow-[0_10px_28px_-22px_rgba(17,24,39,0.12)] transition-all hover:border-[#584632]/40 sm:ml-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#584632]">
                    STEP 2
                  </span>
                  <h3 className="font-serif text-lg sm:text-xl font-bold text-[#584632]">
                    Add Product Photos
                  </h3>
                  <p className="text-xs text-[#6E5A47]">
                    Click + to add live catalog items or upload your own
                  </p>
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    disabled={uploadingPhoto}
                    className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#584632] hover:underline cursor-pointer disabled:opacity-60"
                  >
                    {uploadingPhoto ? (
                      <><Loader2 className="h-3 w-3 animate-spin" /> Uploading...</>
                    ) : (
                      <><Upload className="h-3 w-3" /> Upload from device</>
                    )}
                  </button>
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                    aria-label="Upload product photo"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 shrink-0">
                  {displayProducts.slice(0, 3).map((item, idx) => (
                    <div
                      key={`${item.name}-${idx}`}
                      className="h-14 w-14 overflow-hidden rounded-xl border border-[rgba(88,70,50,0.16)] bg-white shadow-sm"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={handleAddSamplePhoto}
                    title="Add another product photo to live preview"
                    className="flex h-14 w-14 items-center justify-center rounded-xl border-2 border-dashed border-[#584632]/40 bg-white text-[#584632] transition-colors hover:border-[#584632] hover:bg-[#584632] hover:text-white cursor-pointer"
                  >
                    <Plus className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>

            {/* STEP 3: Short Description */}
            <div className="rounded-2xl border border-[rgba(88,70,50,0.16)] bg-white p-5 shadow-[0_10px_28px_-22px_rgba(17,24,39,0.12)] transition-all hover:border-[#584632]/40">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#584632]">
                      STEP 3
                    </span>
                    <h3 className="font-serif text-lg sm:text-xl font-bold text-[#584632]">
                      Short Description
                    </h3>
                  </div>
                  <span className="text-[11px] font-semibold text-[#584632]">
                    Live Sync
                  </span>
                </div>
                <p className="text-xs text-[#6E5A47]">
                  A line or two is enough — type below to watch your phone storefront update live
                </p>
                <input
                  type="text"
                  value={customDesc}
                  onChange={(e) => setCustomDesc(e.target.value)}
                  placeholder={preset.tagline}
                  maxLength={42}
                  className="w-full rounded-xl border border-[rgba(88,70,50,0.25)] bg-white px-3.5 py-2.5 text-xs font-medium text-[#584632] placeholder:text-[#8C7560] focus:border-[#584632] focus:outline-none"
                />
                <div className="relative pt-1">
                  <Globe className="pointer-events-none absolute left-3 top-[17px] h-3.5 w-3.5 text-[#6E5A47]" />
                  <input
                    type="url"
                    value={customWebsite}
                    onChange={(e) => setCustomWebsite(e.target.value)}
                    placeholder="Store Website URL (optional, e.g. https://yourstore.com)"
                    className="w-full rounded-xl border border-[rgba(88,70,50,0.25)] bg-white pl-8 pr-3.5 py-2 text-xs font-medium text-[#584632] placeholder:text-[#8C7560] focus:border-[#584632] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* MIDDLE: Animated Moving Dashed Bezier Connector Arrows (Desktop) */}
          <div className="hidden lg:flex lg:col-span-2 items-center justify-center pointer-events-none select-none">
            <svg
              viewBox="0 0 156 380"
              fill="none"
              className="h-[360px] w-full overflow-visible"
              aria-hidden="true"
            >
              <defs>
                <marker
                  id="needora-amber-arrow"
                  viewBox="0 0 10 10"
                  refX="7"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#C8792C" />
                </marker>
              </defs>
              <path
                d="M 4 58 C 68 58, 86 155, 144 155"
                stroke="#C8792C"
                strokeOpacity="0.68"
                strokeWidth="2"
                strokeDasharray="6 6"
                markerEnd="url(#needora-amber-arrow)"
                className="animate-arrow-flow"
              />
              <path
                d="M 10 190 L 144 190"
                stroke="#584632"
                strokeOpacity="0.82"
                strokeWidth="2.2"
                strokeDasharray="6 6"
                markerEnd="url(#needora-amber-arrow)"
                className="animate-arrow-flow"
              />
              <path
                d="M 4 322 C 68 322, 86 225, 144 225"
                stroke="#C8792C"
                strokeOpacity="0.68"
                strokeWidth="2"
                strokeDasharray="6 6"
                markerEnd="url(#needora-amber-arrow)"
                className="animate-arrow-flow"
              />
              <circle cx="4" cy="58" r="4" fill="#F4D9A0" stroke="#584632" strokeWidth="1.5" className="animate-amber-pulse" />
              <circle cx="10" cy="190" r="4" fill="#F4D9A0" stroke="#584632" strokeWidth="1.5" className="animate-amber-pulse" />
              <circle cx="4" cy="322" r="4" fill="#F4D9A0" stroke="#584632" strokeWidth="1.5" className="animate-amber-pulse" />
            </svg>
          </div>

          {/* RIGHT: Live Branded Mobile Storefront Phone Preview */}
          <div className="lg:col-span-4 flex flex-col items-center">
            <div className="w-full max-w-[308px] rounded-[34px] border-[6px] border-[#584632] bg-white p-3.5 shadow-[0_26px_60px_-24px_rgba(17,24,39,0.22)]">
              {/* Phone Top Brand Row */}
              <div className="flex items-center justify-between pb-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  {customLogoUrl ? (
                    <img
                      src={customLogoUrl}
                      alt="Store logo"
                      className="h-6 w-6 rounded-md object-contain"
                    />
                  ) : (
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#584632] font-serif text-[10px] font-bold text-white">
                      {preset.monogram}
                    </span>
                  )}
                  <span className="truncate font-serif text-sm font-bold text-[#584632]">
                    {preset.name}
                  </span>
                </div>
                <span className="relative inline-flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#584632] border border-[rgba(88,70,50,0.16)]">
                  <Bell className="h-3.5 w-3.5" />
                </span>
              </div>

              {/* Phone Search Bar */}
              <div className="mb-3 flex items-center gap-2 rounded-full border border-[rgba(88,70,50,0.16)] bg-[#FAF3E3] px-3 py-1.5 text-[10px] text-[#6E5A47]">
                <Search className="h-3 w-3" />
                <span>Search products...</span>
              </div>

              {/* Phone Clean White Hero Card + Blue Explore Button */}
              <div className="relative overflow-hidden rounded-2xl border border-[rgba(88,70,50,0.16)] bg-[#FAF3E3] p-3.5 text-[#584632]">
                <div className="grid grid-cols-12 items-center gap-2">
                  <div className="col-span-7 space-y-2">
                    <p className="font-serif text-[14px] font-bold leading-tight text-[#584632]">
                      {activeHeadline}
                    </p>
                    <p className="text-[9px] leading-snug text-[#6E5A47] line-clamp-2">
                      {preset.shortDesc}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-block rounded-full bg-[#584632] px-3 py-0.5 text-[9px] font-bold text-white">
                        Explore
                      </span>
                      {customWebsite.trim() && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#584632]/25 bg-white px-2.5 py-0.5 text-[8.5px] font-semibold text-[#584632] max-w-[110px] truncate">
                          <Globe className="h-2.5 w-2.5 shrink-0 text-[#C8792C]" />
                          <span className="truncate">
                            {customWebsite.trim().replace(/^https?:\/\//i, '').replace(/\/$/, '')}
                          </span>
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="col-span-5 h-20 overflow-hidden rounded-xl border border-[rgba(88,70,50,0.16)]">
                    <img
                      src={displayProducts[0]?.image || preset.bannerPhoto}
                      alt={preset.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
              </div>

              {/* Phone Mini Categories */}
              <div className="mt-3">
                <p className="text-[10px] font-bold text-[#584632] mb-2">Categories</p>
                <div className="grid grid-cols-5 gap-1.5 text-center">
                  {[
                    { icon: Laptop, label: 'Tech' },
                    { icon: Smartphone, label: 'Mobile' },
                    { icon: Watch, label: 'Style' },
                    { icon: Sparkles, label: 'Care' },
                    { icon: Zap, label: 'Deals' },
                  ].map((cat) => {
                    const Icon = cat.icon;
                    return (
                      <div key={cat.label} className="flex flex-col items-center gap-1">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[rgba(88,70,50,0.16)] bg-white text-[#584632]">
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <span className="text-[8.5px] font-semibold text-[#6E5A47]">
                          {cat.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Phone Hot Sales Cards */}
              <div className="mt-3">
                <div className="flex items-center justify-between mb-1.5">
                  <p className="text-[10px] font-bold text-[#584632]">Hot sales</p>
                  <span className="flex items-center gap-1">
                    <span className="h-1 w-3 rounded-full bg-[#584632]" />
                    <span className="h-1 w-1 rounded-full bg-[rgba(88,70,50,0.25)]" />
                    <span className="h-1 w-1 rounded-full bg-[rgba(88,70,50,0.25)]" />
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {displayProducts.map((prod, idx) => (
                    <div
                      key={`${prod.name}-${idx}`}
                      className="rounded-xl border border-[rgba(88,70,50,0.16)] bg-white p-1.5"
                    >
                      <div className="h-12 w-full overflow-hidden rounded-lg bg-[#FAF3E3]">
                        <img
                          src={prod.image}
                          alt={prod.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <p className="mt-1 truncate text-[8.5px] font-semibold text-[#584632]">
                        {prod.name}
                      </p>
                      <p className="text-[9px] font-extrabold text-[#584632]">{prod.price}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Phone Bottom Nav Bar */}
              <div className="mt-3 flex items-center justify-around rounded-2xl border border-[rgba(88,70,50,0.16)] bg-white py-2 text-[#6E5A47]">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#584632] px-2.5 py-1 text-[9px] font-bold text-white">
                  <Home className="h-3 w-3" /> Home
                </span>
                <ShoppingBag className="h-3.5 w-3.5" />
                <Heart className="h-3.5 w-3.5" />
                <User className="h-3.5 w-3.5" />
              </div>
            </div>

            {partnerStore?.onPublishStorefront ? (
              <button
                type="button"
                disabled={partnerStore.saving}
                onClick={() =>
                  void partnerStore.onPublishStorefront?.({
                    logoUrl: customLogoUrl,
                    description: customDesc,
                    websiteUrl: customWebsite.trim(),
                    addedProducts: customProducts,
                  })
                }
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#584632] px-6 py-3 text-xs sm:text-sm font-bold text-white shadow-[0_12px_26px_-10px_rgba(91, 70, 50,0.45)] transition-all hover:bg-[#C8792C] hover:-translate-y-0.5 disabled:opacity-60 cursor-pointer"
              >
                <span>{partnerStore.saving ? 'Saving Storefront...' : 'Save & Publish to Storefront'}</span>
                {partnerStore.saving ? (
                  <Loader2 className="h-4 w-4 animate-spin text-white" />
                ) : (
                  <ArrowRight className="h-4 w-4 text-white" />
                )}
              </button>
            ) : (
              <Link
                href="/partner/retailer"
                onClick={() => {
                  try {
                    sessionStorage.setItem(
                      'needora_storefront_draft_v1',
                      JSON.stringify({
                        brandName: preset.name,
                        description: customDesc.trim() || preset.tagline,
                        websiteUrl: customWebsite.trim(),
                      })
                    );
                  } catch {
                    // Ignore storage errors
                  }
                }}
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#584632] px-6 py-3 text-xs sm:text-sm font-bold text-white shadow-[0_12px_26px_-10px_rgba(88,70,50,0.45)] transition-all hover:bg-[#C8792C] hover:-translate-y-0.5"
              >
                <span>Publish Your AI Storefront Free</span>
                <ArrowRight className="h-4 w-4 text-white" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
