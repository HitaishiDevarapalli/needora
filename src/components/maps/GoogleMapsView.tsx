'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  MapPin,
  Navigation,
  Search,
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
    google?: {
      maps?: {
        Map: new (el: HTMLElement, opts: Record<string, unknown>) => {
          addListener: (evt: string, fn: (ev: { latLng: { lat: () => number; lng: () => number } }) => void) => void;
          setCenter: (pos: { lat: number; lng: number }) => void;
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
  wrap.style.boxShadow = '0 4px 10px rgba(15,23,42,0.28)';
  wrap.style.fontFamily = 'system-ui, sans-serif';
  wrap.style.fontWeight = '700';
  wrap.style.color = '#ffffff';
  wrap.style.cursor = 'pointer';

  if (kind === 'customer') {
    wrap.style.width = '20px';
    wrap.style.height = '20px';
    wrap.style.background = '#2563eb';
    wrap.title = 'Your Location';
    return wrap;
  }
  if (kind === 'service_provider') {
    wrap.style.padding = '4px 8px';
    wrap.style.fontSize = '11px';
    wrap.style.background = '#059669';
    wrap.textContent = 'Service';
    return wrap;
  }
  if (kind === 'picker') {
    wrap.style.padding = '5px 10px';
    wrap.style.fontSize = '11px';
    wrap.style.background = '#f97316';
    wrap.textContent = 'Drag Pin';
    return wrap;
  }
  wrap.style.padding = '4px 8px';
  wrap.style.fontSize = '11px';
  wrap.style.background = '#f97316';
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
  const mapId = (process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || 'DEMO_MAP_ID').trim();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const [mapsReady, setMapsReady] = useState(false);
  const [searchText, setSearchText] = useState(selectedLocation?.address || '');
  const [activeMarker, setActiveMarker] = useState<MapMarkerItem | null>(markers[0] || null);
  const [picked, setPicked] = useState<PickedLocationPayload>({
    address: selectedLocation?.address || '',
    city: selectedLocation?.city || 'Vijayawada',
    state: 'Andhra Pradesh',
    country: 'India',
    postalCode: '520010',
    latitude: selectedLocation?.latitude ?? markers[0]?.latitude ?? 16.5062,
    longitude: selectedLocation?.longitude ?? markers[0]?.longitude ?? 80.648,
  });
  const [geoMessage, setGeoMessage] = useState('');

  useEffect(() => {
    if (!apiKey || typeof window === 'undefined') return;
    if (window.google?.maps?.marker?.AdvancedMarkerElement) {
      setMapsReady(true);
      return;
    }

    const existing = document.getElementById('needora-google-maps-sdk');
    const onLoad = () => {
      if (window.google?.maps?.importLibrary) {
        void Promise.all([
          window.google.maps.importLibrary('maps'),
          window.google.maps.importLibrary('marker'),
        ]).then(() => setMapsReady(true));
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
    document.head.appendChild(script);
  }, [apiKey]);

  const reverseGeocodeCoords = async (lat: number, lng: number) => {
    let address = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    let locality = '';
    let city = picked.city || 'Vijayawada';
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
    if (!mapsReady || !mapContainerRef.current || !gmaps?.Map) return;

    const center =
      mode === 'picker'
        ? { lat: picked.latitude, lng: picked.longitude }
        : customerPosition
          ? { lat: customerPosition.latitude, lng: customerPosition.longitude }
          : { lat: picked.latitude, lng: picked.longitude };

    const map = new gmaps.Map(mapContainerRef.current, {
      center,
      zoom: mode === 'picker' ? 15 : 13,
      mapId,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: true,
    });

    const AdvancedMarker = gmaps.marker?.AdvancedMarkerElement;
    if (!AdvancedMarker) return;

    if (mode === 'picker') {
      const marker = new AdvancedMarker({
        position: center,
        map,
        gmpDraggable: true,
        title: 'Selected Business Pin',
        content: createPinBadge('picker'),
      });

      marker.addListener('dragend', (ev) => {
        if (ev?.latLng) {
          void reverseGeocodeCoords(ev.latLng.lat(), ev.latLng.lng());
        }
      });

      map.addListener('click', (ev) => {
        const lat = ev.latLng.lat();
        const lng = ev.latLng.lng();
        marker.position = { lat, lng };
        void reverseGeocodeCoords(lat, lng);
      });
    } else {
      if (customerPosition) {
        new AdvancedMarker({
          position: { lat: customerPosition.latitude, lng: customerPosition.longitude },
          map,
          title: customerPosition.label || 'Your Location',
          content: createPinBadge('customer'),
        });
      }

      markers.forEach((m) => {
        const markerKind = m.businessType === 'service_provider' ? 'service_provider' : 'retailer';
        const adv = new AdvancedMarker({
          position: { lat: m.latitude, lng: m.longitude },
          map,
          title: `${m.name} (${m.category})`,
          content: createPinBadge(markerKind),
        });
        adv.addListener('click', () => setActiveMarker(m));
      });
    }
  }, [mapsReady, mode, markers, picked.latitude, picked.longitude, customerPosition, mapId]);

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
      () => setGeoMessage('GPS permission declined. Search or click on the map to choose coordinates.'),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handlePlaceChosen = (place: PlaceSelection) => {
    const next: PickedLocationPayload = {
      address: place.formattedAddress,
      locality: place.locality,
      city: place.city || 'Vijayawada',
      state: place.state || 'Andhra Pradesh',
      country: place.country || 'India',
      postalCode: place.postalCode || '520010',
      latitude: place.latitude,
      longitude: place.longitude,
    };
    setPicked(next);
    setSearchText(place.formattedAddress);
    onLocationChange?.(next);
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
      {mode === 'picker' && (
        <div className="p-3 bg-slate-50 border-b border-slate-200 flex flex-wrap gap-2 items-center">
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
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-navy-900 hover:bg-slate-100 text-xs font-semibold cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 text-brand-500" />
            <span>Use my current location</span>
          </button>
        </div>
      )}

      {apiKey ? (
        <div ref={mapContainerRef} className={`${heightClass} w-full bg-slate-100`} />
      ) : (
        <div className={`${heightClass} w-full bg-slate-100 flex flex-col items-center justify-center p-6 text-center`}>
          <MapPin className="w-8 h-8 text-brand-500 mb-2" />
          <p className="text-sm font-bold text-navy-900">Google Maps Preview</p>
          <p className="text-xs text-slate-600 mt-1">
            Add NEXT_PUBLIC_GOOGLE_MAPS_API_KEY to enable interactive map rendering.
          </p>
        </div>
      )}

      {mode === 'picker' && (
        <div className="p-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="space-y-0.5">
            <div className="font-semibold text-navy-900">
              {picked.address || 'Location pin selected automatically'}
            </div>
            {geoMessage && (
              <div className="text-slate-500 text-[11px]">{geoMessage}</div>
            )}
          </div>
          {onConfirmSave && (
            <button
              type="button"
              disabled={savingLocation}
              onClick={() => void onConfirmSave(picked)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2 text-xs font-bold text-white hover:bg-navy-800 disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>{savingLocation ? 'Saving Coordinates…' : 'Confirm & Save Location'}</span>
            </button>
          )}
        </div>
      )}

      {mode === 'directory' && activeMarker && (
        <div className="p-4 bg-white border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-display font-bold text-sm text-navy-900">{activeMarker.name}</span>
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                activeMarker.businessType === 'service_provider'
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-brand-50 text-brand-700'
              }`}>
                {activeMarker.businessType === 'service_provider' ? 'Service Provider' : 'Retailer Partner'} · {activeMarker.category}
              </span>
              {activeMarker.verified && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                  <ShieldCheck className="w-3.5 h-3.5" /> Verified
                </span>
              )}
              {typeof activeMarker.distanceKm === 'number' && (
                <span className="text-[11px] font-bold text-slate-600">{activeMarker.distanceKm} km away</span>
              )}
              {activeMarker.rating ? (
                <span className="inline-flex items-center gap-0.5 text-xs font-bold text-amber-600">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  {activeMarker.rating.toFixed(1)}
                </span>
              ) : null}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {activeMarker.address}, {activeMarker.city}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${activeMarker.latitude},${activeMarker.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-navy-900 hover:bg-slate-50"
            >
              <Navigation className="w-3.5 h-3.5 text-brand-500" />
              <span>Directions</span>
            </a>
            {activeMarker.href && (
              <Link
                href={activeMarker.href}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800"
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
