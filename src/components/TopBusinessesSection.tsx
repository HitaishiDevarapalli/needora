'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Star,
  MapPin,
  Phone,
  MessageCircle,
  Send,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import { VERIFIED_MERCHANT_LISTINGS as MOCK_MERCHANT_LISTINGS } from '@/lib/catalog/taxonomy';
import { getStoredBusinesses } from '@/lib/storage';
import { DEFAULT_CITY, getCityKey, getStoredCity } from '@/lib/preferences';
import { MerchantListing } from '@/types';

interface TopBusinessesSectionProps {
  onEnquire?: (business: {
    id: string;
    name: string;
    category: string;
    phone: string;
    whatsapp: string;
    location: string;
  }) => void;
}

export default function TopBusinessesSection({ onEnquire }: TopBusinessesSectionProps) {
  const [selectedCity, setSelectedCity] = useState(DEFAULT_CITY);
  const [displayedMerchants, setDisplayedMerchants] = useState<MerchantListing[]>([]);

  useEffect(() => {
    setSelectedCity(getStoredCity());

    const handleCityUpdate = (e: Event) => {
      const custom = e as CustomEvent<string>;
      setSelectedCity(custom.detail || getStoredCity());
    };
    window.addEventListener('needora_city_change', handleCityUpdate);
    return () => window.removeEventListener('needora_city_change', handleCityUpdate);
  }, []);

  useEffect(() => {
    const update = () => {
    const stored = getStoredBusinesses().map((b, idx): MerchantListing => ({
      id: b.id,
      name: b.name,
      slug: b.slug,
      categorySlug: b.category.toLowerCase().replace(/\s+/g, '-'),
      subCategorySlug: 'general',
      rating: 0,
      ratingCount: 0,
      location: b.address || b.city,
      city: b.city,
      address: b.address,
      phone: b.phone,
      displayPhone: b.phone,
      whatsapp: b.phone.replace(/\D/g, ''),
      image:
        b.coverImage ||
        'https://images.unsplash.com/photo-1556740738-b6a63e27c4df?w=600&auto=format&fit=crop&q=80',
      services: [b.category],
      verified: b.verified,
      distanceKm: undefined,
    }));

    const combined = stored;
    const cityKey = getCityKey(selectedCity);

    const inCity =
      cityKey === 'default'
        ? []
        : combined.filter((m) => m.city.toLowerCase().includes(cityKey.toLowerCase()));
    const others = combined.filter(
      (m) => !inCity.some((c) => c.id === m.id)
    );

    setDisplayedMerchants([...inCity, ...others].slice(0, 4));
    };
    update();
    window.addEventListener('needora_storage_update', update);
    return () => window.removeEventListener('needora_storage_update', update);
  }, [selectedCity]);

  const cityKey = getCityKey(selectedCity);
  const cityTitle = cityKey === 'default' ? 'your area' : cityKey;

  return (
    <section id="top-businesses" className="py-16 bg-slate-50 border-t border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Top businesses near you
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-1">
              Trusted local merchants and service providers in {cityTitle}.
            </p>
          </div>

          <Link
            href="/explore"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700 transition-colors self-start sm:self-auto group"
          >
            <span>Explore All</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {displayedMerchants.map((merchant, idx) => {
            const distance = merchant.distanceKm;
            const cleanWhatsapp = merchant.whatsapp.startsWith('91')
              ? merchant.whatsapp
              : `91${merchant.whatsapp.replace(/\D/g, '')}`;
            const whatsappUrl = `https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(
              `Hi ${merchant.name}, I found your business on Needora and would like to enquire.`
            )}`;

            return (
              <div
                key={merchant.id}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md hover:border-brand-300 transition-all flex flex-col"
              >
                {/* Image */}
                <Link
                  href={`/businesses/${merchant.id}`}
                  className="relative h-44 w-full bg-slate-100 overflow-hidden block group"
                >
                  <img loading="lazy" decoding="async"
                    src={merchant.image}
                    alt={merchant.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  {merchant.verified && (
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-xs text-accent-700 text-[11px] font-semibold shadow-xs">
                      <ShieldCheck className="w-3.5 h-3.5 text-accent-600" />
                      <span>Verified</span>
                    </span>
                  )}
                </Link>

                {/* Content */}
                <div className="p-4 flex flex-col flex-1">
                  <Link href={`/businesses/${merchant.id}`} className="group">
                    <h3 className="text-base font-bold text-slate-900 group-hover:text-brand-700 transition-colors line-clamp-1">
                      {merchant.name}
                    </h3>
                  </Link>

                  <p className="text-xs text-slate-500 mt-1 line-clamp-1 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{merchant.location}</span>
                  </p>

                  {/* Rating & Distance */}
                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100 text-xs">
                    <div className="flex items-center gap-1 font-semibold text-slate-800">
                      <Star className="w-3.5 h-3.5 fill-blue-400 text-blue-400" />
                      <span>{merchant.rating.toFixed(1)}</span>
                      <span className="text-slate-400 font-normal">
                        ({merchant.ratingCount})
                      </span>
                    </div>
                    <span className="text-slate-600 font-medium">
                      {distance == null ? merchant.city : distance.toFixed(1) + ' km away'}
                    </span>
                  </div>

                  {/* Call / WhatsApp / Enquire Buttons */}
                  <div className="grid grid-cols-3 gap-2 mt-4">
                    <a
                      href={`tel:${merchant.phone}`}
                      className="flex items-center justify-center gap-1 py-2 px-2 rounded-xl border border-slate-200 hover:border-brand-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                      <span>Call</span>
                    </a>

                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-1 py-2 px-2 rounded-xl border border-accent-200 bg-accent-50 hover:bg-accent-100 text-accent-700 text-xs font-semibold transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>WhatsApp</span>
                    </a>

                    <button
                      type="button"
                      onClick={() =>
                        onEnquire &&
                        onEnquire({
                          id: merchant.id,
                          name: merchant.name,
                          category: merchant.services[0] || merchant.categorySlug,
                          phone: merchant.phone,
                          whatsapp: merchant.whatsapp,
                          location: merchant.location,
                        })
                      }
                      className="flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Send className="w-3 h-3 shrink-0" />
                      <span>Enquire</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
