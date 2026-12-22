'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Search, ShoppingBag, User } from 'lucide-react';

interface StoreTemplate {
  id: string;
  label: string;
  brandName: string;
  announcement: string;
  heroTitle: string;
  heroSubtitle: string;
  description: string;
  chips: string[];
  heroImage: string;
  cardImages: [string, string, string];
  cardTitles: [string, string, string];
  demoHref: string;
  accentTint: string;
}

const STORE_TEMPLATES: StoreTemplate[] = [
  {
    id: 'beauty-care',
    label: 'Beauty & Personal Care',
    brandName: 'Aurelia Botanics',
    announcement: 'COMPLIMENTARY SAME-DAY LOCAL PICKUP · ZERO COMMISSION ON NEEDORA',
    heroTitle: 'PURIFY & REFRESH WITH BALANCED DAILY RITUALS',
    heroSubtitle:
      'Gentle botanical serums, cleansers, and salon-grade care crafted for luminous everyday skin.',
    description:
      'A complete online store with product categories, search, best sellers, shopping cart and checkout, ready to launch in minutes.',
    chips: ['FACIAL', 'FACE CLEANSER', 'SERUMS', 'SALON CARE'],
    heroImage: '/images/catalog/service-beauty-serum.jpg',
    cardImages: [
      '/images/catalog/pharmacy-skincare-care.jpg',
      '/images/catalog/service-beauty-salon.jpg',
      '/images/catalog/pharmacy-vitamins.jpg',
    ],
    cardTitles: ['Hydra Glow Serum', 'Botanical Facial Kit', 'Daily Wellness Pack'],
    demoHref: '/shops?category=Beauty',
    accentTint: 'rgba(9, 12, 18, 0.56)',
  },
  {
    id: 'fashion-marketplace',
    label: 'Fashion Marketplace',
    brandName: 'Vastra Heritage House',
    announcement: 'FESTIVE HANDLOOM EDIT · DIRECT NEIGHBOURHOOD BOUTIQUE DELIVERY',
    heroTitle: 'THE ROYAL HERITAGE LOOKS EVERYDAY',
    heroSubtitle:
      'Curated festive silks, breathable kurtas, and contemporary footwear direct from verified local ateliers.',
    description:
      'Showcase lookbooks, size filters, festive collections, and instant WhatsApp styling enquiries from one boutique storefront.',
    chips: ['ETHNIC WEAR', 'NEW ARRIVALS', 'FOOTWEAR', 'FESTIVE'],
    heroImage: '/images/catalog/fashion-ethnic-wardrobe.jpg',
    cardImages: [
      '/images/catalog/fashion-kurta-sneakers.webp',
      '/images/catalog/fashion-running-sneakers.jpg',
      '/images/pillar-shops.webp',
    ],
    cardTitles: ['Handloom Kurta Set', 'Signature Street Runners', 'Boutique Studio Edit'],
    demoHref: '/shops?category=Fashion',
    accentTint: 'rgba(0, 0, 72, 0.54)',
  },
  {
    id: 'electronics-appliances',
    label: 'Electronics & Appliances',
    brandName: 'Apex Smart Living',
    announcement: 'AUTHORIZED BRAND WARRANTY · SAME-DAY INSTALLATION AVAILABLE',
    heroTitle: 'PRECISION COOLING & SMART HOME LIVING',
    heroSubtitle:
      'Inverter ACs, ultra-HD displays, and studio audio backed by genuine local showroom service.',
    description:
      'List SKU specs, live showroom inventory, warranty coverage, and doorstep installation booking with zero marketplace fees.',
    chips: ['INVERTER AC', 'SMART TV', 'AUDIO', 'INSTALLATION'],
    heroImage: '/images/catalog/electronics-daikin-ac.webp',
    cardImages: [
      '/images/catalog/electronics-smart-tv.jpg',
      '/images/catalog/electronics-headphones.jpg',
      '/images/catalog/service-ac-cooling-check.webp',
    ],
    cardTitles: ['4K OLED Smart TV', 'Studio ANC Headphones', 'Pro AC Setup'],
    demoHref: '/shops?category=Electronics',
    accentTint: 'rgba(0, 0, 82, 0.58)',
  },
  {
    id: 'home-furnishings',
    label: 'Home & Furnishings',
    brandName: 'Nivas Craft & Decor',
    announcement: 'HANDCRAFTED TIMBER & CANE · CUSTOM STUDIO CONSULTATIONS',
    heroTitle: 'WARM INTERIORS BUILT TO LAST GENERATIONS',
    heroSubtitle:
      'Handwoven cane seating, sculpted warm lighting, and bespoke living room silhouettes from local artisans.',
    description:
      'Highlight room inspirations, material finishes, custom measurements, and direct showroom walkthrough bookings.',
    chips: ['LIVING ROOM', 'CANE CRAFT', 'LIGHTING', 'BESPOKE'],
    heroImage: '/images/catalog/homedecor-living-sofa.jpg',
    cardImages: [
      '/images/catalog/homedecor-cane-chair.webp',
      '/images/catalog/homedecor-warm-lamp.jpg',
      '/images/pillar-products.webp',
    ],
    cardTitles: ['Artisan Cane Lounge', 'Brass Linen Lamp', 'Curated Home Edit'],
    demoHref: '/shops?category=Home',
    accentTint: 'rgba(14, 21, 36, 0.54)',
  },
  {
    id: 'organic-grocery',
    label: 'Fresh Grocery & Organic',
    brandName: 'Haritha Farm Mart',
    announcement: 'MORNING HARVEST PRODUCE · EXPRESS 45-MINUTE LOCAL DISPATCH',
    heroTitle: 'GROW BETTER. HARVEST FRESH DAILY.',
    heroSubtitle:
      'Farm-direct seasonal vegetables, stone-ground spices, and cold-pressed pantry staples from trusted neighbourhood grocers.',
    description:
      'Launch daily fresh baskets, weight variants, repeat household orders, and instant local pickup in minutes.',
    chips: ['FRESH PRODUCE', 'ORGANIC', 'SPICES', 'DAILY BASKET'],
    heroImage: '/images/catalog/grocery-fresh-produce.webp',
    cardImages: [
      '/images/catalog/grocery-organic-basket.webp',
      '/images/catalog/grocery-spices-grains.webp',
      '/images/pillar-shops.webp',
    ],
    cardTitles: ['Organic Morning Crate', 'Heritage Spice Box', 'Neighbourhood Mart'],
    demoHref: '/shops?category=Grocery',
    accentTint: 'rgba(16, 18, 22, 0.52)',
  },
  {
    id: 'artisan-dining',
    label: 'Artisan Café & Dining',
    brandName: 'Deccan Roast & Kitchen',
    announcement: 'FRESHLY BREWED & SLOW-COOKED · DIRECT TABLE & TAKEAWAY ORDERS',
    heroTitle: 'CRAFTED ROASTS & HERITAGE FLAVOURS',
    heroSubtitle:
      'Small-batch filter brews, royal dum biryani, and authentic regional tiffins prepared fresh to order.',
    description:
      'Display chef specials, live menu availability, catering enquiries, and commission-free direct takeaway.',
    chips: ['ARTISAN COFFEE', 'DUM BIRYANI', 'SOUTH INDIAN', 'CATERING'],
    heroImage: '/images/catalog/dining-artisan-coffee.jpg',
    cardImages: [
      '/images/catalog/dining-dum-biryani.webp',
      '/images/catalog/dining-south-indian-meals.webp',
      '/images/catalog/dining-artisan-coffee.jpg',
    ],
    cardTitles: ['Royal Dum Biryani', 'Traditional Thali', 'Single-Origin Pour'],
    demoHref: '/shops?category=Dining',
    accentTint: 'rgba(12, 19, 34, 0.56)',
  },
  {
    id: 'wellness-pharmacy',
    label: 'Pharmacy & Wellness',
    brandName: 'Prana Care Pharmacy',
    announcement: 'LICENSED PHARMACISTS · GENUINE WELLNESS & DIAGNOSTIC KITS',
    heroTitle: 'TRUSTED CARE FOR EVERY HOUSEHOLD',
    heroSubtitle:
      'Verified daily vitamins, digital health monitors, and dermatologist-trusted skincare delivered with care.',
    description:
      'Organize health essentials, prescription enquiries, home care kits, and rapid local doorstep dispatch.',
    chips: ['VITAMINS', 'DIAGNOSTICS', 'DERMA CARE', 'FIRST AID'],
    heroImage: '/images/catalog/pharmacy-vitamins.jpg',
    cardImages: [
      '/images/catalog/pharmacy-bp-kit.webp',
      '/images/catalog/pharmacy-skincare-care.jpg',
      '/images/catalog/service-beauty-serum.jpg',
    ],
    cardTitles: ['Digital BP Monitor', 'Barrier Repair Cream', 'Daily Immunity Pack'],
    demoHref: '/shops?category=Pharmacy',
    accentTint: 'rgba(0, 0, 74, 0.54)',
  },
  {
    id: 'home-services',
    label: 'Home Services Studio',
    brandName: 'CraftFix Pro Experts',
    announcement: 'VERIFIED TECHNICIANS · 180-SECOND LIVE SLOT CONFIRMATION',
    heroTitle: 'THE ART OF RELIABLE HOME CARE',
    heroSubtitle:
      'Certified electricians, AC specialists, plumbers, and deep-cleaning teams ready on your schedule.',
    description:
      'Publish transparent inspection rates, service guarantees, arrival windows, and direct booking confirmations.',
    chips: ['AC SERVICE', 'ELECTRICAL', 'PLUMBING', 'DEEP CLEAN'],
    heroImage: '/images/catalog/service-ac-technician.jpg',
    cardImages: [
      '/images/catalog/service-electrician-panel.jpg',
      '/images/catalog/service-cleaning-home.jpg',
      '/images/catalog/service-plumber-tap.jpg',
    ],
    cardTitles: ['Panel Inspection', 'Home Deep Clean', 'Precision Plumbing'],
    demoHref: '/services',
    accentTint: 'rgba(0, 0, 80, 0.56)',
  },
  {
    id: 'auto-care',
    label: 'Auto Care & Mobility',
    brandName: 'Crown Motor Studio',
    announcement: 'CERTIFIED DETAILING & DIAGNOSTICS · DOORSTEP PICKUP AVAILABLE',
    heroTitle: 'PRECISION DETAILING & ENGINE CARE',
    heroSubtitle:
      'Ceramic protection, periodic engine diagnostics, and genuine spare fitting by trusted local specialists.',
    description:
      'Present service packages, bay availability, transparent estimates, and real-time job progress updates.',
    chips: ['DETAILING', 'ENGINE CARE', 'PERIODIC SERVICE', 'PICKUP'],
    heroImage: '/images/catalog/service-auto-car.jpg',
    cardImages: [
      '/images/catalog/service-auto-engine.jpg',
      '/images/catalog/service-appliance-repair.jpg',
      '/images/pillar-services.webp',
    ],
    cardTitles: ['Engine Diagnostics', 'Precision Calibration', 'Express Bay Care'],
    demoHref: '/services',
    accentTint: 'rgba(16, 18, 36, 0.56)',
  },
  {
    id: 'kitchen-cleaning',
    label: 'Deep Clean & Hygiene',
    brandName: 'PureNest Home Studio',
    announcement: 'ECO-SAFE SANITIZATION · TRAINED IN-HOUSE SPECIALISTS',
    heroTitle: 'SPOTLESS KITCHENS & SERENE SPACES',
    heroSubtitle:
      'Thorough chimney degreasing, upholstery revival, and full-home deep cleaning tailored to modern families.',
    description:
      'Bundle room-by-room packages, before-after showcases, and recurring monthly home care memberships.',
    chips: ['KITCHEN CLEAN', 'SOFA SPA', 'FULL HOME', 'ECO-SAFE'],
    heroImage: '/images/catalog/service-cleaning-kitchen.jpg',
    cardImages: [
      '/images/catalog/service-cleaning-home.jpg',
      '/images/catalog/homedecor-living-sofa.jpg',
      '/images/catalog/service-plumber-pipes.webp',
    ],
    cardTitles: ['Living Space Revival', 'Upholstery Care', 'Pipe & Sink Descale'],
    demoHref: '/services',
    accentTint: 'rgba(14, 17, 24, 0.54)',
  },
];

export default function StoreTemplateShowcase() {
  const [activeIndex, setActiveIndex] = useState(0);
  const stripRef = useRef<HTMLDivElement | null>(null);
  const active = STORE_TEMPLATES[activeIndex] ?? STORE_TEMPLATES[0];

  const handleSelect = (idx: number) => {
    setActiveIndex(idx);
  };

  const scrollStrip = (dir: -1 | 1) => {
    const nextIdx =
      (activeIndex + dir + STORE_TEMPLATES.length) % STORE_TEMPLATES.length;
    setActiveIndex(nextIdx);
    if (stripRef.current) {
      stripRef.current.scrollBy({ left: dir * 260, behavior: 'smooth' });
    }
  };

  return (
    <section
      aria-label="Launch Your Own Online Store on Needora"
      className="border-y border-[rgba(11, 24, 48,0.16)] bg-gradient-to-b from-[#F5F8FC] to-[#EAF3FF]/35 py-16 sm:py-20"
    >
      <div className="premium-container">
        {/* Top 2-Column Editorial Showcase */}
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Copy + #0B1830 CTAs */}
          <div className="lg:col-span-5 space-y-5">
            <span className="inline-block text-[11px] font-bold uppercase tracking-[0.2em] text-[#2563EB]">
              NEEDORA STOREFRONT STUDIO
            </span>

            <h2 className="font-serif text-3xl sm:text-[42px] font-semibold leading-[1.12] tracking-tight text-[#0B1830]">
              Launch Your Own Online Store
            </h2>

            <div className="pt-1 space-y-3">
              <h3 className="text-xl sm:text-2xl font-semibold text-[#0B1830]">
                {active.label}
              </h3>
              <p className="text-sm sm:text-[15px] leading-relaxed text-[#64748B] max-w-md">
                {active.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-2">
              <Link
                href="/profile/become-merchant"
                className="inline-flex items-center justify-center rounded-full bg-[#0B1830] px-7 py-3.5 text-sm font-semibold text-white shadow-[0_12px_26px_-10px_rgba(11, 24, 48,0.45)] transition-all hover:bg-[#2563EB] hover:-translate-y-0.5"
              >
                Create Your Store
              </Link>
              <Link
                href={active.demoHref}
                className="text-sm font-semibold text-[#0B1830] underline decoration-[#0B1830]/55 underline-offset-4 transition-colors hover:text-[#2563EB] hover:decoration-[#0B1830]"
              >
                View Demo
              </Link>
            </div>
          </div>

          {/* Right Live Storefront Browser Preview */}
          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-[rgba(11, 24, 48,0.16)] bg-white shadow-[0_24px_60px_-28px_rgba(51, 65, 85,0.18)]">
              {/* Announcement Top Bar — Pure White Hairline Strip */}
              <div className="flex items-center justify-between border-b border-[rgba(11, 24, 48,0.16)] bg-white px-4 py-2 text-[9px] sm:text-[10px] font-semibold tracking-[0.14em] text-[#0B1830]">
                <span className="truncate">{active.announcement}</span>
                <span className="hidden sm:inline-block shrink-0 text-[9px] font-bold text-[#0B1830]">
                  INR ₹
                </span>
              </div>

              {/* Storefront Hero Frame with Real Local Photography */}
              <div className="relative h-[270px] sm:h-[330px] w-full overflow-hidden bg-[#0B1830]">
                {STORE_TEMPLATES.map((tpl, idx) => (
                  <img loading="lazy" decoding="async"
                    key={tpl.id}
                    src={tpl.heroImage}
                    alt={tpl.label}
                    className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
                      idx === activeIndex ? 'opacity-100 scale-100' : 'opacity-0 scale-[1.03]'
                    }`}
                  />
                ))}

                {/* Neutral Editorial Contrast Scrim for Photo Legibility */}
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(96deg, rgba(51, 65, 85, 0.78) 0%, rgba(51, 65, 85, 0.45) 54%, rgba(51, 65, 85, 0.2) 100%)',
                  }}
                />

                {/* Simulated Storefront Navigation Bar */}
                <div className="relative z-10 flex items-center justify-between px-5 sm:px-7 pt-4 text-white">
                  <span className="font-serif text-sm sm:text-base font-semibold tracking-wide text-white">
                    {active.brandName}
                  </span>
                  <div className="hidden sm:flex items-center gap-5 text-[10px] font-semibold tracking-[0.14em] text-white/90">
                    <span>HOME</span>
                    <span>SHOP NOW</span>
                    <span>BESTSELLERS</span>
                    <span>CONTACT US</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-white/90">
                    <Search className="h-3.5 w-3.5" />
                    <User className="h-3.5 w-3.5" />
                    <ShoppingBag className="h-3.5 w-3.5" />
                  </div>
                </div>

                {/* Storefront Editorial Copy Overlay */}
                <div className="relative z-10 flex h-[calc(100%-46px)] flex-col justify-between px-5 sm:px-7 py-5 sm:py-6">
                  <div className="max-w-md space-y-2.5">
                    <h4 className="font-serif text-xl sm:text-[26px] font-bold leading-[1.15] tracking-tight text-white drop-shadow-sm">
                      {active.heroTitle}
                    </h4>
                    <p className="text-[11px] sm:text-xs leading-relaxed text-white/90 drop-shadow-sm line-clamp-3">
                      {active.heroSubtitle}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 text-[10px] font-semibold tracking-[0.08em] text-white/95">
                    {active.chips.map((chip, idx) => (
                      <span key={chip} className="inline-flex items-center gap-1.5">
                        {idx > 0 && <span aria-hidden="true">·</span>}
                        {chip}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Storefront Bottom Product Preview Strip */}
              <div className="grid grid-cols-3 gap-2.5 bg-white p-3 sm:p-3.5 border-t border-[rgba(11, 24, 48,0.16)]">
                {active.cardImages.map((imgSrc, i) => (
                  <div
                    key={`${active.id}-card-${i}`}
                    className="group relative overflow-hidden rounded-xl border border-[rgba(11, 24, 48,0.16)] bg-white"
                  >
                    <div className="h-16 sm:h-20 w-full overflow-hidden">
                      <img loading="lazy" decoding="async"
                        src={imgSrc}
                        alt={active.cardTitles[i]}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="flex items-center justify-between px-2.5 py-1.5">
                      <span className="truncate text-[10px] sm:text-[11px] font-semibold text-[#0B1830]">
                        {active.cardTitles[i]}
                      </span>
                      <span className="shrink-0 text-[9px] font-bold text-[#0B1830]">VIEW</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Storefront Template Selector Strip */}
        <div className="mt-12 sm:mt-14">
          <div className="mb-5 flex items-center justify-between gap-4">
            <h3 className="font-serif text-lg sm:text-xl font-semibold text-[#0B1830]">
              Select from {STORE_TEMPLATES.length} store templates
            </h3>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous store template"
                onClick={() => scrollStrip(-1)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#0B1830] bg-white text-[#0B1830] transition-colors hover:bg-[#0B1830] hover:text-white cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Next store template"
                onClick={() => scrollStrip(1)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#0B1830] bg-white text-[#0B1830] transition-colors hover:bg-[#0B1830] hover:text-white cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div
            ref={stripRef}
            className="flex gap-4 overflow-x-auto pb-3 pt-1 no-scrollbar snap-x snap-mandatory"
          >
            {STORE_TEMPLATES.map((tpl, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleSelect(idx)}
                  aria-pressed={isSelected}
                  className="group flex w-[184px] sm:w-[198px] shrink-0 snap-start flex-col text-left cursor-pointer focus:outline-none"
                >
                  <div
                    className={`relative h-[116px] w-full overflow-hidden rounded-xl border transition-all duration-300 bg-white ${
                      isSelected
                        ? 'border-[#0B1830] ring-2 ring-[#0B1830] shadow-[0_12px_24px_-12px_rgba(11, 24, 48,0.3)]'
                        : 'border-[rgba(11, 24, 48,0.16)] hover:border-[#0B1830]/55'
                    }`}
                  >
                    {/* Mini top bar */}
                    <div
                      className={`flex h-3.5 items-center justify-between px-2 border-b ${
                        isSelected
                          ? 'bg-[#0B1830] border-[#0B1830]'
                          : 'bg-[#F5F8FC] border-[rgba(11, 24, 48,0.16)]'
                      }`}
                    >
                      <span
                        className={`text-[6px] font-bold tracking-wider uppercase truncate ${
                          isSelected ? 'text-white' : 'text-[#64748B]'
                        }`}
                      >
                        {tpl.brandName}
                      </span>
                      <span className="flex gap-0.5">
                        <span className="h-1 w-1 rounded-full bg-current opacity-60" />
                        <span className="h-1 w-1 rounded-full bg-current opacity-40" />
                      </span>
                    </div>

                    {/* Mini real photo hero */}
                    <div className="relative h-[74px] w-full overflow-hidden">
                      <img
                        src={tpl.heroImage}
                        alt={tpl.label}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-r from-[#000046]/70 via-[#000046]/30 to-transparent" />
                      <p className="absolute bottom-2 left-2 right-4 text-[8.5px] font-bold leading-tight text-white line-clamp-2">
                        {tpl.heroTitle}
                      </p>
                    </div>

                    {/* Mini 3-card shelf */}
                    <div className="grid h-[28px] grid-cols-3 gap-1 bg-white p-1">
                      {tpl.cardImages.map((thumb, ti) => (
                        <img
                          key={`${tpl.id}-mini-${ti}`}
                          src={thumb}
                          alt=""
                          loading="lazy"
                          className="h-full w-full rounded-xs object-cover"
                        />
                      ))}
                    </div>
                  </div>

                  <span
                    className={`mt-2.5 text-xs sm:text-[13px] font-medium transition-colors ${
                      isSelected
                        ? 'font-bold text-[#0B1830]'
                        : 'text-[#0B1830] group-hover:text-[#0B1830]'
                    }`}
                  >
                    {tpl.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
