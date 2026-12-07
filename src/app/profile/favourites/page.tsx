'use client';

import React, { useState } from 'react';
import { MessageCircle, HeartOff } from 'lucide-react';
import { useAccountRecords } from '@/hooks/useAccountRecords';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';

export default function ProfileFavouritesPage() {
  const { records: favs, error, loading, mutate } = useAccountRecords<{
    id: string; merchant_type: string; name: string; city: string; phone: string;
  }>('favourites');

  return (
    <ProfileSubpageShell
      error={error} loading={loading}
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
                onClick={() => void mutate('DELETE', { id: f.id })}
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
