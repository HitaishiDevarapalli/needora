'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowUpRight, CheckCircle2, MapPin, Navigation } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import GoogleMapsView, { type MapMarkerItem } from '@/components/maps/GoogleMapsView';
import { setStoredCity } from '@/lib/preferences';

const NEIGHBOURHOODS = [
  {
    city: 'Nidamanuru',
    state: 'Andhra Pradesh',
    stores: 'Primary Neighbourhood Hub',
    lat: 16.5262,
    lng: 80.7066,
  },
  {
    city: 'Vijayawada',
    state: 'Andhra Pradesh',
    stores: 'Central Marketplace Hub',
    lat: 16.5062,
    lng: 80.648,
  },
  {
    city: 'Ramavarapadu',
    state: 'Andhra Pradesh',
    stores: 'Active Local Hub',
    lat: 16.5215,
    lng: 80.6744,
  },
  {
    city: 'Benz Circle',
    state: 'Vijayawada',
    stores: 'Electronics & Services',
    lat: 16.4971,
    lng: 80.6562,
  },
  {
    city: 'Patamata',
    state: 'Vijayawada',
    stores: 'Home Repairs & Marts',
    lat: 16.4945,
    lng: 80.6625,
  },
  {
    city: 'Labbipet',
    state: 'Vijayawada',
    stores: 'Fashion & Dining',
    lat: 16.5015,
    lng: 80.6448,
  },
  {
    city: 'Poranki',
    state: 'Andhra Pradesh',
    stores: 'Residential Hub',
    lat: 16.4801,
    lng: 80.7037,
  },
  {
    city: 'Gannavaram',
    state: 'Andhra Pradesh',
    stores: 'Airport Corridor Hub',
    lat: 16.5414,
    lng: 80.805,
  },
];

export default function LocationsPage() {
  const router = useRouter();
  const [chosen, setChosen] = useState(NEIGHBOURHOODS[0]);

  const mapMarkers: MapMarkerItem[] = useMemo(
    () =>
      NEIGHBOURHOODS.map((hub) => ({
        id: `hub-${hub.city.toLowerCase().replace(/\s+/g, '-')}`,
        name: `${hub.city} Hub`,
        type: 'shop',
        category: hub.stores,
        address: `${hub.city}, ${hub.state}`,
        locality: hub.city,
        city: hub.city,
        latitude: hub.lat,
        longitude: hub.lng,
        verified: true,
        href: `/search?city=${encodeURIComponent(hub.city)}`,
      })),
    []
  );

  const selectCity = (hub: (typeof NEIGHBOURHOODS)[number], navigateHome = false) => {
    const formatted = `${hub.city}, ${hub.state}`;
    setChosen(hub);
    setStoredCity(formatted);
    window.dispatchEvent(new CustomEvent('needora_city_change', { detail: formatted }));
    if (navigateHome) {
      setTimeout(() => router.push('/'), 220);
    }
  };

  return (
    <div className="premium-site min-h-screen flex flex-col">
      <Header />
      <main className="nd-perspective mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 py-10 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#000080] hover:text-[#000060] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Storefront
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                `${chosen.city}, ${chosen.state}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#000080] bg-white px-4 py-2 text-xs font-bold text-[#000080] transition-colors hover:bg-[#000080] hover:text-white"
            >
              <MapPin className="h-3.5 w-3.5" />
              <span>Open in Google Maps</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={() => selectCity(chosen, true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#000080] px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#000060] cursor-pointer"
            >
              <Navigation className="h-3.5 w-3.5" />
              <span>Explore {chosen.city} Now</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <span className="eyebrow">GOOGLE MAPS NEIGHBOURHOOD EXPLORER</span>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#111827] tracking-tight">
            Choose Your Neighbourhood
          </h1>
          <p className="text-sm text-[#525B6B] max-w-2xl">
            Explore Nidamanuru, Vijayawada &amp; Ramavarapadu on interactive Google Maps, check
            live driving routes, or pin your exact area to filter nearby verified shops and service
            experts.
          </p>
        </div>

        {/* Live Interactive Google Maps View */}
        <GoogleMapsView
          mode="directory"
          heightClass="h-[380px] sm:h-[420px]"
          markers={mapMarkers}
          selectedLocation={{
            latitude: chosen.lat,
            longitude: chosen.lng,
            address: `${chosen.city}, ${chosen.state}`,
            locality: chosen.city,
            city: chosen.city,
          }}
          onLocationChange={(loc) => {
            const formatted = `${loc.locality || loc.city}, ${loc.state}`;
            setStoredCity(formatted);
            window.dispatchEvent(new CustomEvent('needora_city_change', { detail: formatted }));
          }}
        />

        {/* Neighbourhood Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {NEIGHBOURHOODS.map((c) => {
            const active = chosen.city === c.city;
            return (
              <button
                key={c.city}
                type="button"
                onClick={() => selectCity(c, false)}
                onDoubleClick={() => selectCity(c, true)}
                className={`nd-3d-card rounded-2xl p-5 text-left cursor-pointer transition-all ${
                  active ? 'ring-2 ring-[#000080] bg-white' : 'bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="nd-3d-icon-orb w-9 h-9 rounded-xl flex items-center justify-center">
                    <MapPin className="h-4 w-4" />
                  </span>
                  {active && <CheckCircle2 className="h-4 w-4 text-[#000080]" />}
                </div>
                <h2 className="mt-3.5 font-serif text-base font-bold text-[#111827]">{c.city}</h2>
                <p className="text-xs text-[#525B6B]">{c.state}</p>
                <p className="mt-2.5 text-[11px] font-bold text-[#000080]">{c.stores}</p>
              </button>
            );
          })}
        </div>
      </main>
      <Footer />
    </div>
  );
}
