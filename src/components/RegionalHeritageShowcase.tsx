'use client';

import React, { useRef } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, MapPin } from 'lucide-react';

interface StateHeritageCard {
  id: string;
  state: string;
  title: string;
  subtitle: string;
  href: string;
  layout: 'circles' | 'mosaic' | 'gallery';
  cardGradient: string;
  images: [string, string, string, string];
  alts: [string, string, string, string];
}

const STATE_HERITAGE_CARDS: StateHeritageCard[] = [
  {
    id: 'andhra-pradesh',
    state: 'ANDHRA PRADESH',
    title: "Andhra's Living Craft & Spice Trail",
    subtitle: 'Mangalagiri weaves, Kondapalli woodcraft & Guntur spice houses',
    href: '/shops?q=Andhra',
    layout: 'circles',
    cardGradient: 'linear-gradient(145deg, #FBF4E7 0%, #F3E5CD 100%)',
    images: [
      '/images/catalog/grocery-spices-grains.webp',
      '/images/catalog/fashion-ethnic-wardrobe.jpg',
      '/images/catalog/dining-dum-biryani.webp',
      '/images/catalog/homedecor-warm-lamp.jpg',
    ],
    alts: ['Andhra spices', 'Handloom weaves', 'Royal biryani', 'Warm brass lamp'],
  },
  {
    id: 'rajasthan',
    state: 'RAJASTHAN',
    title: "Rajasthan's Living Palace of Art",
    subtitle: 'Royal crafts, embroidered ensembles & heritage decor for your home',
    href: '/shops?q=Decor',
    layout: 'circles',
    cardGradient: 'linear-gradient(145deg, #F8EFE7 0%, #EFE0D1 100%)',
    images: [
      '/images/catalog/homedecor-warm-lamp.jpg',
      '/images/catalog/fashion-ethnic-wardrobe.jpg',
      '/images/catalog/homedecor-cane-chair.webp',
      '/images/catalog/service-beauty-serum.jpg',
    ],
    alts: ['Palace brass lighting', 'Royal ethnic textile', 'Handcrafted chair', 'Botanical oils'],
  },
  {
    id: 'madhya-pradesh',
    state: 'MADHYA PRADESH',
    title: 'Echoes of Madhya Pradesh',
    subtitle: 'Shop artisan woodwork, handwoven drapes & fine studio textiles',
    href: '/shops?q=Furniture',
    layout: 'mosaic',
    cardGradient: 'linear-gradient(145deg, #F4F0EA 0%, #E8DFD2 100%)',
    images: [
      '/images/catalog/homedecor-living-sofa.jpg',
      '/images/catalog/fashion-kurta-sneakers.webp',
      '/images/catalog/homedecor-cane-chair.webp',
      '/images/catalog/homedecor-warm-lamp.jpg',
    ],
    alts: ['Handcrafted furniture', 'Studio weaves', 'Artisan woodwork', 'Sculpted brass lamp'],
  },
  {
    id: 'kerala',
    state: 'KERALA',
    title: 'Timeless Treasures of Kerala',
    subtitle: 'Shop estate spices, ayurvedic botanicals & heirloom crafts',
    href: '/shops?q=Organic',
    layout: 'gallery',
    cardGradient: 'linear-gradient(145deg, #F6F1E6 0%, #EAE0CC 100%)',
    images: [
      '/images/catalog/dining-artisan-coffee.jpg',
      '/images/catalog/grocery-organic-basket.webp',
      '/images/catalog/pharmacy-skincare-care.jpg',
      '/images/catalog/dining-south-indian-meals.webp',
    ],
    alts: ['Estate roast coffee', 'Organic harvest basket', 'Ayurvedic care', 'Traditional cuisine'],
  },
  {
    id: 'telangana',
    state: 'TELANGANA',
    title: "Telangana's Royal Craft Guilds",
    subtitle: 'Pochampally silks, Deccan cuisine & verified boutique studios',
    href: '/shops?q=Fashion',
    layout: 'mosaic',
    cardGradient: 'linear-gradient(145deg, #F4EFE8 0%, #E6DDCE 100%)',
    images: [
      '/images/catalog/fashion-ethnic-wardrobe.jpg',
      '/images/catalog/dining-dum-biryani.webp',
      '/images/catalog/service-beauty-salon.jpg',
      '/images/catalog/grocery-spices-grains.webp',
    ],
    alts: ['Silk atelier', 'Deccan culinary craft', 'Bridal studio', 'Heirloom spices'],
  },
  {
    id: 'karnataka',
    state: 'KARNATAKA',
    title: "Karnataka's Silk & Estate Roasts",
    subtitle: 'Coorg artisan coffee, rosewood craft & modern tech studios',
    href: '/shops?q=Coffee',
    layout: 'gallery',
    cardGradient: 'linear-gradient(145deg, #F8F3EA 0%, #EBE1D0 100%)',
    images: [
      '/images/catalog/dining-artisan-coffee.jpg',
      '/images/catalog/homedecor-cane-chair.webp',
      '/images/catalog/electronics-headphones.jpg',
      '/images/catalog/grocery-fresh-produce.webp',
    ],
    alts: ['Estate coffee', 'Cane woodwork', 'Audio studio', 'Farm produce'],
  },
];

export default function RegionalHeritageShowcase() {
  const railRef = useRef<HTMLDivElement | null>(null);

  const scrollRail = (dir: -1 | 1) => {
    if (!railRef.current) return;
    railRef.current.scrollBy({ left: dir * 440, behavior: 'smooth' });
  };

  return (
    <section
      aria-label="Explore India's Heritage Through Local Stores"
      className="bg-[#FAF3E3] py-14 sm:py-16 border-b border-[rgba(88,70,50,0.16)]"
    >
      <div className="premium-container">
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1.5">
            <span className="inline-block text-[11px] font-bold uppercase tracking-[0.2em] text-[#C8792C]">
              DISCOVER INDIA, STATE BY STATE
            </span>
            <h2 className="font-serif text-3xl sm:text-[38px] font-semibold leading-tight tracking-tight text-[#584632]">
              Explore India&apos;s Heritage Through Local Stores
            </h2>
            <p className="text-sm sm:text-[15px] text-[#6E5A47] max-w-2xl">
              Find India&apos;s regional heritage, crafts, and authentic products through curated
              state-wise marketplaces on Needora.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => scrollRail(-1)}
              aria-label="Previous state showcase"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#584632]/30 bg-white text-[#584632] shadow-sm transition-colors hover:bg-[#584632] hover:text-white cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollRail(1)}
              aria-label="Next state showcase"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#584632]/30 bg-white text-[#584632] shadow-sm transition-colors hover:bg-[#584632] hover:text-white cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Horizontal State Showcase Rail */}
        <div className="relative">
          <div
            ref={railRef}
            className="flex gap-5 overflow-x-auto pb-3 pt-1 no-scrollbar snap-x snap-mandatory"
          >
            {STATE_HERITAGE_CARDS.map((card) => (
              <article
                key={card.id}
                className="group relative flex w-[340px] sm:w-[410px] lg:w-[432px] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-[26px] border border-[rgba(88,70,50,0.16)] bg-white p-6 shadow-[0_14px_34px_-24px_rgba(17,24,39,0.16)] transition-all duration-300 hover:-translate-y-1 hover:border-[#584632]/40 hover:shadow-[0_22px_46px_-22px_rgba(91, 70, 50,0.18)]"
              >
                <div className="grid grid-cols-12 items-center gap-3 min-h-[248px]">
                  {/* Left Editorial Column */}
                  <div className="col-span-6 flex h-full flex-col justify-between gap-4 z-10">
                    <div className="space-y-3">
                      <span className="inline-flex items-center rounded-full border border-[rgba(88,70,50,0.16)] bg-[#FAF3E3] px-3 py-1 text-[10px] font-extrabold tracking-[0.14em] text-[#584632]">
                        {card.state}
                      </span>

                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#584632]">
                        <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#FAF3E3] text-[#584632]">
                          <MapPin className="h-3 w-3" />
                        </span>
                        <span>Needora</span>
                      </div>

                      <h3 className="font-serif text-[22px] sm:text-[24px] font-bold leading-[1.15] text-[#584632]">
                        {card.title}
                      </h3>
                      <p className="text-xs leading-relaxed text-[#6E5A47]">
                        {card.subtitle}
                      </p>
                    </div>

                    <Link
                      href={card.href}
                      className="inline-flex w-fit items-center justify-center rounded-full bg-[#584632] px-5 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-[#C8792C]"
                    >
                      Shop Now
                    </Link>
                  </div>

                  {/* Right Sculpted Real-Photography Collage */}
                  <div className="col-span-6 relative h-[238px]">
                    {card.layout === 'circles' && (
                      <>
                        <div className="absolute right-4 top-0 h-[112px] w-[112px] overflow-hidden rounded-full border-2 border-white shadow-lg">
                          <img loading="lazy" decoding="async"
                            src={card.images[0]}
                            alt={card.alts[0]}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        </div>
                        <div className="absolute -right-3 top-14 h-[80px] w-[80px] overflow-hidden rounded-full border-2 border-[#F4D9A0] shadow-md">
                          <img loading="lazy" decoding="async"
                            src={card.images[1]}
                            alt={card.alts[1]}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        </div>
                        <div className="absolute left-0 bottom-5 h-[88px] w-[88px] overflow-hidden rounded-full border-2 border-white shadow-md">
                          <img loading="lazy" decoding="async"
                            src={card.images[2]}
                            alt={card.alts[2]}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        </div>
                        <div className="absolute right-0 bottom-0 h-[104px] w-[104px] overflow-hidden rounded-full border-2 border-[#F4D9A0]/90 shadow-lg">
                          <img loading="lazy" decoding="async"
                            src={card.images[3]}
                            alt={card.alts[3]}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        </div>
                      </>
                    )}

                    {card.layout === 'mosaic' && (
                      <div className="grid h-full grid-cols-2 grid-rows-2 gap-2.5">
                        {card.images.map((img, i) => (
                          <div
                            key={`${card.id}-m-${i}`}
                            className={`overflow-hidden rounded-2xl border-2 shadow-md ${
                              i % 2 === 0 ? 'border-white' : 'border-[#F4D9A0]/80'
                            }`}
                          >
                            <img loading="lazy" decoding="async"
                              src={img}
                              alt={card.alts[i]}
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    {card.layout === 'gallery' && (
                      <div className="grid h-full grid-cols-12 grid-rows-12 gap-2">
                        <div className="col-span-7 row-span-8 overflow-hidden rounded-2xl border-2 border-white shadow-md">
                          <img loading="lazy" decoding="async"
                            src={card.images[0]}
                            alt={card.alts[0]}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        </div>
                        <div className="col-span-5 row-span-5 overflow-hidden rounded-2xl border-2 border-[#F4D9A0]/85 shadow-md">
                          <img loading="lazy" decoding="async"
                            src={card.images[1]}
                            alt={card.alts[1]}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        </div>
                        <div className="col-span-5 row-span-7 overflow-hidden rounded-2xl border-2 border-white shadow-md">
                          <img loading="lazy" decoding="async"
                            src={card.images[3]}
                            alt={card.alts[3]}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        </div>
                        <div className="col-span-7 row-span-4 overflow-hidden rounded-2xl border-2 border-[#F4D9A0]/75 shadow-md">
                          <img loading="lazy" decoding="async"
                            src={card.images[2]}
                            alt={card.alts[2]}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
