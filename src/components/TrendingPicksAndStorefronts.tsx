'use client';

import React, { useRef } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  Search,
  ShoppingBag,
  User,
} from 'lucide-react';

interface TrendingPickItem {
  label: string;
  image: string;
  href: string;
}

const TRENDING_PICKS: TrendingPickItem[] = [
  {
    label: 'Sports Shoes',
    image: '/images/catalog/fashion-running-sneakers.jpg',
    href: '/products?q=Shoes',
  },
  {
    label: 'Audio & Gear',
    image: '/images/catalog/electronics-headphones.jpg',
    href: '/products?q=Audio',
  },
  {
    label: 'Ethnic & Wear',
    image: '/images/catalog/fashion-ethnic-wardrobe.jpg',
    href: '/products?q=Fashion',
  },
  {
    label: 'Spices & Pickles',
    image: '/images/catalog/grocery-spices-grains.webp',
    href: '/products?q=Spices',
  },
  {
    label: 'Serums & Care',
    image: '/images/catalog/service-beauty-serum.jpg',
    href: '/products?q=Beauty',
  },
  {
    label: 'Smart TVs',
    image: '/images/catalog/electronics-smart-tv.jpg',
    href: '/products?q=Electronics',
  },
  {
    label: 'Artisan Coffee',
    image: '/images/catalog/dining-artisan-coffee.jpg',
    href: '/products?q=Coffee',
  },
  {
    label: 'Home Lighting',
    image: '/images/catalog/homedecor-warm-lamp.jpg',
    href: '/products?q=Decor',
  },
];

interface BrandedStoreCard {
  id: string;
  brand: string;
  navItems: [string, string, string];
  heroHeading: string;
  heroSub: string;
  heroImage: string;
  bannerTone: string;
  categoryLabel: string;
  miniCats: { name: string; image: string }[];
  bestSellers: { title: string; price: string; mrp: string; image: string }[];
  href: string;
}

const BRANDED_STOREFRONTS: BrandedStoreCard[] = [
  {
    id: 'baanmata-decor',
    brand: 'Aurelia Home Atelier',
    navItems: ['Furniture', 'Lighting', 'Decor'],
    heroHeading: 'Royal Home Decor Collection',
    heroSub: 'Handcrafted cane seating & brass studio lamps.',
    heroImage: '/images/catalog/homedecor-living-sofa.jpg',
    bannerTone: 'rgba(20, 25, 36, 0.72)',
    categoryLabel: 'Trending Categories',
    miniCats: [
      { name: 'Cane Chairs', image: '/images/catalog/homedecor-cane-chair.webp' },
      { name: 'Brass Lamps', image: '/images/catalog/homedecor-warm-lamp.jpg' },
      { name: 'Living Sofas', image: '/images/catalog/homedecor-living-sofa.jpg' },
    ],
    bestSellers: [
      {
        title: 'Teak & Cane Accent Chair',
        price: '₹8,499',
        mrp: '₹11,999',
        image: '/images/catalog/homedecor-cane-chair.webp',
      },
      {
        title: 'Heritage Brass Table Lamp',
        price: '₹3,299',
        mrp: '₹4,500',
        image: '/images/catalog/homedecor-warm-lamp.jpg',
      },
    ],
    href: '/shops?q=Decor',
  },
  {
    id: 'vastra-couture',
    brand: 'Vastra Heritage House',
    navItems: ['New Arrivals', 'Ethnic', 'Footwear'],
    heroHeading: 'Elevate Every Occasion',
    heroSub: 'Signature drapes & bespoke festive ensembles.',
    heroImage: '/images/catalog/fashion-ethnic-wardrobe.jpg',
    bannerTone: 'rgba(0, 0, 82, 0.72)',
    categoryLabel: 'Find Your Perfect Fit',
    miniCats: [
      { name: 'Festive Wear', image: '/images/catalog/fashion-ethnic-wardrobe.jpg' },
      { name: 'Kurta Sets', image: '/images/catalog/fashion-kurta-sneakers.webp' },
      { name: 'Sneakers', image: '/images/catalog/fashion-running-sneakers.jpg' },
    ],
    bestSellers: [
      {
        title: 'Handwoven Silk Kurta',
        price: '₹2,890',
        mrp: '₹3,600',
        image: '/images/catalog/fashion-kurta-sneakers.webp',
      },
      {
        title: 'Stride Pro Sneakers',
        price: '₹3,499',
        mrp: '₹4,999',
        image: '/images/catalog/fashion-running-sneakers.jpg',
      },
    ],
    href: '/shops?q=Fashion',
  },
  {
    id: 'deccan-spices',
    brand: 'Sri Lakshmi Harvest',
    navItems: ['Spices', 'Organic', 'Cold-Pressed'],
    heroHeading: 'Pure Deccan Harvest, Unmatched Aroma',
    heroSub: 'Direct from Andhra farms & neighbourhood spice mills.',
    heroImage: '/images/catalog/grocery-spices-grains.webp',
    bannerTone: 'rgba(15, 24, 42, 0.74)',
    categoryLabel: 'Go Fresher. Taste Better.',
    miniCats: [
      { name: 'Whole Spices', image: '/images/catalog/grocery-spices-grains.webp' },
      { name: 'Fresh Basket', image: '/images/catalog/grocery-organic-basket.webp' },
      { name: 'Farm Greens', image: '/images/catalog/grocery-fresh-produce.webp' },
    ],
    bestSellers: [
      {
        title: 'Guntur Spice Reserve Pack',
        price: '₹840',
        mrp: '₹1,100',
        image: '/images/catalog/grocery-spices-grains.webp',
      },
      {
        title: 'Weekly Organic Produce Box',
        price: '₹1,250',
        mrp: '₹1,599',
        image: '/images/catalog/grocery-organic-basket.webp',
      },
    ],
    href: '/shops?q=Organic',
  },
  {
    id: 'vijay-digitals',
    brand: 'Vijay Digitals Pro',
    navItems: ['Smart TVs', 'Cooling', 'Audio'],
    heroHeading: 'Flagship Living, Same-Day Setup',
    heroSub: 'Authorised showrooms with certified installation.',
    heroImage: '/images/catalog/electronics-smart-tv.jpg',
    bannerTone: 'rgba(0, 0, 96, 0.76)',
    categoryLabel: 'Best Selling Electronics',
    miniCats: [
      { name: '4K OLED TVs', image: '/images/catalog/electronics-smart-tv.jpg' },
      { name: 'Inverter ACs', image: '/images/catalog/electronics-daikin-ac.webp' },
      { name: 'Headphones', image: '/images/catalog/electronics-headphones.jpg' },
    ],
    bestSellers: [
      {
        title: '55" Cinema Smart 4K TV',
        price: '₹44,990',
        mrp: '₹59,990',
        image: '/images/catalog/electronics-smart-tv.jpg',
      },
      {
        title: 'Studio ANC Headphones',
        price: '₹6,499',
        mrp: '₹8,999',
        image: '/images/catalog/electronics-headphones.jpg',
      },
    ],
    href: '/shops?q=Electronics',
  },
  {
    id: 'amaravati-kitchen',
    brand: 'Amaravati Spice Kitchen',
    navItems: ['Biryani', 'Thalis', 'Roastery'],
    heroHeading: 'Royal Recipes, Served Warm Daily',
    heroSub: 'Slow-cooked Andhra classics & estate filter coffee.',
    heroImage: '/images/catalog/dining-dum-biryani.webp',
    bannerTone: 'rgba(14, 25, 46, 0.74)',
    categoryLabel: 'Signature Kitchen Picks',
    miniCats: [
      { name: 'Dum Biryani', image: '/images/catalog/dining-dum-biryani.webp' },
      { name: 'Royal Meals', image: '/images/catalog/dining-south-indian-meals.webp' },
      { name: 'Artisan Roast', image: '/images/catalog/dining-artisan-coffee.jpg' },
    ],
    bestSellers: [
      {
        title: 'Nizam Heritage Dum Pack',
        price: '₹495',
        mrp: '₹580',
        image: '/images/catalog/dining-dum-biryani.webp',
      },
      {
        title: 'Single-Origin Filter Roast',
        price: '₹360',
        mrp: '₹440',
        image: '/images/catalog/dining-artisan-coffee.jpg',
      },
    ],
    href: '/shops?q=Dining',
  },
];

export default function TrendingPicksAndStorefronts() {
  const storefrontRailRef = useRef<HTMLDivElement | null>(null);

  const scrollStorefronts = (dir: -1 | 1) => {
    if (!storefrontRailRef.current) return;
    storefrontRailRef.current.scrollBy({ left: dir * 350, behavior: 'smooth' });
  };

  return (
    <div className="bg-white">
      {/* PART A: TRENDING CATEGORIES — Hot Picks Across Every Category */}
      <section
        aria-label="Hot Picks Across Every Category"
        className="py-14 sm:py-16 border-b border-[rgba(11, 24, 48,0.16)] bg-white"
      >
        <div className="premium-container">
          <div className="mb-8 space-y-1.5">
            <span className="inline-block text-[11px] font-bold uppercase tracking-[0.2em] text-[#2563EB]">
              TRENDING CATEGORIES
            </span>
            <h2 className="font-serif text-3xl sm:text-[38px] font-semibold leading-tight tracking-tight text-[#0B1830]">
              Hot Picks Across Every Category
            </h2>
            <p className="text-sm sm:text-[15px] text-[#64748B]">
              Explore bestselling and most-searched categories across trusted local boutiques and
              verified marketplaces.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-5 sm:grid-cols-4 lg:grid-cols-8">
            {TRENDING_PICKS.map((pick) => (
              <Link
                key={pick.label}
                href={pick.href}
                className="group flex flex-col items-center gap-3 text-center"
              >
                <div className="relative flex h-28 w-28 sm:h-[124px] sm:w-[124px] items-center justify-center rounded-full border-2 border-dashed border-[rgba(11, 24, 48,0.25)] bg-white p-2 shadow-[0_10px_24px_-16px_rgba(51, 65, 85,0.16)] transition-all duration-300 group-hover:-translate-y-1 group-hover:border-[#0B1830] group-hover:shadow-[0_16px_30px_-14px_rgba(11, 24, 48,0.22)]">
                  <div className="h-full w-full overflow-hidden rounded-full border border-[rgba(11, 24, 48,0.16)] bg-white">
                    <img loading="lazy" decoding="async"
                      src={pick.image}
                      alt={pick.label}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                  </div>
                </div>
                <span className="text-xs sm:text-[13px] font-bold text-[#0B1830] transition-colors group-hover:text-[#0B1830]">
                  {pick.label}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* PART B: SELLER STOREFRONTS — Turning Ideas Into Branded Stores */}
      <section
        aria-label="Turning Ideas Into Branded Stores"
        className="py-14 sm:py-16 border-b border-[rgba(11, 24, 48,0.16)] bg-[#F5F8FC]/75"
      >
        <div className="premium-container">
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1.5">
              <span className="inline-block text-[11px] font-bold uppercase tracking-[0.2em] text-[#2563EB]">
                SELLER STOREFRONTS
              </span>
              <h2 className="font-serif text-3xl sm:text-[38px] font-semibold leading-tight tracking-tight text-[#0B1830]">
                Turning Ideas Into Branded Stores
              </h2>
              <p className="text-sm sm:text-[15px] text-[#64748B]">
                Explore live neighbourhood storefronts from across India, built in minutes with
                Needora Storefront Studio.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => scrollStorefronts(-1)}
                aria-label="Previous branded store"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#0B1830]/30 bg-white text-[#0B1830] shadow-sm transition-colors hover:bg-[#0B1830] hover:text-white cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollStorefronts(1)}
                aria-label="Next branded store"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#0B1830]/30 bg-white text-[#0B1830] shadow-sm transition-colors hover:bg-[#0B1830] hover:text-white cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Live Vertical Branded Storefront Mockup Carousel */}
          <div
            ref={storefrontRailRef}
            className="flex gap-5 overflow-x-auto pb-4 pt-1 no-scrollbar snap-x snap-mandatory"
          >
            {BRANDED_STOREFRONTS.map((store) => (
              <Link
                key={store.id}
                href={store.href}
                className="group flex w-[296px] sm:w-[322px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-[rgba(11, 24, 48,0.16)] bg-white shadow-[0_14px_34px_-24px_rgba(51, 65, 85,0.16)] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#0B1830]/45 hover:shadow-[0_24px_48px_-22px_rgba(11, 24, 48,0.18)]"
              >
                {/* Mini Storefront Top Header */}
                <div className="flex items-center justify-between border-b border-[rgba(11, 24, 48,0.16)] bg-white px-3.5 py-2.5">
                  <span className="font-serif text-xs font-bold text-[#0B1830] truncate">
                    {store.brand}
                  </span>
                  <div className="flex items-center gap-2 text-[#64748B]">
                    <Search className="h-3 w-3" />
                    <Heart className="h-3 w-3" />
                    <ShoppingBag className="h-3 w-3" />
                    <User className="h-3 w-3" />
                  </div>
                </div>

                {/* Mini Storefront Nav Links */}
                <div className="flex items-center justify-center gap-4 border-b border-[rgba(11, 24, 48,0.16)] bg-[#F5F8FC] py-1.5 text-[9px] font-semibold uppercase tracking-wider text-[#64748B]">
                  {store.navItems.map((n) => (
                    <span key={n}>{n}</span>
                  ))}
                </div>

                {/* Mini Storefront Hero */}
                <div className="relative h-36 w-full overflow-hidden">
                  <img loading="lazy" decoding="async"
                    src={store.heroImage}
                    alt={store.brand}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div
                    className="absolute inset-0 flex flex-col justify-center px-4"
                    style={{
                      background:
                        'linear-gradient(96deg, rgba(51, 65, 85, 0.78) 0%, rgba(51, 65, 85, 0.42) 66%, transparent 100%)',
                    }}
                  >
                    <h3 className="font-serif text-[15px] font-bold leading-snug text-white max-w-[180px]">
                      {store.heroHeading}
                    </h3>
                    <p className="mt-1 text-[10px] leading-snug text-white/90 max-w-[175px]">
                      {store.heroSub}
                    </p>
                    <span className="mt-2.5 inline-flex w-fit rounded-md bg-[#0B1830] px-2.5 py-1 text-[9px] font-bold text-white">
                      Shop Now
                    </span>
                  </div>
                </div>

                {/* Mini Storefront Trending Categories Row */}
                <div className="px-3.5 pt-3.5 pb-2">
                  <p className="text-center text-[10px] font-bold text-[#0B1830] mb-2">
                    {store.categoryLabel}
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {store.miniCats.map((cat) => (
                      <div key={cat.name} className="text-center">
                        <div className="h-14 w-full overflow-hidden rounded-lg border border-[rgba(11, 24, 48,0.16)] bg-white">
                          <img loading="lazy" decoding="async"
                            src={cat.image}
                            alt={cat.name}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <span className="mt-1 block truncate text-[9px] font-semibold text-[#64748B]">
                          {cat.name}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Mini Storefront Best Selling Collection */}
                <div className="mt-auto px-3.5 pt-2 pb-3.5">
                  <p className="text-center text-[10px] font-bold text-[#0B1830] mb-2">
                    Best Selling Collection
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {store.bestSellers.map((prod) => (
                      <div
                        key={prod.title}
                        className="rounded-xl border border-[rgba(11, 24, 48,0.16)] bg-[#F5F8FC] p-2"
                      >
                        <div className="h-16 w-full overflow-hidden rounded-lg bg-white">
                          <img loading="lazy" decoding="async"
                            src={prod.image}
                            alt={prod.title}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <p className="mt-1.5 truncate text-[10px] font-bold text-[#0B1830]">
                          {prod.title}
                        </p>
                        <div className="mt-0.5 flex items-baseline gap-1.5">
                          <span className="text-[10px] font-extrabold text-[#0B1830]">
                            {prod.price}
                          </span>
                          <span className="text-[9px] text-[#64748B] line-through">
                            {prod.mrp}
                          </span>
                        </div>
                        <span className="mt-1.5 block rounded-md bg-[#0B1830] py-1 text-center text-[9px] font-bold text-white">
                          Visit Store
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
