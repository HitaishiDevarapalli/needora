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
} from 'lucide-react';

export interface MapMarkerItem {
  id: string;
  name: string;
  category: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  rating?: number;
  distanceKm?: number;
  href?: string;
  businessType?: string;
}

interface GoogleMapsViewProps {
  mode: 'directory' | 'picker';
  markers?: MapMarkerItem[];
  selectedLocation?: {
    address: string;
    city: string;
    latitude: number | null;
    longitude: number | null;
  };
  onLocationChange?: (loc: {
    address: string;
    city: string;
    latitude: number;
    longitude: number;
  }) => void;
  heightClass?: string;
}

declare global {
  interface Window {
    google?: any;
  }
}

export default function GoogleMapsView({
  mode,
  markers = [],
  selectedLocation,
  onLocationChange,
  heightClass = 'h-80',
}: GoogleMapsViewProps) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '';
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const [mapsReady, setMapsReady] = useState(false);
  const [searchText, setSearchText] = useState(selectedLocation?.address || '');
  const [searching, setSearching] = useState(false);
  const [activeMarker, setActiveMarker] = useState<MapMarkerItem | null>(
    markers[0] || null
  );
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: selectedLocation?.latitude ?? markers[0]?.latitude ?? 16.5062,
    lng: selectedLocation?.longitude ?? markers[0]?.longitude ?? 80.648,
  });

  useEffect(() => {
    if (!apiKey || typeof window === 'undefined') return;
    if (window.google?.maps) {
      setMapsReady(true);
      return;
    }

    const existingScript = document.getElementById('needora-google-maps-sdk');
    if (existingScript) {
      existingScript.addEventListener('load', () => setMapsReady(true));
      return;
    }

    const script = document.createElement('script');
    script.id = 'needora-google-maps-sdk';
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      apiKey
    )}&libraries=places`;
    script.async = true;
    script.defer = true;
    script.onload = () => setMapsReady(true);
    document.head.appendChild(script);
  }, [apiKey]);

  // Render genuine Google Maps JS instance when API key is configured
  useEffect(() => {
    if (!mapsReady || !mapContainerRef.current || !window.google?.maps) return;

    const google = window.google;
    const center = { lat: coords.lat, lng: coords.lng };
    const map = new google.maps.Map(mapContainerRef.current, {
      center,
      zoom: mode === 'picker' ? 15 : 13,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: true,
    });

    if (mode === 'picker') {
      const marker = new google.maps.Marker({
        position: center,
        map,
        draggable: true,
        title: 'Selected Location',
      });

      const emitCoords = async (lat: number, lng: number) => {
        setCoords({ lat, lng });
        let resolvedAddress = searchText || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
        let resolvedCity = selectedLocation?.city || 'Vijayawada';
        try {
          const res = await fetch(`/api/maps/geocode?lat=${lat}&lng=${lng}`);
          const json = await res.json();
          if (json.results?.[0]?.formattedAddress) {
            resolvedAddress = json.results[0].formattedAddress;
            setSearchText(resolvedAddress);
          }
        } catch {
          // Keep raw formatted coordinates
        }
        onLocationChange?.({
          address: resolvedAddress,
          city: resolvedCity,
          latitude: lat,
          longitude: lng,
        });
      };

      marker.addListener('dragend', (ev: any) => {
        emitCoords(ev.latLng.lat(), ev.latLng.lng());
      });
      map.addListener('click', (ev: any) => {
        marker.setPosition(ev.latLng);
        emitCoords(ev.latLng.lat(), ev.latLng.lng());
      });
    } else {
      markers.forEach((m) => {
        const gMarker = new google.maps.Marker({
          position: { lat: m.latitude, lng: m.longitude },
          map,
          title: `${m.name} (${m.category})`,
        });
        gMarker.addListener('click', () => setActiveMarker(m));
      });
    }
  }, [mapsReady, mode, markers, coords.lat, coords.lng]);

  const handleGeocodeSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchText.trim()) return;
    setSearching(true);
    try {
      const res = await fetch(
        `/api/maps/geocode?address=${encodeURIComponent(searchText.trim())}`
      );
      const json = await res.json();
      if (json.results?.[0]?.latitude != null) {
        const hit = json.results[0];
        setCoords({ lat: hit.latitude, lng: hit.longitude });
        onLocationChange?.({
          address: hit.formattedAddress || searchText,
          city: selectedLocation?.city || 'Vijayawada',
          latitude: hit.latitude,
          longitude: hit.longitude,
        });
      }
    } finally {
      setSearching(false);
    }
  };

  const handleGpsDetect = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      const lat = Number(pos.coords.latitude.toFixed(6));
      const lng = Number(pos.coords.longitude.toFixed(6));
      setCoords({ lat, lng });
      onLocationChange?.({
        address: searchText || `GPS Location (${lat}, ${lng})`,
        city: selectedLocation?.city || 'Vijayawada',
        latitude: lat,
        longitude: lng,
      });
    });
  };

  return (
    <div className="space-y-3">
      {mode === 'picker' && (
        <form onSubmit={handleGeocodeSearch} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search street address or locality on Google Maps..."
              className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-200 text-xs text-navy-900 bg-white focus:outline-none focus:border-brand-500"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="px-3.5 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold cursor-pointer"
          >
            {searching ? 'Finding...' : 'Find Address'}
          </button>
          <button
            type="button"
            onClick={handleGpsDetect}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-navy-800 text-xs font-semibold cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 text-brand-500" />
            <span>Use GPS</span>
          </button>
        </form>
      )}

      {/* Map Surface */}
      {apiKey ? (
        <div
          ref={mapContainerRef}
          className={`w-full ${heightClass} rounded-xl border border-slate-200 bg-slate-100 overflow-hidden`}
        />
      ) : (
        <div
          className={`relative w-full ${heightClass} rounded-xl border border-slate-200 bg-[#F1F5F9] overflow-hidden p-4 flex flex-col justify-between`}
        >
          {/* Clean Street Grid Backdrop */}
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none"
            viewBox="0 0 800 320"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <pattern id="gmap-grid" width="48" height="48" patternUnits="userSpaceOnUse">
                <path d="M 48 0 L 0 0 0 48" fill="none" stroke="#E2E8F0" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="800" height="320" fill="url(#gmap-grid)" />
            <path d="M 0 120 L 800 165" stroke="#FFFFFF" strokeWidth="10" />
            <path d="M 240 0 L 290 320" stroke="#FFFFFF" strokeWidth="8" />
            <path d="M 540 0 L 500 320" stroke="#FFFFFF" strokeWidth="8" />
          </svg>

          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-slate-200 text-[11px] font-semibold text-navy-900 shadow-2xs">
              <MapPin className="w-3.5 h-3.5 text-brand-500" />
              <span>
                Google Maps Coordinates ({coords.lat.toFixed(4)}, {coords.lng.toFixed(4)})
              </span>
            </span>
            <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-white/90 border border-slate-200 text-slate-500">
              Set NEXT_PUBLIC_GOOGLE_MAPS_API_KEY for interactive tiles
            </span>
          </div>

          {mode === 'directory' && markers.length > 0 && (
            <div className="relative z-10 flex flex-wrap gap-2">
              {markers.slice(0, 6).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setActiveMarker(m);
                    setCoords({ lat: m.latitude, lng: m.longitude });
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border shadow-xs cursor-pointer transition-colors ${
                    activeMarker?.id === m.id
                      ? 'bg-navy-900 text-white border-navy-900'
                      : 'bg-white text-navy-900 border-slate-200 hover:border-brand-400'
                  }`}
                >
                  <MapPin
                    className={`w-3.5 h-3.5 ${
                      activeMarker?.id === m.id ? 'text-brand-400' : 'text-brand-500'
                    }`}
                  />
                  <span>{m.name}</span>
                </button>
              ))}
            </div>
          )}

          {mode === 'picker' && (
            <div className="relative z-10 bg-white/95 border border-slate-200 rounded-lg p-3 grid grid-cols-2 gap-2 max-w-sm">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500">Latitude</label>
                <input
                  type="number"
                  step="0.0001"
                  value={coords.lat}
                  onChange={(e) => {
                    const lat = Number(e.target.value);
                    setCoords((c) => ({ ...c, lat }));
                    onLocationChange?.({
                      address: searchText || 'Selected Pin',
                      city: selectedLocation?.city || 'Vijayawada',
                      latitude: lat,
                      longitude: coords.lng,
                    });
                  }}
                  className="w-full mt-0.5 px-2 py-1 rounded border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500">Longitude</label>
                <input
                  type="number"
                  step="0.0001"
                  value={coords.lng}
                  onChange={(e) => {
                    const lng = Number(e.target.value);
                    setCoords((c) => ({ ...c, lng }));
                    onLocationChange?.({
                      address: searchText || 'Selected Pin',
                      city: selectedLocation?.city || 'Vijayawada',
                      latitude: coords.lat,
                      longitude: lng,
                    });
                  }}
                  className="w-full mt-0.5 px-2 py-1 rounded border border-slate-200 text-xs"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Selected Directory Marker Details + Google Maps Directions */}
      {mode === 'directory' && activeMarker && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-navy-900">{activeMarker.name}</span>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                {activeMarker.category}
              </span>
              {activeMarker.rating && (
                <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-navy-900">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {activeMarker.rating}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {activeMarker.address}, {activeMarker.city}
              {activeMarker.distanceKm !== undefined ? ` • ${activeMarker.distanceKm} km away` : ''}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${activeMarker.latitude},${activeMarker.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-navy-900"
            >
              <Navigation className="w-3.5 h-3.5 text-brand-500" />
              <span>Directions</span>
              <ExternalLink className="w-3 h-3 text-slate-400" />
            </a>
            {activeMarker.href && (
              <Link
                href={activeMarker.href}
                className="px-3.5 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold"
              >
                Open Storefront
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
