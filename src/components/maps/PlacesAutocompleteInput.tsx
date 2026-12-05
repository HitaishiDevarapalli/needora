'use client';

import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Search, Loader2 } from 'lucide-react';

export interface PlaceSelection {
  placeId: string;
  formattedAddress: string;
  streetAddress: string;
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

interface PlacesAutocompleteInputProps {
  value: string;
  onChange: (text: string) => void;
  onSelectPlace: (place: PlaceSelection) => void;
  placeholder?: string;
  biasLat?: number | null;
  biasLng?: number | null;
  className?: string;
}

export default function PlacesAutocompleteInput({
  value,
  onChange,
  onSelectPlace,
  placeholder = 'Search street, locality, landmark or pincode...',
  biasLat,
  biasLng,
  className = '',
}: PlacesAutocompleteInputProps) {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const sessionTokenRef = useRef<string>('');
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!sessionTokenRef.current && typeof crypto !== 'undefined') {
      sessionTokenRef.current = crypto.randomUUID();
    }
    const handleOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const trimmed = value.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setApiError(null);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      setApiError(null);
      try {
        const res = await fetch('/api/maps/places', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            input: trimmed,
            sessionToken: sessionTokenRef.current,
            latitude: typeof biasLat === 'number' ? biasLat : undefined,
            longitude: typeof biasLng === 'number' ? biasLng : undefined,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          setApiError(json.error || 'Autocomplete unavailable');
          setSuggestions([]);
        } else {
          setSuggestions(Array.isArray(json.suggestions) ? json.suggestions : []);
          setOpen(true);
        }
      } catch {
        setApiError('Unable to reach Google Places Autocomplete.');
      } finally {
        setLoading(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [value, biasLat, biasLng]);

  const handlePickSuggestion = async (s: Suggestion) => {
    setOpen(false);
    setLoading(true);
    setApiError(null);
    try {
      const res = await fetch(
        `/api/maps/places?placeId=${encodeURIComponent(s.placeId)}&sessionToken=${encodeURIComponent(
          sessionTokenRef.current
        )}`
      );
      const json = await res.json();
      if (typeof crypto !== 'undefined') {
        sessionTokenRef.current = crypto.randomUUID();
      }
      if (res.ok && json.place?.latitude != null && json.place?.longitude != null) {
        onChange(json.place.formattedAddress || s.description);
        onSelectPlace(json.place);
      } else {
        setApiError(json.error || 'Unable to fetch coordinates for selected place.');
      }
    } catch {
      setApiError('Failed to retrieve place coordinates.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      <div className="relative flex items-center">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
        <input
          type="text"
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            if (!open) setOpen(true);
          }}
          onFocus={() => {
            if (suggestions.length > 0) setOpen(true);
          }}
          placeholder={placeholder}
          aria-label="Google Places address search"
          className="w-full pl-9 pr-8 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none focus:border-navy-700"
        />
        {loading && (
          <Loader2 className="w-3.5 h-3.5 text-brand-500 animate-spin absolute right-3" />
        )}
      </div>

      {apiError && (
        <p className="mt-1 text-[11px] font-medium text-amber-700">{apiError}</p>
      )}

      {open && suggestions.length > 0 && (
        <ul className="absolute z-50 left-0 right-0 mt-1 rounded-xl border border-slate-200 bg-white shadow-lg max-h-60 overflow-y-auto divide-y divide-slate-100">
          {suggestions.map((s) => (
            <li key={s.placeId}>
              <button
                type="button"
                onClick={() => void handlePickSuggestion(s)}
                className="w-full text-left px-3 py-2.5 hover:bg-slate-50 flex items-start gap-2.5 transition-colors cursor-pointer"
              >
                <MapPin className="w-4 h-4 text-brand-500 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-navy-900 truncate">{s.mainText}</p>
                  {s.secondaryText && (
                    <p className="text-[11px] text-slate-500 truncate">{s.secondaryText}</p>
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
