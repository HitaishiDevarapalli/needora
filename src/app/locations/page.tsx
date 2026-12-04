'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { MapPin, CheckCircle2 } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { setStoredCity } from '@/lib/preferences';

const CITIES = [
  { city: 'Hyderabad', state: 'Telangana', stores: '1,420+ Shops' },
  { city: 'Vijayawada', state: 'Andhra Pradesh', stores: '940+ Shops' },
  { city: 'Visakhapatnam', state: 'Andhra Pradesh', stores: '880+ Shops' },
  { city: 'Warangal', state: 'Telangana', stores: '460+ Shops' },
  { city: 'Guntur', state: 'Andhra Pradesh', stores: '510+ Shops' },
  { city: 'Tirupati', state: 'Andhra Pradesh', stores: '390+ Shops' },
  { city: 'Nizamabad', state: 'Telangana', stores: '260+ Shops' },
  { city: 'Karimnagar', state: 'Telangana', stores: '310+ Shops' },
];

export default function LocationsPage() {
  const router = useRouter();
  const [chosen, setChosen] = useState('Vijayawada');

  const selectCity = (city: string, state: string) => {
    const formatted = `${city}, ${state}`;
    setChosen(city);
    setStoredCity(formatted);
    window.dispatchEvent(new CustomEvent('needora_city_change', { detail: formatted }));
    setTimeout(() => router.push('/'), 250);
  };

  return (
    <div className="min-h-screen bg-[#F7F8FC] flex flex-col">
      <Header />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 space-y-6">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-[#101A43]">Choose Your City</h1>
          <p className="text-xs text-[#70778A]">Select your active discovery location to see nearby verified shops, reels &amp; pros.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CITIES.map((c) => (
            <button
              key={c.city}
              type="button"
              onClick={() => selectCity(c.city, c.state)}
              className={`rounded-2xl border p-5 text-left transition ${
                chosen === c.city
                  ? 'border-[#FF681E] bg-white ring-2 ring-[#FF681E]/20'
                  : 'border-[#E8EAF0] bg-white hover:border-[#101A43]'
              }`}
            >
              <div className="flex items-center justify-between">
                <MapPin className="h-5 w-5 text-[#FF681E]" />
                {chosen === c.city && <CheckCircle2 className="h-4 w-4 text-[#16865C]" />}
              </div>
              <h2 className="mt-3 font-display font-extrabold text-[#101A43]">{c.city}</h2>
              <p className="text-xs text-[#70778A]">{c.state}</p>
              <p className="mt-2 text-[11px] font-bold text-[#16865C]">{c.stores}</p>
            </button>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
