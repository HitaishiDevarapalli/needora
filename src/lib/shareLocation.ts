'use client';

import { setStoredCity } from '@/lib/preferences';

const COORDS_KEY = 'needora_user_coords_v1';

/** Keeps the visitor's position on this device, for "nearest first". */
export function rememberCoords(latitude: number, longitude: number) {
  try {
    localStorage.setItem(COORDS_KEY, JSON.stringify({ lat: latitude, lon: longitude, updatedAt: Date.now() }));
  } catch {
    // Private browsing can block storage.
  }
  window.dispatchEvent(new CustomEvent('needora_coords_change', { detail: { lat: latitude, lon: longitude } }));
}

export function readPosition(options?: PositionOptions): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) reject(new Error('unsupported'));
    else navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });
}

/** Asks the browser for the position, then shows that area across the site. */
export async function shareVisitorArea(): Promise<string | null> {
  const { coords } = await readPosition({ enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
  rememberCoords(coords.latitude, coords.longitude);
  try {
    const response = await fetch(`/api/maps/geocode?lat=${coords.latitude}&lng=${coords.longitude}`, { cache: 'no-store' });
    const hit = response.ok ? (await response.json()).results?.[0] : null;
    const area = hit?.locality || hit?.city;
    if (!area) return null;
    const region = hit.city && hit.city !== area ? hit.city : hit.state;
    const label = region ? `${area}, ${region}` : area;
    setStoredCity(label);
    return label;
  } catch {
    return null;
  }
}
