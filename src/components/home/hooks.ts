'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { DEFAULT_CITY, getStoredCity } from '@/lib/preferences';

function useMedia(query: string, serverValue = false) {
  return useSyncExternalStore(
    (notify) => {
      const media = window.matchMedia(query);
      media.addEventListener('change', notify);
      return () => media.removeEventListener('change', notify);
    },
    () => window.matchMedia(query).matches,
    () => serverValue
  );
}

export const useReducedMotion = () => useMedia('(prefers-reduced-motion: reduce)');
export const useWide = () => useMedia('(min-width: 1000px)', true);

let webgl: boolean | null = null;
function detectWebgl() {
  if (webgl !== null) return webgl;
  try {
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const context = saveData ? null : document.createElement('canvas').getContext('webgl2');
    webgl = Boolean(context);
    context?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    webgl = false;
  }
  return webgl;
}
/** null while unknown, so the page never swaps artwork twice. */
export function useCan3d() {
  const [can, setCan] = useState<boolean | null>(null);
  useEffect(() => setCan(detectWebgl()), []);
  return can;
}

export function useOnScreen<T extends Element>(rootMargin = '0px') {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(false);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setVisible(entry.isIntersecting);
        if (entry.isIntersecting) setSeen(true);
      },
      { rootMargin }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [rootMargin]);
  return { ref, visible, seen };
}

export function useCity() {
  return useSyncExternalStore(
    (notify) => {
      window.addEventListener('needora_city_change', notify);
      return () => window.removeEventListener('needora_city_change', notify);
    },
    getStoredCity,
    () => DEFAULT_CITY
  );
}

export type Coords = { latitude: number; longitude: number };
/** Only present when the visitor has chosen to share their position. */
export function readCoords(): Coords | null {
  try {
    const saved = JSON.parse(localStorage.getItem('needora_user_coords_v1') || 'null');
    return saved && Number.isFinite(saved.lat) && Number.isFinite(saved.lon) ? { latitude: saved.lat, longitude: saved.lon } : null;
  } catch {
    return null;
  }
}

export function distanceKm(a: Coords, b: Coords) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.latitude - a.latitude) * rad) / 2) ** 2 +
    Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(((b.longitude - a.longitude) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

export function whatsappHref(phone: string | undefined, message: string) {
  const digits = String(phone || '').replace(/\D/g, '').replace(/^0+/, '');
  const full = digits.length === 10 ? `91${digits}` : digits;
  return full.length >= 11 ? `https://wa.me/${full}?text=${encodeURIComponent(message)}` : null;
}
