'use client';

let sdkPromise: Promise<any> | null = null;

export const NEEDORA_MAP_ID =
  process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || 'DEMO_MAP_ID';

/**
 * Loads the Google Maps JavaScript SDK strictly once across the entire Next.js session.
 * Imports Maps, AdvancedMarkerElement, Places, and Geometry libraries on demand.
 */
export function loadGoogleMapsSdk(): Promise<{
  maps: any;
  Map: any;
  AdvancedMarkerElement: any;
  PinElement: any;
  encoding: any;
}> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Maps can only be loaded in the browser.'));
  }

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '';
  if (!apiKey) {
    return Promise.reject(
      new Error('NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is not configured in environment variables.')
    );
  }

  if (sdkPromise) return sdkPromise;

  sdkPromise = new Promise((resolve, reject) => {
    const finishLoad = async () => {
      try {
        const g = (window as any).google;
        if (!g?.maps) {
          throw new Error('Google Maps JavaScript SDK unavailable after script load.');
        }

        const mapsLib = g.maps.importLibrary
          ? await g.maps.importLibrary('maps')
          : { Map: g.maps.Map };
        const markerLib = g.maps.importLibrary
          ? await g.maps.importLibrary('marker')
          : {
              AdvancedMarkerElement: g.maps.marker?.AdvancedMarkerElement,
              PinElement: g.maps.marker?.PinElement,
            };
        const geometryLib = g.maps.importLibrary
          ? await g.maps.importLibrary('geometry')
          : g.maps.geometry;

        resolve({
          maps: g.maps,
          Map: mapsLib.Map || g.maps.Map,
          AdvancedMarkerElement:
            markerLib.AdvancedMarkerElement || g.maps.marker?.AdvancedMarkerElement,
          PinElement: markerLib.PinElement || g.maps.marker?.PinElement,
          encoding: geometryLib?.encoding || g.maps.geometry?.encoding,
        });
      } catch (err) {
        sdkPromise = null;
        reject(err);
      }
    };

    if ((window as any).google?.maps) {
      void finishLoad();
      return;
    }

    const existing = document.getElementById('needora-google-maps-sdk') as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', () => void finishLoad(), { once: true });
      existing.addEventListener(
        'error',
        () => {
          sdkPromise = null;
          reject(new Error('Failed to load Google Maps script.'));
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.id = 'needora-google-maps-sdk';
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      apiKey
    )}&libraries=places,marker,geometry&v=weekly`;
    script.async = true;
    script.defer = true;
    script.onload = () => void finishLoad();
    script.onerror = () => {
      sdkPromise = null;
      reject(new Error('Failed to load Google Maps JavaScript API script.'));
    };
    document.head.appendChild(script);
  });

  return sdkPromise;
}
