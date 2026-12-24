'use client';

import { useEffect } from 'react';
import { setStoredCity } from '@/lib/preferences';

const PROMPTED_KEY = 'needora_geo_prompted_v1';
const COORDS_KEY = 'needora_user_coords_v1';

async function resolveLocationLabel(lat: number, lon: number): Promise<string | null> {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&zoom=14`,
      { headers: { Accept: 'application/json' } }
    );
    if (!response.ok) return null;
    const data = await response.json();
    const addr = data?.address || {};
    const area = addr.suburb || addr.neighbourhood || addr.village || addr.town || addr.city_district || addr.city;
    const region = addr.city && addr.city !== area ? addr.city : addr.state;
    if (area && region) return `${area}, ${region}`;
    if (area) return area;
    return null;
  } catch {
    return null;
  }
}

export default function AutoLocationPrompt() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('geolocation' in navigator)) return;

    let cancelled = false;

    const requestPosition = () => {
      try {
        sessionStorage.setItem(PROMPTED_KEY, '1');
      } catch {
        // Ignore storage errors
      }

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          if (cancelled) return;
          const { latitude, longitude } = position.coords;
          try {
            localStorage.setItem(
              COORDS_KEY,
              JSON.stringify({ lat: latitude, lon: longitude, updatedAt: Date.now() })
            );
            window.dispatchEvent(
              new CustomEvent('needora_coords_change', {
                detail: { lat: latitude, lon: longitude },
              })
            );
          } catch {
            // Ignore storage errors
          }

          const label = await resolveLocationLabel(latitude, longitude);
          if (!cancelled && label) {
            setStoredCity(label);
          }
        },
        () => {
          // User declined or location unavailable — keep default city gracefully
        },
        {
          enableHighAccuracy: false,
          timeout: 10000,
          maximumAge: 300000,
        }
      );
    };

    try {
      if (sessionStorage.getItem(PROMPTED_KEY) === '1') return;
    } catch {
      // Ignore storage errors
    }

    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'geolocation' as PermissionName })
        .then((status) => {
          if (cancelled) return;
          if (status.state === 'prompt' || status.state === 'granted') {
            requestPosition();
          }
        })
        .catch(() => {
          if (!cancelled) requestPosition();
        });
    } else {
      requestPosition();
    }

    return () => {
      cancelled = true;
    };
  }, []);

  return null;
}
