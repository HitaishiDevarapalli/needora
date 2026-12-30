'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { MapPin } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import PageHead from '@/components/ui/PageHead';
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
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 py-10 space-y-6">
        <PageHead
          title="Choose your area"
          text="Pick a place, or move the pin on the map, to see shops and services near it."
          action={<button type="button" onClick={() => selectCity(chosen, true)} className="min-h-11 rounded-xl bg-[#0B7268] px-5 font-semibold text-white hover:bg-[#095A54]">Show {chosen.city}</button>}
        />

        {/* Live Interactive OpenStreetMap View */}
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
                aria-pressed={active}
                className={`flex min-h-[72px] items-center gap-3 rounded-xl border px-4 text-left ${active ? 'border-[#0B7268] bg-[#E3F1EC]' : 'border-[#DAE5E1] bg-white hover:border-[#0B7268]'}`}
              >
                <MapPin className="h-5 w-5 shrink-0 text-[#0B7268]" strokeWidth={1.7} aria-hidden="true" />
                <span><span className="block font-semibold">{c.city}</span><span className="block text-sm text-[#546C68]">{c.state}</span></span>
              </button>
            );
          })}
        </div>
      </main>
      <Footer />
    </div>
  );
}
