'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Loader2, MapPin, Search } from 'lucide-react';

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
  geohash?: string;
}

interface Suggestion {
  placeId: string;
  description: string;
  mainText: string;
  secondaryText: string;
  formattedAddress?: string;
  locality?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
  latitude?: number;
  longitude?: number;
  geohash?: string;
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

    if (item.latitude != null && item.longitude != null) {
      onSelect({
        placeId: item.placeId,
        formattedAddress: item.formattedAddress || item.description,
        locality: item.locality || item.mainText || '',
        city: item.city || item.locality || item.mainText || '',
        state: item.state || '',
        country: item.country || 'India',
        postalCode: item.postalCode || '',
        latitude: Number(item.latitude),
        longitude: Number(item.longitude),
        geohash: item.geohash,
      });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/maps/places?placeId=${encodeURIComponent(item.placeId)}`, {
        cache: 'no-store',
      });
      const json = await res.json().catch(() => ({}));
      if (json?.place?.latitude != null && json?.place?.longitude != null) {
        onSelect({
          placeId: item.placeId,
          formattedAddress: json.place.formattedAddress || item.description,
          locality: json.place.locality || item.mainText || '',
          city: json.place.city || json.place.locality || item.mainText || '',
          state: json.place.state || '',
          country: json.place.country || 'India',
          postalCode: json.place.postalCode || '',
          latitude: Number(json.place.latitude),
          longitude: Number(json.place.longitude),
          geohash: json.place.geohash,
        });
      }
    } catch {
      // Ignore transient place lookup error
    } finally {
      setLoading(false);
    }
  };

  const handleEnterSearch = async () => {
    const q = value.trim();
    if (q.length < 2) return;
    if (suggestions.length > 0 && open) {
      await choose(suggestions[0]);
      return;
    }
    setOpen(false);
    setLoading(true);
    try {
      const res = await fetch(`/api/maps/geocode?q=${encodeURIComponent(q)}`, { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      const hit = json?.results?.[0];
      if (hit && hit.latitude != null && hit.longitude != null) {
        onChange(hit.formattedAddress || q);
        onSelect({
          placeId: hit.placeId,
          formattedAddress: hit.formattedAddress || q,
          locality: hit.locality || hit.city || '',
          city: hit.city || hit.locality || '',
          state: hit.state || '',
          country: hit.country || 'India',
          postalCode: hit.postalCode || '',
          latitude: Number(hit.latitude),
          longitude: Number(hit.longitude),
          geohash: hit.geohash,
        });
      }
    } catch {
      // Ignore transient geocode error
    } finally {
      setLoading(false);
    }
  };

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#546C68]" />
        <input
          type="text"
          value={value}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              void handleEnterSearch();
            }
          }}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          className="w-full rounded-xl border border-[#062B2A]/20 bg-white py-2.5 pl-9 pr-9 text-xs text-[#2C4643] placeholder:text-[#546C68] outline-none focus:border-[#062B2A]"
        />
        {loading && <Loader2 className="absolute right-3 h-4 w-4 animate-spin text-[#0B7268]" />}
      </div>

      {open && suggestions.length > 0 && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1.5 max-h-60 overflow-y-auto rounded-2xl border border-[#062B2A]/15 bg-white p-1.5 shadow-xl">
          {suggestions.map((item) => (
            <button
              key={item.placeId}
              type="button"
              onClick={() => void choose(item)}
              className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left text-xs transition hover:bg-[#F5F8F6] cursor-pointer"
            >
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0B7268]" />
              <div className="min-w-0 flex-1">
                <p className="font-bold text-[#2C4643] truncate">{item.mainText}</p>
                {item.secondaryText && (
                  <p className="text-[11px] text-[#546C68] truncate">{item.secondaryText}</p>
                )}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
