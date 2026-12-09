'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, MapPin, CheckCircle2 } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { setStoredCity } from '@/lib/preferences';

const NEIGHBOURHOODS = [
  { city: 'Nidamanuru', state: 'Andhra Pradesh', stores: 'Primary Neighbourhood Hub' },
  { city: 'Vijayawada', state: 'Andhra Pradesh', stores: 'Central Marketplace Hub' },
  { city: 'Ramavarapadu', state: 'Andhra Pradesh', stores: 'Active Local Hub' },
  { city: 'Benz Circle', state: 'Vijayawada', stores: 'Electronics & Services' },
  { city: 'Patamata', state: 'Vijayawada', stores: 'Home Repairs & Marts' },
  { city: 'Labbipet', state: 'Vijayawada', stores: 'Fashion & Dining' },
  { city: 'Poranki', state: 'Andhra Pradesh', stores: 'Residential Hub' },
  { city: 'Gannavaram', state: 'Andhra Pradesh', stores: 'Airport Corridor Hub' },
];

export default function LocationsPage() {
  const router = useRouter();
  const [chosen, setChosen] = useState('Nidamanuru');

  const selectCity = (city: string, state: string) => {
    const formatted = `${city}, ${state}`;
    setChosen(city);
    setStoredCity(formatted);
    window.dispatchEvent(new CustomEvent('needora_city_change', { detail: formatted }));
    setTimeout(() => router.push('/'), 250);
  };

  return (
    <div className="premium-site min-h-screen bg-[#F3EBDD] text-[#292D29] flex flex-col">
      <Header />
      <main className="nd-perspective mx-auto w-full max-w-5xl flex-1 px-4 py-10 space-y-6">
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#87966A] hover:text-[#244B38]">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Storefront
        </Link>
        <div>
          <span className="eyebrow">NEIGHBOURHOOD HUBS</span>
          <h1 className="font-display text-3xl font-bold text-[#292D29] mt-1">Choose Your Neighbourhood</h1>
          <p className="text-xs text-[#87966A] mt-1">
            Select your active neighbourhood across Nidamanuru, Vijayawada &amp; Ramavarapadu to discover nearby verified shops &amp; experts.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {NEIGHBOURHOODS.map((c) => (
            <button
              key={c.city}
              type="button"
              onClick={() => selectCity(c.city, c.state)}
              className={`nd-3d-card rounded-2xl p-5 text-left cursor-pointer ${
                chosen === c.city ? 'ring-2 ring-[#C49A55] bg-[#DDE8DC]' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <MapPin className="h-5 w-5 text-[#244B38]" />
                {chosen === c.city && <CheckCircle2 className="h-4 w-4 text-[#244B38]" />}
              </div>
              <h2 className="mt-3 font-display font-bold text-[#292D29]">{c.city}</h2>
              <p className="text-xs text-[#87966A]">{c.state}</p>
              <p className="mt-2 text-[11px] font-bold text-[#244B38]">{c.stores}</p>
            </button>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
