'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  MapPin,
  Navigation,
  Star,
  ExternalLink,
  Compass,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import PlacesAutocompleteInput, { type PlaceSelection } from '@/components/maps/PlacesAutocompleteInput';

export interface MapMarkerItem {
  id: string;
  name: string;
  category: string;
  address: string;
  locality?: string;
  city: string;
  state?: string;
  postalCode?: string;
  latitude: number;
  longitude: number;
  rating?: number;
  distanceKm?: number;
  href?: string;
  businessType?: 'retailer' | 'service_provider' | string;
  verified?: boolean;
}

export interface PickedLocationPayload {
  address: string;
  locality?: string;
  city: string;
  state?: string;
  country?: string;
  postalCode?: string;
  latitude: number;
  longitude: number;
}

interface GoogleMapsViewProps {
  mode: 'directory' | 'picker';
  markers?: MapMarkerItem[];
  customerPosition?: { latitude: number; longitude: number; accuracyMeters?: number; label?: string } | null;
  selectedLocation?: {
    address: string;
    city: string;
    latitude: number | null;
    longitude: number | null;
  };
  onLocationChange?: (loc: PickedLocationPayload) => void;
  onConfirmSave?: (loc: PickedLocationPayload) => Promise<void> | void;
  savingLocation?: boolean;
  heightClass?: string;
}

declare global {
  interface Window {
    gm_authFailure?: () => void;
    google?: {
      maps?: {
        Map: new (el: HTMLElement, opts: Record<string, unknown>) => {
          addListener: (evt: string, fn: (ev: { latLng: { lat: () => number; lng: () => number } }) => void) => void;
          setCenter: (pos: { lat: number; lng: number }) => void;
        };
        Marker?: new (opts: {
          map: unknown;
          position: { lat: number; lng: number };
          title?: string;
          draggable?: boolean;
          label?: { text: string; color: string; fontSize?: string; fontWeight?: string };
        }) => {
          setPosition: (pos: { lat: number; lng: number }) => void;
          addListener: (evt: string, fn: (ev?: { latLng?: { lat: () => number; lng: () => number } }) => void) => void;
        };
        marker?: {
          AdvancedMarkerElement: new (opts: {
            map: unknown;
            position: { lat: number; lng: number };
            title?: string;
            content?: HTMLElement;
            gmpDraggable?: boolean;
          }) => {
            position: unknown;
            addListener: (evt: string, fn: (ev?: { latLng?: { lat: () => number; lng: () => number } }) => void) => void;
          };
          PinElement?: new (opts: Record<string, unknown>) => { element: HTMLElement };
        };
        importLibrary?: (name: string) => Promise<unknown>;
      };
    };
  }
}

function createPinBadge(kind: 'customer' | 'retailer' | 'service_provider' | 'picker'): HTMLElement {
  const wrap = document.createElement('div');
  wrap.style.display = 'flex';
  wrap.style.alignItems = 'center';
  wrap.style.justifyContent = 'center';
  wrap.style.borderRadius = '9999px';
  wrap.style.border = '2px solid #ffffff';
  wrap.style.boxShadow = '0 4px 10px rgba(24,43,42,0.28)';
  wrap.style.fontFamily = 'system-ui, sans-serif';
  wrap.style.fontWeight = '700';
  wrap.style.color = '#ffffff';
  wrap.style.cursor = 'pointer';

  if (kind === 'customer') {
    wrap.style.width = '18px';
    wrap.style.height = '18px';
    wrap.style.background = '#2563eb';
    wrap.title = 'Your Location';
    return wrap;
  }
  if (kind === 'service_provider') {
    wrap.style.padding = '4px 9px';
    wrap.style.fontSize = '11px';
    wrap.style.background = '#2d6a4f';
    wrap.textContent = 'Service';
    return wrap;
  }
  if (kind === 'picker') {
    wrap.style.padding = '5px 11px';
    wrap.style.fontSize = '11px';
    wrap.style.background = '#183f36';
    wrap.textContent = 'Pin Here';
    return wrap;
  }
  wrap.style.padding = '4px 9px';
  wrap.style.fontSize = '11px';
  wrap.style.background = '#183f36';
  wrap.textContent = 'Shop';
  return wrap;
}

export default function GoogleMapsView({
  mode,
  markers = [],
  customerPosition = null,
  selectedLocation,
  onLocationChange,
  onConfirmSave,
  savingLocation = false,
  heightClass = 'h-80',
}: GoogleMapsViewProps) {
  const apiKey = (process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '').trim();
  const mapId = (process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || '').trim();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const [mapsReady, setMapsReady] = useState(false);
  const [sdkFailed, setSdkFailed] = useState(false);
  const [searchText, setSearchText] = useState(selectedLocation?.address || '');
  const [activeMarker, setActiveMarker] = useState<MapMarkerItem | null>(markers[0] || null);
  const [picked, setPicked] = useState<PickedLocationPayload>({
    address: selectedLocation?.address || '',
    city: selectedLocation?.city || 'Nidamanuru',
    state: 'Andhra Pradesh',
    country: 'India',
    postalCode: '521104',
    latitude: selectedLocation?.latitude ?? markers[0]?.latitude ?? 16.4326,
    longitude: selectedLocation?.longitude ?? markers[0]?.longitude ?? 80.6542,
  });
  const [geoMessage, setGeoMessage] = useState('');

  useEffect(() => {
    if (markers.length && !activeMarker) {
      setActiveMarker(markers[0]);
    }
  }, [markers, activeMarker]);

  useEffect(() => {
    if (!selectedLocation) return;
    setPicked((prev) => ({
      ...prev,
      address: selectedLocation.address || prev.address,
      city: selectedLocation.city || prev.city,
      latitude: selectedLocation.latitude ?? prev.latitude,
      longitude: selectedLocation.longitude ?? prev.longitude,
    }));
    if (selectedLocation.address) {
      setSearchText(selectedLocation.address);
    }
  }, [selectedLocation?.address, selectedLocation?.city, selectedLocation?.latitude, selectedLocation?.longitude]);

  useEffect(() => {
    if (!apiKey || typeof window === 'undefined') return;
    window.gm_authFailure = () => setSdkFailed(true);

    if (window.google?.maps?.Map) {
      setMapsReady(true);
      return;
    }

    const existing = document.getElementById('needora-google-maps-sdk');
    const onLoad = () => {
      if (window.google?.maps?.importLibrary) {
        const libs = mapId
          ? [window.google.maps.importLibrary('maps'), window.google.maps.importLibrary('marker')]
          : [window.google.maps.importLibrary('maps')];
        void Promise.all(libs)
          .then(() => setMapsReady(true))
          .catch(() => setSdkFailed(true));
      } else {
        setMapsReady(true);
      }
    };

    if (existing) {
      existing.addEventListener('load', onLoad);
      return () => existing.removeEventListener('load', onLoad);
    }

    const script = document.createElement('script');
    script.id = 'needora-google-maps-sdk';
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      apiKey
    )}&libraries=places,marker&v=weekly`;
    script.async = true;
    script.defer = true;
    script.onload = onLoad;
    script.onerror = () => setSdkFailed(true);
    document.head.appendChild(script);
  }, [apiKey, mapId]);

  const reverseGeocodeCoords = async (lat: number, lng: number) => {
    let address = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    let locality = '';
    let city = picked.city || 'Nidamanuru';
    let state = picked.state || 'Andhra Pradesh';
    let country = 'India';
    let postalCode = picked.postalCode || '';

    try {
      const res = await fetch(`/api/maps/geocode?lat=${lat}&lng=${lng}`, { cache: 'no-store' });
      const json = await res.json();
      const hit = json.results?.[0];
      if (hit) {
        address = hit.formattedAddress || address;
        locality = hit.locality || locality;
        city = hit.city || city;
        state = hit.state || state;
        country = hit.country || country;
        postalCode = hit.postalCode || postalCode;
      }
    } catch {
      // Keep coordinates string if geocode fails
    }

    const next: PickedLocationPayload = {
      address,
      locality,
      city,
      state,
      country,
      postalCode,
      latitude: lat,
      longitude: lng,
    };
    setPicked(next);
    setSearchText(address);
    onLocationChange?.(next);
  };

  useEffect(() => {
    const gmaps = window.google?.maps;
    if (!mapsReady || sdkFailed || !mapContainerRef.current || !gmaps?.Map) return;

    const center =
      mode === 'picker'
        ? { lat: picked.latitude, lng: picked.longitude }
        : customerPosition
          ? { lat: customerPosition.latitude, lng: customerPosition.longitude }
          : activeMarker
            ? { lat: activeMarker.latitude, lng: activeMarker.longitude }
            : { lat: picked.latitude, lng: picked.longitude };

    const mapOptions: Record<string, unknown> = {
      center,
      zoom: mode === 'picker' ? 15 : 13,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: true,
    };
    if (mapId) {
      mapOptions.mapId = mapId;
    }

    const map = new gmaps.Map(mapContainerRef.current, mapOptions);
    const AdvancedMarker = mapId ? gmaps.marker?.AdvancedMarkerElement : undefined;
    const ClassicMarker = gmaps.Marker;

    if (mode === 'picker') {
      if (AdvancedMarker) {
        const marker = new AdvancedMarker({
          position: center,
          map,
          gmpDraggable: true,
          title: 'Selected Business Pin',
          content: createPinBadge('picker'),
        });
        marker.addListener('dragend', (ev) => {
          if (ev?.latLng) void reverseGeocodeCoords(ev.latLng.lat(), ev.latLng.lng());
        });
        map.addListener('click', (ev) => {
          const lat = ev.latLng.lat();
          const lng = ev.latLng.lng();
          marker.position = { lat, lng };
          void reverseGeocodeCoords(lat, lng);
        });
      } else if (ClassicMarker) {
        const marker = new ClassicMarker({
          position: center,
          map,
          draggable: true,
          title: 'Selected Business Pin',
        });
        marker.addListener('dragend', (ev) => {
          if (ev?.latLng) void reverseGeocodeCoords(ev.latLng.lat(), ev.latLng.lng());
        });
        map.addListener('click', (ev) => {
          const lat = ev.latLng.lat();
          const lng = ev.latLng.lng();
          marker.setPosition({ lat, lng });
          void reverseGeocodeCoords(lat, lng);
        });
      }
      return;
    }

    if (customerPosition) {
      if (AdvancedMarker) {
        new AdvancedMarker({
          position: { lat: customerPosition.latitude, lng: customerPosition.longitude },
          map,
          title: customerPosition.label || 'Your Location',
          content: createPinBadge('customer'),
        });
      } else if (ClassicMarker) {
        new ClassicMarker({
          position: { lat: customerPosition.latitude, lng: customerPosition.longitude },
          map,
          title: customerPosition.label || 'Your Location',
        });
      }
    }

    markers.forEach((m) => {
      const markerKind = m.businessType === 'service_provider' ? 'service_provider' : 'retailer';
      if (AdvancedMarker) {
        const adv = new AdvancedMarker({
          position: { lat: m.latitude, lng: m.longitude },
          map,
          title: `${m.name} (${m.category})`,
          content: createPinBadge(markerKind),
        });
        adv.addListener('click', () => setActiveMarker(m));
      } else if (ClassicMarker) {
        const mk = new ClassicMarker({
          position: { lat: m.latitude, lng: m.longitude },
          map,
          title: `${m.name} (${m.category})`,
        });
        mk.addListener('click', () => setActiveMarker(m));
      }
    });
  }, [mapsReady, sdkFailed, mode, markers, picked.latitude, picked.longitude, customerPosition, mapId, activeMarker]);

  const handleUseCurrentGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoMessage('Browser geolocation unavailable.');
      return;
    }
    setGeoMessage('Detecting GPS coordinates…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoMessage(`GPS accuracy ±${Math.round(pos.coords.accuracy)}m`);
        void reverseGeocodeCoords(pos.coords.latitude, pos.coords.longitude);
      },
      () => setGeoMessage('GPS permission declined. Search above to choose location coordinates.'),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handlePlaceChosen = (place: PlaceSelection) => {
    const next: PickedLocationPayload = {
      address: place.formattedAddress,
      locality: place.locality,
      city: place.city || 'Nidamanuru',
      state: place.state || 'Andhra Pradesh',
      country: place.country || 'India',
      postalCode: place.postalCode || '521104',
      latitude: place.latitude,
      longitude: place.longitude,
    };
    setPicked(next);
    setSearchText(place.formattedAddress);
    setGeoMessage(`Pinned ${place.city || place.locality || 'location'} (${place.latitude.toFixed(4)}, ${place.longitude.toFixed(4)})`);
    onLocationChange?.(next);
  };

  const embedLat =
    mode === 'directory' && activeMarker ? activeMarker.latitude : picked.latitude;
  const embedLng =
    mode === 'directory' && activeMarker ? activeMarker.longitude : picked.longitude;
  const embedQuery = encodeURIComponent(`${embedLat},${embedLng}`);
  const useJsSdk = Boolean(apiKey) && !sdkFailed;

  return (
    <div className="rounded-2xl border border-[#e5e7df] bg-white overflow-hidden shadow-xs">
      {mode === 'picker' && (
        <div className="p-3 bg-[#f5f4ec] border-b border-[#e5e7df] flex flex-wrap gap-2 items-center">
          <PlacesAutocompleteInput
            value={searchText}
            onChange={setSearchText}
            onSelect={handlePlaceChosen}
            placeholder="Search shop/workshop address or landmark..."
            className="flex-1 min-w-[220px]"
          />
          <button
            type="button"
            onClick={handleUseCurrentGps}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#dce1d2] bg-white text-[#183f36] hover:bg-[#edf0e8] text-xs font-semibold cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 text-[#183f36]" />
            <span>Use my current location</span>
          </button>
        </div>
      )}

      {useJsSdk ? (
        <div ref={mapContainerRef} className={`${heightClass} w-full bg-[#f5f4ec]`} />
      ) : (
        <div className={`relative ${heightClass} w-full bg-[#f5f4ec]`}>
          <iframe
            title="Needora Google Maps Location"
            src={`https://maps.google.com/maps?q=${embedQuery}&z=${mode === 'picker' ? 15 : 13}&output=embed`}
            className="h-full w-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${embedQuery}`}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-lg bg-white/95 border border-[#dce1d2] px-2.5 py-1.5 text-[11px] font-semibold text-[#183f36] shadow-sm hover:bg-[#faf9f5]"
          >
            <ExternalLink className="w-3 h-3" />
            <span>Open in Google Maps</span>
          </a>
        </div>
      )}

      {mode === 'directory' && markers.length > 1 && (
        <div className="px-3 py-2.5 bg-[#faf9f5] border-t border-[#e5e7df] flex items-center gap-2 overflow-x-auto">
          {markers.map((m) => {
            const active = activeMarker?.id === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setActiveMarker(m)}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold border transition cursor-pointer ${
                  active
                    ? 'bg-[#183f36] text-white border-[#183f36]'
                    : 'bg-white text-[#182b2a] border-[#dce1d2] hover:bg-[#f5f4ec]'
                }`}
              >
                <MapPin className="w-3 h-3" />
                <span>{m.name}</span>
              </button>
            );
          })}
        </div>
      )}

      {mode === 'picker' && (
        <div className="p-3.5 bg-[#faf9f5] border-t border-[#e5e7df] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="space-y-0.5">
            <div className="font-semibold text-[#182b2a]">
              {picked.address || `${picked.city} (${picked.latitude.toFixed(4)}, ${picked.longitude.toFixed(4)})`}
            </div>
            <div className="text-[#687761] text-[11px]">
              {geoMessage || `Coordinates: ${picked.latitude.toFixed(4)}, ${picked.longitude.toFixed(4)}`}
            </div>
          </div>
          {onConfirmSave && (
            <button
              type="button"
              disabled={savingLocation}
              onClick={() => void onConfirmSave(picked)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#183f36] px-4 py-2 text-xs font-bold text-white hover:bg-[#13322b] disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-[#a7d7b8]" />
              <span>{savingLocation ? 'Saving Coordinates…' : 'Confirm & Save Location'}</span>
            </button>
          )}
        </div>
      )}

      {mode === 'directory' && activeMarker && (
        <div className="p-4 bg-white border-t border-[#e5e7df] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-display font-bold text-sm text-[#182b2a]">{activeMarker.name}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                  activeMarker.businessType === 'service_provider'
                    ? 'bg-[#e6efe8] text-[#183f36]'
                    : 'bg-[#f5f4ec] text-[#183f36] border border-[#dce1d2]'
                }`}
              >
                {activeMarker.businessType === 'service_provider' ? 'Service Provider' : 'Retailer Partner'} ·{' '}
                {activeMarker.category}
              </span>
              {activeMarker.verified && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#183f36]">
                  <ShieldCheck className="w-3.5 h-3.5" /> Verified
                </span>
              )}
              {typeof activeMarker.distanceKm === 'number' && (
                <span className="text-[11px] font-bold text-[#687761]">{activeMarker.distanceKm} km away</span>
              )}
              {activeMarker.rating ? (
                <span className="inline-flex items-center gap-0.5 text-xs font-bold text-amber-700">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  {activeMarker.rating.toFixed(1)}
                </span>
              ) : null}
            </div>
            <p className="text-xs text-[#687761] mt-0.5">
              {activeMarker.address}, {activeMarker.city}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${activeMarker.latitude},${activeMarker.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#dce1d2] text-xs font-semibold text-[#182b2a] hover:bg-[#f5f4ec]"
            >
              <Navigation className="w-3.5 h-3.5 text-[#183f36]" />
              <span>Directions</span>
            </a>
            {activeMarker.href && (
              <Link
                href={activeMarker.href}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#183f36] text-white text-xs font-semibold hover:bg-[#13322b]"
              >
                <span>Open Listing</span>
                <ExternalLink className="w-3 h-3" />
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
