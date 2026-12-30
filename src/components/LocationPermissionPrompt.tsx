'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Loader2, LocateFixed, MapPin, X } from 'lucide-react';
import { shareVisitorArea } from '@/lib/shareLocation';

/** Kept for this visit only, so every new visit asks again. */
const LATER_KEY = 'needora_location_later_v2';
/** Someone who blocked it in the browser is reminded how to turn it on, but not at every visit. */
const BLOCKED_KEY = 'needora_location_blocked_v1';
const SESSION_KEY = 'needora_geo_prompted_v1';
const REMIND_MS = 3 * 24 * 60 * 60 * 1000;
// Customers are asked while they browse, not while they sign in, register or work in a dashboard.
// The location page asks by itself.
const QUIET = /^\/(admin|auth|login|signup|partner|business|retailer|service-partner|provider|merchant|security-check|locations|sell)(\/|$)/;

export default function LocationPermissionPrompt() {
  const quiet = QUIET.test(usePathname() || '');
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [error, setError] = useState('');
  const allowButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (quiet || !('geolocation' in navigator)) return;
    let timer = 0;
    let live = true;
    const ask = (isBlocked = false) => {
      try {
        if (sessionStorage.getItem(LATER_KEY)) return;
        if (isBlocked && Date.now() - Number(localStorage.getItem(BLOCKED_KEY) || 0) < REMIND_MS) return;
      } catch {
        return;
      }
      setBlocked(isBlocked);
      timer = window.setTimeout(() => setOpen(true), 1200);
    };
    const refresh = () => {
      try {
        if (sessionStorage.getItem(SESSION_KEY)) return;
        sessionStorage.setItem(SESSION_KEY, '1');
      } catch {
        // Ask the browser again when storage is blocked; permission was already given.
      }
      void shareVisitorArea().catch(() => undefined);
    };
    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'geolocation' })
        .then(({ state }) => {
          if (!live) return;
          if (state === 'granted') refresh();
          else ask(state === 'denied');
        })
        .catch(() => live && ask());
    } else ask();
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [quiet]);

  const later = () => {
    try {
      sessionStorage.setItem(LATER_KEY, '1');
      if (blocked) localStorage.setItem(BLOCKED_KEY, String(Date.now()));
    } catch {
      // It will ask again next visit.
    }
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    allowButton.current?.focus();
    const close = (event: KeyboardEvent) => event.key === 'Escape' && later();
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);

  const allow = async () => {
    setBusy(true);
    setError('');
    try {
      await shareVisitorArea();
      sessionStorage.setItem(SESSION_KEY, '1');
      setOpen(false);
    } catch (problem) {
      const denied = (problem as GeolocationPositionError)?.code === 1;
      if (denied) setBlocked(true);
      else setError('We couldn’t find your location just now. Try again, or choose your area.');
    } finally {
      setBusy(false);
    }
  };

  const choose = () => {
    later();
    window.dispatchEvent(new Event('needora_open_location'));
  };

  if (!open || quiet) return null;
  return (
    <div className="fixed inset-0 z-[95] grid place-items-center bg-[#062B2A]/30 p-4" onClick={later}>
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="location-ask-title"
        aria-describedby="location-ask-about"
        onClick={(event) => event.stopPropagation()}
        className="relative w-full max-w-[400px] rounded-3xl bg-white px-6 pb-6 pt-8 text-center shadow-[0_28px_64px_-20px_rgba(6,43,42,0.4)]"
      >
        <button type="button" onClick={later} aria-label="Close" className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full text-[#546C68] hover:bg-[#F5F8F6]">
          <X className="h-5 w-5" />
        </button>
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#E3F1EC] text-[#0B7268]">
          <MapPin className="h-7 w-7" />
        </span>
        <h2 id="location-ask-title" className="mt-5 text-xl font-bold text-[#0C2422]">{blocked ? 'Location is turned off for Needora' : 'Allow Needora to use your location?'}</h2>
        <p id="location-ask-about" className="mt-2 text-[15px] leading-relaxed text-[#546C68]">
          {blocked ? 'To turn it on, open the site settings next to the web address, set Location to Allow, then press Try again.' : 'We’ll show the shops and services closest to you first.'}
        </p>
        {error && <p role="alert" className="mt-4 rounded-xl bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#991B1B]">{error}</p>}
        <div className="mt-6 grid gap-2">
          <button ref={allowButton} type="button" onClick={() => void allow()} disabled={busy} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0B7268] px-5 text-[15px] font-bold text-white hover:bg-[#095A54]">
            {busy ? <Loader2 className="h-[18px] w-[18px] animate-spin" /> : <LocateFixed className="h-[18px] w-[18px]" />}
            {busy ? 'Finding you…' : blocked ? 'Try again' : 'Allow location'}
          </button>
          <button type="button" onClick={choose} className="min-h-12 rounded-xl border border-[#DAE5E1] px-5 text-[15px] font-semibold text-[#0C2422] hover:bg-[#F5F8F6]">
            Choose my area
          </button>
          <button type="button" onClick={later} className="min-h-11 text-sm font-semibold text-[#546C68] hover:text-[#0C2422]">Not now</button>
        </div>
      </section>
    </div>
  );
}
