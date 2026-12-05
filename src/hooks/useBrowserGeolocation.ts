'use client';

import { useCallback, useState } from 'react';

export interface GeolocationResult {
  latitude: number;
  longitude: number;
  accuracyMeters: number;
  isHighAccuracy: boolean;
  accuracyNote: string;
}

export function describeGpsAccuracy(meters: number): { isHighAccuracy: boolean; note: string } {
  const rounded = Math.round(meters);
  if (rounded <= 50) {
    return { isHighAccuracy: true, note: `High GPS accuracy (±${rounded}m)` };
  }
  if (rounded <= 250) {
    return { isHighAccuracy: true, note: `Moderate GPS accuracy (±${rounded}m) — adjust pin if needed` };
  }
  return {
    isHighAccuracy: false,
    note: `Approximate location (±${rounded}m) — verify your exact address or pin manually`,
  };
}

/**
 * High-accuracy HTML5 Geolocation hook.
 * Never silently substitutes IP/default coordinates and strictly handles permission/timeout/HTTPS states.
 */
export function useBrowserGeolocation() {
  const [detecting, setDetecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GeolocationResult | null>(null);

  const detectLocation = useCallback((): Promise<GeolocationResult | null> => {
    setError(null);

    if (typeof window === 'undefined' || !('geolocation' in navigator)) {
      const msg = 'Your browser does not support GPS location detection. Please search your address manually.';
      setError(msg);
      return Promise.resolve(null);
    }

    if (!window.isSecureContext && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
      const msg = 'GPS location detection requires an HTTPS connection. Please enter your address via Google Places search.';
      setError(msg);
      return Promise.resolve(null);
    }

    setDetecting(true);

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setDetecting(false);
          const latitude = Number(pos.coords.latitude.toFixed(6));
          const longitude = Number(pos.coords.longitude.toFixed(6));
          const accuracyMeters = Number((pos.coords.accuracy || 0).toFixed(1));
          const { isHighAccuracy, note } = describeGpsAccuracy(accuracyMeters);
          const res: GeolocationResult = {
            latitude,
            longitude,
            accuracyMeters,
            isHighAccuracy,
            accuracyNote: note,
          };
          setResult(res);
          resolve(res);
        },
        (geoErr) => {
          setDetecting(false);
          let message = 'Unable to detect your location. Please use address search below.';
          if (geoErr.code === geoErr.PERMISSION_DENIED) {
            message = 'Location permission was denied. Allow GPS access in your browser settings or search your address manually.';
          } else if (geoErr.code === geoErr.POSITION_UNAVAILABLE) {
            message = 'GPS signal is unavailable right now. Please search your locality manually.';
          } else if (geoErr.code === geoErr.TIMEOUT) {
            message = 'GPS detection timed out while waiting for a precise fix. Try again or enter your address manually.';
          }
          setError(message);
          resolve(null);
        },
        {
          enableHighAccuracy: true,
          timeout: 12000,
          maximumAge: 0,
        }
      );
    });
  }, []);

  return { detecting, error, result, detectLocation, clearError: () => setError(null) };
}
