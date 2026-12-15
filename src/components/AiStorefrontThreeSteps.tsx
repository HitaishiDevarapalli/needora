'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bell,
  Heart,
  Home,
  Laptop,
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

export default function AiStorefrontThreeSteps() {
  const [brandIdx, setBrandIdx] = useState(0);
  const [customLogoUrl, setCustomLogoUrl] = useState<string | null>(null);
  const [customProducts, setCustomProducts] = useState<
    { name: string; price: string; image: string }[]
  >([]);
  const [extraIdx, setExtraIdx] = useState(0);
  const [customDesc, setCustomDesc] = useState('');

  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const preset = PRESET_BRANDS[brandIdx] ?? PRESET_BRANDS[0];
  const displayProducts = [...customProducts, ...preset.products].slice(0, 3);
  const activeHeadline = customDesc.trim() ? customDesc.trim() : preset.tagline;

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setCustomLogoUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const cleanName = file.name.replace(/\.[^/.]+$/, '').slice(0, 18) || 'New Listing';
        setCustomProducts((prev) => [
          { name: cleanName, price: '₹1,499', image: reader.result as string },
          ...prev,
        ]);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddSamplePhoto = () => {
    const sample = EXTRA_CATALOG_PHOTOS[extraIdx % EXTRA_CATALOG_PHOTOS.length];
    setExtraIdx((prev) => prev + 1);
    setCustomProducts((prev) => [sample, ...prev]);
  };

  return (
    <section
      aria-label="Launch Your AI Storefront With Just Three Inputs"
      className="relative overflow-hidden border-b border-[#E5E7EB] bg-white py-16 sm:py-20"
    >
      <div className="premium-container">
        {/* Centered Header */}
        <div className="mx-auto max-w-3xl text-center space-y-3 mb-12 sm:mb-14">
          <span className="inline-block text-[11px] font-bold uppercase tracking-[0.2em] text-[#000080]">
            NEEDORA AI STOREFRONT BUILDER
          </span>
          <h2 className="font-serif text-3xl sm:text-[42px] font-semibold leading-[1.12] tracking-tight text-[#111827]">
            Launch Your AI Storefront With Just Three Inputs
          </h2>
          <p className="text-sm sm:text-[15.5px] leading-relaxed text-[#525B6B] max-w-2xl mx-auto">
            Upload your logo, product photos, and business details. Needora creates your branded
            storefront and publishes it across web, mobile, and neighbourhood discovery.
          </p>
        </div>

        {/* 3-Step Flow -> Dashed Connectors -> Live Mobile Preview */}
        <div className="relative mx-auto grid max-w-5xl grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-4">
          {/* LEFT: Interactive 3 Input Cards */}
          <div className="lg:col-span-6 space-y-5 relative z-10">
            {/* STEP 1: Upload Your Logo */}
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-[0_10px_28px_-22px_rgba(17,24,39,0.12)] transition-all hover:border-[#000080]/40">
              <div className="flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#000080]">
                    STEP 1
                  </span>
                  <h3 className="font-serif text-lg sm:text-xl font-bold text-[#111827]">
                    Upload your Logo
                  </h3>
                  <p className="text-xs text-[#525B6B]">
                    PNG or SVG, any size — or try a sample brand below
                  </p>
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
                            ? 'bg-[#000080] text-white'
                            : 'border border-[#E5E7EB] bg-white text-[#4B5563] hover:border-[#000080] hover:text-[#000080]'
                        }`}
                      >
                        {b.name}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  title="Upload your store logo"
                  className="group flex h-20 w-20 shrink-0 flex-col items-center justify-center gap-1 overflow-hidden rounded-2xl border border-[#000080]/25 bg-white text-[#000080] transition-all hover:border-[#000080] hover:bg-[#F4F6FB] cursor-pointer"
                >
                  {customLogoUrl ? (
                    <img
                      src={customLogoUrl}
                      alt="Uploaded brand logo"
                      className="h-full w-full object-contain p-2"
                    />
                  ) : (
                    <>
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#000080] font-serif text-sm font-bold text-white shadow-sm">
                        {preset.monogram}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[9px] font-bold text-[#000080]">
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
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-[0_10px_28px_-22px_rgba(17,24,39,0.12)] transition-all hover:border-[#000080]/40 sm:ml-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#000080]">
                    STEP 2
                  </span>
                  <h3 className="font-serif text-lg sm:text-xl font-bold text-[#111827]">
                    Add Product Photos
                  </h3>
                  <p className="text-xs text-[#525B6B]">
                    Click + to add live catalog items or upload your own
                  </p>
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#000080] hover:underline cursor-pointer"
                  >
                    <Upload className="h-3 w-3" /> Upload from device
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
                      className="h-14 w-14 overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-sm"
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
                    className="flex h-14 w-14 items-center justify-center rounded-xl border-2 border-dashed border-[#000080]/40 bg-white text-[#000080] transition-colors hover:border-[#000080] hover:bg-[#000080] hover:text-white cursor-pointer"
                  >
                    <Plus className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>

            {/* STEP 3: Short Description */}
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-[0_10px_28px_-22px_rgba(17,24,39,0.12)] transition-all hover:border-[#000080]/40">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#000080]">
                      STEP 3
                    </span>
                    <h3 className="font-serif text-lg sm:text-xl font-bold text-[#111827]">
                      Short Description
                    </h3>
                  </div>
                  <span className="text-[11px] font-semibold text-[#000080]">
                    Live Sync
                  </span>
                </div>
                <p className="text-xs text-[#525B6B]">
                  A line or two is enough — type below to watch your phone storefront update live
                </p>
                <input
                  type="text"
                  value={customDesc}
                  onChange={(e) => setCustomDesc(e.target.value)}
                  placeholder={preset.tagline}
                  maxLength={42}
                  className="w-full rounded-xl border border-[#D1D5DB] bg-white px-3.5 py-2.5 text-xs font-medium text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#000080] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* MIDDLE: Dashed Bezier Connector Lines (Desktop) */}
          <div className="hidden lg:flex lg:col-span-2 items-center justify-center pointer-events-none select-none">
            <svg
              viewBox="0 0 150 380"
              fill="none"
              className="h-[360px] w-full overflow-visible"
              aria-hidden="true"
            >
              <path
                d="M 4 58 C 68 58, 86 155, 146 155"
                stroke="#000080"
                strokeOpacity="0.28"
                strokeWidth="1.75"
                strokeDasharray="5 5"
              />
              <path
                d="M 10 190 L 146 190"
                stroke="#000080"
                strokeOpacity="0.45"
                strokeWidth="1.75"
                strokeDasharray="5 5"
              />
              <path
                d="M 4 322 C 68 322, 86 225, 146 225"
                stroke="#000080"
                strokeOpacity="0.28"
                strokeWidth="1.75"
                strokeDasharray="5 5"
              />
              <circle cx="146" cy="155" r="3.5" fill="#000080" />
              <circle cx="146" cy="190" r="3.5" fill="#000080" />
              <circle cx="146" cy="225" r="3.5" fill="#000080" />
            </svg>
          </div>

          {/* RIGHT: Live Branded Mobile Storefront Phone Preview */}
          <div className="lg:col-span-4 flex flex-col items-center">
            <div className="w-full max-w-[308px] rounded-[34px] border-[6px] border-[#111827] bg-white p-3.5 shadow-[0_26px_60px_-24px_rgba(17,24,39,0.22)]">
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
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#000080] font-serif text-[10px] font-bold text-white">
                      {preset.monogram}
                    </span>
                  )}
                  <span className="truncate font-serif text-sm font-bold text-[#111827]">
                    {preset.name}
                  </span>
                </div>
                <span className="relative inline-flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#111827] border border-[#E5E7EB]">
                  <Bell className="h-3.5 w-3.5" />
                </span>
              </div>

              {/* Phone Search Bar */}
              <div className="mb-3 flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-[#F8F9FB] px-3 py-1.5 text-[10px] text-[#6B7280]">
                <Search className="h-3 w-3" />
                <span>Search products...</span>
              </div>

              {/* Phone Clean White Hero Card + Blue Explore Button */}
              <div className="relative overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#F8F9FB] p-3.5 text-[#111827]">
                <div className="grid grid-cols-12 items-center gap-2">
                  <div className="col-span-7 space-y-2">
                    <p className="font-serif text-[14px] font-bold leading-tight text-[#111827]">
                      {activeHeadline}
                    </p>
                    <p className="text-[9px] leading-snug text-[#525B6B] line-clamp-2">
                      {preset.shortDesc}
                    </p>
                    <span className="inline-block rounded-full bg-[#000080] px-3 py-0.5 text-[9px] font-bold text-white">
                      Explore
                    </span>
                  </div>
                  <div className="col-span-5 h-20 overflow-hidden rounded-xl border border-[#E5E7EB]">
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
                <p className="text-[10px] font-bold text-[#111827] mb-2">Categories</p>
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
                        <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#000080]">
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <span className="text-[8.5px] font-semibold text-[#525B6B]">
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
                  <p className="text-[10px] font-bold text-[#111827]">Hot sales</p>
                  <span className="flex items-center gap-1">
                    <span className="h-1 w-3 rounded-full bg-[#000080]" />
                    <span className="h-1 w-1 rounded-full bg-[#D1D5DB]" />
                    <span className="h-1 w-1 rounded-full bg-[#D1D5DB]" />
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {displayProducts.map((prod, idx) => (
                    <div
                      key={`${prod.name}-${idx}`}
                      className="rounded-xl border border-[#E5E7EB] bg-white p-1.5"
                    >
                      <div className="h-12 w-full overflow-hidden rounded-lg bg-[#F8F9FB]">
                        <img
                          src={prod.image}
                          alt={prod.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <p className="mt-1 truncate text-[8.5px] font-semibold text-[#111827]">
                        {prod.name}
                      </p>
                      <p className="text-[9px] font-extrabold text-[#000080]">{prod.price}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Phone Bottom Nav Bar */}
              <div className="mt-3 flex items-center justify-around rounded-2xl border border-[#E5E7EB] bg-white py-2 text-[#6B7280]">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#000080] px-2.5 py-1 text-[9px] font-bold text-white">
                  <Home className="h-3 w-3" /> Home
                </span>
                <ShoppingBag className="h-3.5 w-3.5" />
                <Heart className="h-3.5 w-3.5" />
                <User className="h-3.5 w-3.5" />
              </div>
            </div>

            <Link
              href="/profile/become-merchant"
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#000080] px-6 py-3 text-xs sm:text-sm font-bold text-white shadow-[0_12px_26px_-10px_rgba(0,0,128,0.45)] transition-all hover:bg-[#000060] hover:-translate-y-0.5"
            >
              <span>Publish Your AI Storefront Free</span>
              <ArrowRight className="h-4 w-4 text-white" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
