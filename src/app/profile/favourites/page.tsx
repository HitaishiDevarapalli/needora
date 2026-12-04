'use client';

import React, { useState } from 'react';
import { MessageCircle, HeartOff } from 'lucide-react';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';

const INITIAL_FAVS = [
  {
    id: 'fav-1',
    merchant_type: 'retailer',
    name: 'Vijay Digitals - Benz Circle',
    city: 'Vijayawada, Andhra Pradesh',
    phone: '919848011223',
  },
  {
    id: 'fav-2',
    merchant_type: 'service_provider',
    name: 'Sai CoolTech AC & Appliance Services',
    city: 'Madhapur, Hyderabad, Telangana',
    phone: '919849055441',
  },
];

export default function ProfileFavouritesPage() {
  const [favs, setFavs] = useState(INITIAL_FAVS);

  return (
    <ProfileSubpageShell
      title="Favourite Businesses & Technicians"
      subtitle="Preferred verified merchants saved in customer_favourites across Telangana & Andhra Pradesh."
    >
      <div className="space-y-3">
        {favs.map((f) => (
          <div key={f.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4">
            <div>
              <span className="rounded bg-orange-50 px-2 py-0.5 text-[10px] font-bold uppercase text-brand-700">
                {f.merchant_type === 'retailer' ? 'Retailer Partner' : 'Service Provider'}
              </span>
              <h3 className="mt-1 font-bold text-navy-900">{f.name}</h3>
              <p className="text-xs text-slate-500">{f.city}</p>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={`https://wa.me/${f.phone}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
              </a>
              <button
                type="button"
                onClick={() => setFavs((prev) => prev.filter((x) => x.id !== f.id))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-red-50 hover:text-red-600"
              >
                <HeartOff className="h-3.5 w-3.5" /> Remove
              </button>
            </div>
          </div>
        ))}
      </div>
    </ProfileSubpageShell>
  );
}
