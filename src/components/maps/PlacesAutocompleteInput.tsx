'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Loader2, MapPin, Search } from 'lucide-react';
import { checkResponseForMapsQuota } from './MapsQuotaBanner';

export interface PlaceSelection {
  placeId?: string;
  formattedAddress: string;
  locality: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
  latitude: number;
  longitude: number;
}

interface Suggestion {
  placeId: string;
  description: string;
  mainText: string;
  secondaryText: string;
}

export default function PlacesAutocompleteInput({
  value,
  onChange,
  onSelect,
  placeholder = 'Search address, locality, or landmark…',
  className = '',
}: {
  value: string;
  onChange: (val: string) => void;
  onSelect: (place: PlaceSelection) => void;
  placeholder?: string;
  className?: string;
}) {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, []);

  useEffect(() => {
    const q = value.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/maps/places?input=${encodeURIComponent(q)}`, {
          cache: 'no-store',
        });
        const json = await res.json().catch(() => ({}));
        if (checkResponseForMapsQuota(res, json)) {
          setSuggestions([]);
          return;
        }
        setSuggestions(Array.isArray(json.suggestions) ? json.suggestions : []);
      } catch {
        setSuggestions([]);
      } finally {
        setLoading(false);
      }
    }, 260);
    return () => clearTimeout(timer);
  }, [value]);

  const choose = async (item: Suggestion) => {
    setOpen(false);
    onChange(item.description);
    setLoading(true);
    try {
      const res = await fetch(`/api/maps/places?placeId=${encodeURIComponent(item.placeId)}`, {
        cache: 'no-store',
      });
      const json = await res.json().catch(() => ({}));
      if (checkResponseForMapsQuota(res, json)) return;
      if (json?.place?.latitude != null && json?.place?.longitude != null) {
        onSelect({
          placeId: item.placeId,
          formattedAddress: json.place.formattedAddress || item.description,
          locality: json.place.locality || item.mainText || '',
          city: json.place.city || 'Nidamanuru',
          state: json.place.state || 'Andhra Pradesh',
          country: json.place.country || 'India',
          postalCode: json.place.postalCode || '',
          latitude: Number(json.place.latitude),
          longitude: Number(json.place.longitude),
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <div className="flex items-center rounded-xl border border-[#c8f9dc]/25 bg-[#041a12]/90 px-3 py-2 focus-within:border-[#78edb0] transition-colors">
        <Search className="w-4 h-4 text-[#78edb0] mr-2 shrink-0" />
        <input
          type="text"
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          className="w-full text-xs sm:text-sm text-white placeholder:text-[#9fc5b0] outline-none bg-transparent"
        />
        {loading && <Loader2 className="w-4 h-4 animate-spin text-[#78edb0] ml-2 shrink-0" />}
      </div>
      {open && suggestions.length > 0 && (
        <ul className="absolute left-0 right-0 mt-1.5 z-50 max-h-64 overflow-auto rounded-xl border border-[#c8f9dc]/25 bg-[#071e16] shadow-2xl divide-y divide-[#c8f9dc]/10">
          {suggestions.map((s) => (
            <li key={s.placeId}>
              <button
                type="button"
                onClick={() => void choose(s)}
                className="w-full flex items-start gap-2.5 px-3.5 py-2.5 text-left hover:bg-[#103829] cursor-pointer transition-colors"
              >
                <MapPin className="w-4 h-4 text-[#78edb0] mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">{s.mainText}</div>
                  {s.secondaryText && (
                    <div className="text-[11px] text-[#b9f3ce]/80 truncate">{s.secondaryText}</div>
                  )}
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
