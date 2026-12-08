'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { MapPin, CheckCircle2 } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { setStoredCity } from '@/lib/preferences';

const CITIES = [
  { city: 'Nidamuru', state: 'Andhra Pradesh', stores: 'Active Local Hub' },
  { city: 'Vijayawada', state: 'Andhra Pradesh', stores: 'Nearby Metro Hub' },
  { city: 'Hyderabad', state: 'Telangana', stores: 'Telangana Capital Hub' },
  { city: 'Visakhapatnam', state: 'Andhra Pradesh', stores: 'Coastal Andhra Hub' },
  { city: 'Guntur', state: 'Andhra Pradesh', stores: 'Central Andhra Hub' },
  { city: 'Tirupati', state: 'Andhra Pradesh', stores: 'Rayalaseema Hub' },
  { city: 'Warangal', state: 'Telangana', stores: 'North Telangana Hub' },
  { city: 'Karimnagar', state: 'Telangana', stores: 'Telangana Hub' },
];

export default function LocationsPage() {
  const router = useRouter();
  const [chosen, setChosen] = useState('Nidamuru');

  const selectCity = (city: string, state: string) => {
    const formatted = `${city}, ${state}`;
    setChosen(city);
    setStoredCity(formatted);
    window.dispatchEvent(new CustomEvent('needora_city_change', { detail: formatted }));
    setTimeout(() => router.push('/'), 250);
  };

  return (
    <div className="premium-site min-h-screen bg-[#faf9f5] text-[#182b2a] flex flex-col">
      <Header />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 space-y-6">
        <div>
          <span className="eyebrow">NEIGHBOURHOOD HUBS</span>
          <h1 className="font-display text-3xl font-bold text-[#182b2a] mt-1">Choose Your Neighbourhood</h1>
          <p className="text-xs text-[#687761] mt-1">
            Select your active discovery location to see nearby verified shops, reels, and service experts.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CITIES.map((c) => (
            <button
              key={c.city}
              type="button"
              onClick={() => selectCity(c.city, c.state)}
              className={`rounded-2xl border p-5 text-left transition cursor-pointer ${
                chosen === c.city
                  ? 'border-[#183f36] bg-[#f5f4ec] ring-2 ring-[#183f36]/15'
                  : 'border-[#e5e7df] bg-white hover:border-[#183f36]'
              }`}
            >
              <div className="flex items-center justify-between">
                <MapPin className="h-5 w-5 text-[#183f36]" />
                {chosen === c.city && <CheckCircle2 className="h-4 w-4 text-[#183f36]" />}
              </div>
              <h2 className="mt-3 font-display font-bold text-[#182b2a]">{c.city}</h2>
              <p className="text-xs text-[#687761]">{c.state}</p>
              <p className="mt-2 text-[11px] font-bold text-[#183f36]">{c.stores}</p>
            </button>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
