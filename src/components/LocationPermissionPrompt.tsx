'use client';

import { useEffect, useState } from 'react';
import { Loader2, LocateFixed, MapPin, X } from 'lucide-react';
import { setStoredCity } from '@/lib/preferences';

const PROMPT_KEY = 'needora_location_prompt_seen_v1';

export default function LocationPermissionPrompt() {
  const [open, setOpen] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      if (localStorage.getItem(PROMPT_KEY) === 'granted' || sessionStorage.getItem(PROMPT_KEY) === 'dismissed') {
        return;
      }
    } catch {
      return;
    }

    // If browser already granted geolocation permission, skip nagging popup
    if ('permissions' in navigator && typeof navigator.permissions.query === 'function') {
      navigator.permissions
        .query({ name: 'geolocation' as PermissionName })
        .then((status) => {
          if (status.state === 'granted') {
            try {
              localStorage.setItem(PROMPT_KEY, 'granted');
            } catch {}
            return;
          }
          const timer = window.setTimeout(() => setOpen(true), 1200);
          return () => window.clearTimeout(timer);
        })
        .catch(() => {
          window.setTimeout(() => setOpen(true), 1200);
        });
      return;
    }

    const timer = window.setTimeout(() => setOpen(true), 1200);
    return () => window.clearTimeout(timer);
  }, []);

  const dismiss = () => {
    try {
      sessionStorage.setItem(PROMPT_KEY, 'dismissed');
    } catch {}
    setOpen(false);
  };

  const allowAndDetect = () => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setError('Location services are not available in this browser.');
      return;
    }
    setDetecting(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const res = await fetch(
            `/api/maps/geocode?lat=${encodeURIComponent(String(latitude))}&lng=${encodeURIComponent(String(longitude))}`,
            { cache: 'no-store' }
          );
          if (res.ok) {
            const data = await res.json();
            const label =
              data?.result?.locality ||
              data?.result?.city ||
              data?.results?.[0]?.locality ||
              data?.results?.[0]?.city ||
              data?.results?.[0]?.formattedAddress;
            if (label && typeof label === 'string') {
              setStoredCity(label);
            }
          }
        } catch {
          // Keep current city label if reverse geocode fails
        }
        try {
          localStorage.setItem(PROMPT_KEY, 'granted');
        } catch {}
        window.dispatchEvent(new Event('needora_city_change'));
        setDetecting(false);
        setOpen(false);
      },
      (err) => {
        setDetecting(false);
        if (err.code === err.PERMISSION_DENIED) {
          setError('Location permission denied. You can choose your locality in the header anytime.');
        } else {
          setError('Could not detect your location right now. Please select a locality manually.');
        }
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 120000 }
    );
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="needora-loc-prompt-title"
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 z-[95] flex justify-center sm:justify-end pointer-events-none"
    >
      <div className="pointer-events-auto w-full max-w-[360px] rounded-3xl bg-white border border-[#0B1830]/15 shadow-[0_24px_60px_-24px_rgba(11, 24, 48,0.35)] overflow-hidden">
        <div className="h-1 w-full bg-gradient-to-r from-[#0B1830] via-[#2563EB] to-[#EAF3FF]" />
        <div className="p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-2xl bg-[#F5F8FC] border border-[#2563EB]/30 flex items-center justify-center text-[#0B1830] shrink-0">
                <MapPin className="w-5 h-5" />
              </span>
              <div>
                <h2
                  id="needora-loc-prompt-title"
                  className="font-serif text-base font-bold text-[#334155]"
                >
                  Detect my location
                </h2>
                <p className="text-xs leading-relaxed text-[#64748B] mt-0.5">
                  Allow while visiting to find nearby verified shops, products &amp; home experts.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={dismiss}
              aria-label="Close location prompt"
              className="p-1 rounded-full text-[#64748B] hover:bg-[#F5F8FC] hover:text-[#0B1830] cursor-pointer transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {error && (
            <p className="text-[11px] font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={allowAndDetect}
              disabled={detecting}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0B1830] hover:bg-[#0B1830] text-white px-4 py-2.5 text-xs font-bold shadow-sm disabled:opacity-60 cursor-pointer transition"
            >
              {detecting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Detecting…
                </>
              ) : (
                <>
                  <LocateFixed className="w-3.5 h-3.5" />
                  Allow while visiting
                </>
              )}
            </button>
            <button
              type="button"
              onClick={dismiss}
              disabled={detecting}
              className="rounded-xl border border-[#0B1830]/20 bg-[#F5F8FC]/70 hover:bg-[#F5F8FC] text-[#0B1830] px-3.5 py-2.5 text-xs font-semibold cursor-pointer transition"
            >
              Not now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
