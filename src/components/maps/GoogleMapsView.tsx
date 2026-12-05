'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  MapPin,
  Navigation,
  Star,
  ExternalLink,
  Compass,
  ShieldCheck,
  Car,
  Footprints,
  CheckCircle2,
  AlertTriangle,
  Store,
  Wrench,
} from 'lucide-react';
import { loadGoogleMapsSdk, NEEDORA_MAP_ID } from '@/lib/maps/googleMapsLoader';
import { describeGpsAccuracy, useBrowserGeolocation } from '@/hooks/useBrowserGeolocation';
import PlacesAutocompleteInput, { type PlaceSelection } from '@/components/maps/PlacesAutocompleteInput';

export interface MapMarkerItem {
  id: string;
  name: string;
  category: string;
  address: string;
  locality?: string;
  city: string;
  state?: string;
  country?: string;
  postalCode?: string;
  latitude: number;
  longitude: number;
  rating?: number;
  distanceKm?: number;
  verified?: boolean;
  isOnline?: boolean;
  href?: string;
  businessType?: 'retailer' | 'service_provider' | string;
}

export interface PickedLocationPayload {
  address?: string;
  formattedAddress: string;
  streetAddress: string;
  locality: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
  latitude: number;
  longitude: number;
  accuracyMeters?: number;
}

interface RouteSummary {
  travelMode: 'DRIVE' | 'WALK';
  distanceText: string;
  durationText: string;
  encodedPolyline: string;
  steps?: string[];
}

interface GoogleMapsViewProps {
  mode: 'directory' | 'picker';
  markers?: MapMarkerItem[];
  customerLocation?: {
    latitude: number | null;
    longitude: number | null;
    accuracyMeters?: number;
    formattedAddress?: string;
  } | null;
  radiusKm?: number;
  selectedLocation?: {
    address: string;
    locality?: string;
    city: string;
    state?: string;
    country?: string;
    postalCode?: string;
    latitude: number | null;
    longitude: number | null;
  };
  onLocationChange?: (loc: PickedLocationPayload) => void;
  onConfirmSave?: (loc: PickedLocationPayload) => Promise<void> | void;
  savingLocation?: boolean;
  heightClass?: string;
}

export default function GoogleMapsView({
  mode,
  markers = [],
  customerLocation,
  radiusKm,
  selectedLocation,
  onLocationChange,
  onConfirmSave,
  savingLocation = false,
  heightClass = 'h-80',
}: GoogleMapsViewProps) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '';
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const sdkRef = useRef<Awaited<ReturnType<typeof loadGoogleMapsSdk>> | null>(null);
  const markersRef = useRef<any[]>([]);
  const circleRef = useRef<any>(null);
  const polylineRef = useRef<any>(null);
  const listenersRef = useRef<any[]>([]);

  const [mapsError, setMapsError] = useState<string | null>(null);
  const [mapsReady, setMapsReady] = useState(false);
  const [searchText, setSearchText] = useState(selectedLocation?.address || '');
  const [activeMarker, setActiveMarker] = useState<MapMarkerItem | null>(markers[0] || null);
  const [pickedState, setPickedState] = useState<PickedLocationPayload>({
    formattedAddress: selectedLocation?.address || '',
    streetAddress: selectedLocation?.address || '',
    locality: selectedLocation?.locality || '',
    city: selectedLocation?.city || '',
    state: selectedLocation?.state || '',
    country: selectedLocation?.country || 'India',
    postalCode: selectedLocation?.postalCode || '',
    latitude: selectedLocation?.latitude ?? customerLocation?.latitude ?? 16.5062,
    longitude: selectedLocation?.longitude ?? customerLocation?.longitude ?? 80.648,
  });
  const [confirmedPin, setConfirmedPin] = useState(false);

  const [travelMode, setTravelMode] = useState<'DRIVE' | 'WALK'>('DRIVE');
  const [routeSummary, setRouteSummary] = useState<RouteSummary | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [reverseGeoLoading, setReverseGeoLoading] = useState(false);

  const { detecting, error: gpsError, result: gpsResult, detectLocation } = useBrowserGeolocation();

  useEffect(() => {
    if (markers.length > 0 && (!activeMarker || !markers.some((m) => m.id === activeMarker.id))) {
      setActiveMarker(markers[0]);
    } else if (markers.length === 0) {
      setActiveMarker(null);
    }
  }, [markers, activeMarker]);

  useEffect(() => {
    if (selectedLocation?.latitude != null && selectedLocation?.longitude != null) {
      setPickedState((prev) => ({
        ...prev,
        formattedAddress: selectedLocation.address || prev.formattedAddress,
        locality: selectedLocation.locality || prev.locality,
        city: selectedLocation.city || prev.city,
        state: selectedLocation.state || prev.state,
        country: selectedLocation.country || prev.country || 'India',
        postalCode: selectedLocation.postalCode || prev.postalCode,
        latitude: selectedLocation.latitude!,
        longitude: selectedLocation.longitude!,
      }));
      if (selectedLocation.address) setSearchText(selectedLocation.address);
    }
  }, [
    selectedLocation?.latitude,
    selectedLocation?.longitude,
    selectedLocation?.address,
    selectedLocation?.city,
  ]);

  // Load Google Maps SDK once
  useEffect(() => {
    if (!apiKey) return;
    let mounted = true;
    loadGoogleMapsSdk()
      .then((sdk) => {
        if (!mounted) return;
        sdkRef.current = sdk;
        setMapsReady(true);
        setMapsError(null);
      })
      .catch((err) => {
        if (!mounted) return;
        setMapsError(err?.message || 'Unable to load Google Maps JavaScript API.');
      });
    return () => {
      mounted = false;
    };
  }, [apiKey]);

  const cleanupMapArtifacts = useCallback(() => {
    listenersRef.current.forEach((l) => {
      try {
        sdkRef.current?.maps?.event?.removeListener(l);
      } catch {
        // Ignore cleanup errors on already-disposed map instances
      }
    });
    listenersRef.current = [];
    markersRef.current.forEach((m) => {
      try {
        m.map = null;
      } catch {
        // Ignore
      }
    });
    markersRef.current = [];
    if (circleRef.current) {
      circleRef.current.setMap(null);
      circleRef.current = null;
    }
    if (polylineRef.current) {
      polylineRef.current.setMap(null);
      polylineRef.current = null;
    }
  }, []);

  const reverseGeocodeCoords = useCallback(
    async (lat: number, lng: number, accuracyMeters?: number) => {
      setReverseGeoLoading(true);
      setConfirmedPin(false);
      try {
        const res = await fetch(`/api/maps/geocode?lat=${lat}&lng=${lng}`);
        const json = await res.json();
        const hit = json.results?.[0];
        const resolvedAddr = hit?.formattedAddress || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
        const next: PickedLocationPayload = {
          address: resolvedAddr,
          formattedAddress: resolvedAddr,
          streetAddress: hit?.streetAddress || hit?.formattedAddress || '',
          locality: hit?.locality || hit?.city || '',
          city: hit?.city || selectedLocation?.city || '',
          state: hit?.state || selectedLocation?.state || '',
          country: hit?.country || 'India',
          postalCode: hit?.postalCode || '',
          latitude: lat,
          longitude: lng,
          accuracyMeters,
        };
        setPickedState(next);
        setSearchText(next.formattedAddress);
        onLocationChange?.(next);
      } catch {
        const coordText = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
        const fallback: PickedLocationPayload = {
          address: coordText,
          formattedAddress: coordText,
          streetAddress: '',
          locality: '',
          city: selectedLocation?.city || '',
          state: selectedLocation?.state || '',
          country: 'India',
          postalCode: '',
          latitude: lat,
          longitude: lng,
          accuracyMeters,
        };
        setPickedState(fallback);
        onLocationChange?.(fallback);
      } finally {
        setReverseGeoLoading(false);
      }
    },
    [onLocationChange, selectedLocation?.city, selectedLocation?.state]
  );

  // Initialize / update Map + AdvancedMarkerElement markers
  useEffect(() => {
    if (!mapsReady || !mapContainerRef.current || !sdkRef.current) return;
    const sdk = sdkRef.current;

    const center =
      mode === 'picker'
        ? { lat: pickedState.latitude, lng: pickedState.longitude }
        : customerLocation?.latitude != null && customerLocation?.longitude != null
        ? { lat: customerLocation.latitude, lng: customerLocation.longitude }
        : activeMarker
        ? { lat: activeMarker.latitude, lng: activeMarker.longitude }
        : { lat: 16.5062, lng: 80.648 };

    if (!mapInstanceRef.current) {
      mapInstanceRef.current = new sdk.Map(mapContainerRef.current, {
        center,
        zoom: mode === 'picker' ? 16 : 13,
        mapId: NEEDORA_MAP_ID,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: true,
      });
    } else {
      mapInstanceRef.current.panTo(center);
    }

    const map = mapInstanceRef.current;
    cleanupMapArtifacts();

    if (mode === 'picker') {
      const pin = new sdk.PinElement({
        background: '#FF681E',
        borderColor: '#101A43',
        glyphColor: '#FFFFFF',
        scale: 1.15,
      });

      const pickerMarker = new sdk.AdvancedMarkerElement({
        map,
        position: center,
        gmpDraggable: true,
        title: 'Drag to adjust exact storefront / workshop location',
        content: pin.element,
      });
      markersRef.current.push(pickerMarker);

      if (pickedState.accuracyMeters && pickedState.accuracyMeters > 0) {
        circleRef.current = new sdk.maps.Circle({
          map,
          center,
          radius: pickedState.accuracyMeters,
          fillColor: '#2563EB',
          fillOpacity: 0.12,
          strokeColor: '#2563EB',
          strokeOpacity: 0.4,
          strokeWeight: 1,
        });
      }

      listenersRef.current.push(
        pickerMarker.addListener('dragend', (ev: any) => {
          const lat = Number(ev.latLng.lat().toFixed(6));
          const lng = Number(ev.latLng.lng().toFixed(6));
          void reverseGeocodeCoords(lat, lng);
        })
      );

      listenersRef.current.push(
        map.addListener('click', (ev: any) => {
          const lat = Number(ev.latLng.lat().toFixed(6));
          const lng = Number(ev.latLng.lng().toFixed(6));
          pickerMarker.position = { lat, lng };
          void reverseGeocodeCoords(lat, lng);
        })
      );
    } else {
      const bounds = new sdk.maps.LatLngBounds();
      let hasBoundsPoint = false;

      if (customerLocation?.latitude != null && customerLocation?.longitude != null) {
        const custPos = { lat: customerLocation.latitude, lng: customerLocation.longitude };
        const custPin = new sdk.PinElement({
          background: '#2563EB',
          borderColor: '#FFFFFF',
          glyphColor: '#FFFFFF',
          scale: 1.05,
        });
        const custMarker = new sdk.AdvancedMarkerElement({
          map,
          position: custPos,
          title: customerLocation.formattedAddress || 'Your Current Location',
          content: custPin.element,
        });
        markersRef.current.push(custMarker);
        bounds.extend(custPos);
        hasBoundsPoint = true;

        const displayRadius =
          radiusKm && radiusKm > 0
            ? radiusKm * 1000
            : customerLocation.accuracyMeters || 0;
        if (displayRadius > 0) {
          circleRef.current = new sdk.maps.Circle({
            map,
            center: custPos,
            radius: displayRadius,
            fillColor: '#2563EB',
            fillOpacity: 0.06,
            strokeColor: '#2563EB',
            strokeOpacity: 0.25,
            strokeWeight: 1,
          });
        }
      }

      markers.forEach((m) => {
        const isProvider = m.businessType === 'service_provider';
        const pin = new sdk.PinElement({
          background: isProvider ? '#FF681E' : '#101A43',
          borderColor: '#FFFFFF',
          glyphColor: '#FFFFFF',
          scale: activeMarker?.id === m.id ? 1.2 : 1.0,
        });

        const pos = { lat: m.latitude, lng: m.longitude };
        const advMarker = new sdk.AdvancedMarkerElement({
          map,
          position: pos,
          title: `${m.name} (${isProvider ? 'Service Partner' : 'Retailer Shop'})`,
          content: pin.element,
        });
        markersRef.current.push(advMarker);
        bounds.extend(pos);
        hasBoundsPoint = true;

        listenersRef.current.push(
          advMarker.addListener('gmp-click', () => {
            setActiveMarker(m);
            setRouteSummary(null);
            setRouteError(null);
          })
        );
      });

      if (hasBoundsPoint && (markers.length > 1 || (markers.length >= 1 && customerLocation?.latitude != null))) {
        map.fitBounds(bounds, { top: 40, right: 40, bottom: 40, left: 40 });
      }
    }

    return cleanupMapArtifacts;
  }, [
    mapsReady,
    mode,
    markers,
    pickedState.latitude,
    pickedState.longitude,
    pickedState.accuracyMeters,
    customerLocation?.latitude,
    customerLocation?.longitude,
    customerLocation?.accuracyMeters,
    radiusKm,
    cleanupMapArtifacts,
    reverseGeocodeCoords,
  ]);

  // Draw decoded Google Routes API polyline on the map when computed
  useEffect(() => {
    if (!mapsReady || !mapInstanceRef.current || !sdkRef.current) return;
    if (polylineRef.current) {
      polylineRef.current.setMap(null);
      polylineRef.current = null;
    }
    if (!routeSummary?.encodedPolyline || !sdkRef.current.encoding?.decodePath) return;

    const sdk = sdkRef.current;
    const path = sdk.encoding.decodePath(routeSummary.encodedPolyline);
    polylineRef.current = new sdk.maps.Polyline({
      path,
      geodesic: true,
      strokeColor: routeSummary.travelMode === 'WALK' ? '#16865C' : '#FF681E',
      strokeOpacity: 0.9,
      strokeWeight: 5,
      map: mapInstanceRef.current,
    });

    const bounds = new sdk.maps.LatLngBounds();
    path.forEach((pt: any) => bounds.extend(pt));
    mapInstanceRef.current.fitBounds(bounds, { top: 50, right: 50, bottom: 50, left: 50 });
  }, [mapsReady, routeSummary]);

  useEffect(() => {
    return () => {
      cleanupMapArtifacts();
      mapInstanceRef.current = null;
    };
  }, [cleanupMapArtifacts]);

  const handlePlaceSelect = (place: PlaceSelection) => {
    const next: PickedLocationPayload = {
      address: place.formattedAddress,
      formattedAddress: place.formattedAddress,
      streetAddress: place.streetAddress,
      locality: place.locality,
      city: place.city,
      state: place.state,
      country: place.country,
      postalCode: place.postalCode,
      latitude: place.latitude,
      longitude: place.longitude,
    };
    setPickedState(next);
    setConfirmedPin(false);
    onLocationChange?.(next);
  };

  const handleUseCurrentGps = async () => {
    const gps = await detectLocation();
    if (!gps) return;
    await reverseGeocodeCoords(gps.latitude, gps.longitude, gps.accuracyMeters);
  };

  const handleComputeRoute = async (requestedMode: 'DRIVE' | 'WALK') => {
    if (!activeMarker || customerLocation?.latitude == null || customerLocation?.longitude == null) {
      setRouteError('Detect or select your customer location first to compute live road directions.');
      return;
    }
    setTravelMode(requestedMode);
    setRouteLoading(true);
    setRouteError(null);
    try {
      const res = await fetch('/api/maps/routes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          originLat: customerLocation.latitude,
          originLng: customerLocation.longitude,
          destLat: activeMarker.latitude,
          destLng: activeMarker.longitude,
          travelMode: requestedMode,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setRouteError(json.error || 'Routes API could not calculate directions.');
        setRouteSummary(null);
      } else {
        setRouteSummary(json);
      }
    } catch {
      setRouteError('Network failure contacting Google Routes API.');
    } finally {
      setRouteLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      {mode === 'picker' && (
        <div className="space-y-2">
          <div className="flex flex-col sm:flex-row gap-2">
            <PlacesAutocompleteInput
              value={searchText}
              onChange={(val) => {
                setSearchText(val);
                setConfirmedPin(false);
              }}
              onSelectPlace={handlePlaceSelect}
              biasLat={pickedState.latitude}
              biasLng={pickedState.longitude}
              placeholder="Search shop/workshop address, street or landmark (Places API New)..."
              className="flex-1"
            />
            <button
              type="button"
              onClick={() => void handleUseCurrentGps()}
              disabled={detecting}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-navy-900 text-xs font-bold cursor-pointer shrink-0 disabled:opacity-60"
            >
              <Compass className="w-4 h-4 text-brand-500" />
              <span>{detecting ? 'Detecting GPS...' : 'Use my current location'}</span>
            </button>
          </div>

          {gpsError && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
              <span>{gpsError}</span>
            </div>
          )}

          {gpsResult && (
            <p className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{gpsResult.accuracyNote}</span>
            </p>
          )}
        </div>
      )}

      {/* Interactive Google Map Canvas (or Honest Key Missing / SDK Error Notice) */}
      {apiKey && !mapsError ? (
        <div className="relative">
          <div
            ref={mapContainerRef}
            className={`w-full ${heightClass} rounded-xl border border-slate-200 bg-slate-100 overflow-hidden`}
          />
          {mode === 'directory' && (
            <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#101A43]" /> Verified Retailer
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#FF681E]" /> Service Provider
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB]" /> Your Location
              </span>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-2">
          <div className="flex items-start gap-2 text-xs text-amber-950 font-semibold">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p>
                {mapsError ||
                  'Interactive Google Maps tiles require NEXT_PUBLIC_GOOGLE_MAPS_API_KEY in .env / Vercel Environment Variables.'}
              </p>
              <p className="text-[11px] font-normal text-amber-900 mt-1">
                {mode === 'picker'
                  ? 'You can still use GPS detection or enter coordinates manually below before saving.'
                  : 'Real registered shop/provider coordinates are still listed below without fabricated map tiles.'}
              </p>
            </div>
          </div>

          {mode === 'picker' && (
            <div className="grid grid-cols-2 gap-2 pt-2 max-w-sm">
              <div>
                <label className="block text-[10px] font-bold text-slate-600">Latitude</label>
                <input
                  type="number"
                  step="0.000001"
                  value={pickedState.latitude}
                  onChange={(e) => {
                    const lat = Number(e.target.value);
                    const next = { ...pickedState, latitude: lat };
                    setPickedState(next);
                    setConfirmedPin(false);
                    onLocationChange?.(next);
                  }}
                  className="w-full mt-0.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600">Longitude</label>
                <input
                  type="number"
                  step="0.000001"
                  value={pickedState.longitude}
                  onChange={(e) => {
                    const lng = Number(e.target.value);
                    const next = { ...pickedState, longitude: lng };
                    setPickedState(next);
                    setConfirmedPin(false);
                    onLocationChange?.(next);
                  }}
                  className="w-full mt-0.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Picker Mode: Coordinates Readout, Address Verification & Explicit Save Confirmation */}
      {mode === 'picker' && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Selected Coordinates &amp; Reverse-Geocoded Address
              </p>
              <p className="text-xs font-mono font-bold text-navy-900 mt-0.5">
                Lat: {pickedState.latitude.toFixed(6)} · Lng: {pickedState.longitude.toFixed(6)}
                {pickedState.accuracyMeters !== undefined && (
                  <span className="ml-2 text-emerald-700 font-sans">
                    ({describeGpsAccuracy(pickedState.accuracyMeters).note})
                  </span>
                )}
              </p>
            </div>
            {reverseGeoLoading && (
              <span className="text-[11px] font-semibold text-brand-600">Reverse geocoding...</span>
            )}
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-[10px] font-bold text-slate-500">Formatted Address</label>
              <input
                type="text"
                value={pickedState.formattedAddress}
                onChange={(e) => {
                  const next = { ...pickedState, formattedAddress: e.target.value };
                  setPickedState(next);
                  setConfirmedPin(false);
                  onLocationChange?.(next);
                }}
                className="w-full mt-0.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500">Locality / Area</label>
              <input
                type="text"
                value={pickedState.locality}
                onChange={(e) => {
                  const next = { ...pickedState, locality: e.target.value };
                  setPickedState(next);
                  onLocationChange?.(next);
                }}
                className="w-full mt-0.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500">City</label>
              <input
                type="text"
                value={pickedState.city}
                onChange={(e) => {
                  const next = { ...pickedState, city: e.target.value };
                  setPickedState(next);
                  onLocationChange?.(next);
                }}
                className="w-full mt-0.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500">Postal Code</label>
              <input
                type="text"
                value={pickedState.postalCode}
                onChange={(e) => {
                  const next = { ...pickedState, postalCode: e.target.value };
                  setPickedState(next);
                  onLocationChange?.(next);
                }}
                className="w-full mt-0.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
              />
            </div>
          </div>

          {onConfirmSave && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-navy-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmedPin}
                  onChange={(e) => setConfirmedPin(e.target.checked)}
                  className="rounded border-slate-300 accent-navy-900"
                />
                <span>I confirm the map pin &amp; address accurately match my business</span>
              </label>

              <button
                type="button"
                disabled={!confirmedPin || savingLocation}
                onClick={() => void onConfirmSave(pickedState)}
                className="px-4 py-2 rounded-xl bg-navy-900 hover:bg-brand-600 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                {savingLocation ? 'Saving Location...' : 'Confirm & Save to Supabase'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Directory Mode: Selected Marker Details + Routes API v2 Directions */}
      {mode === 'directory' && activeMarker && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-sm font-bold text-navy-900">
                  {activeMarker.businessType === 'service_provider' ? (
                    <Wrench className="w-4 h-4 text-[#FF681E]" />
                  ) : (
                    <Store className="w-4 h-4 text-[#101A43]" />
                  )}
                  {activeMarker.name}
                </span>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                  {activeMarker.category}
                </span>
                {activeMarker.verified && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                    <ShieldCheck className="w-3 h-3" /> Verified
                  </span>
                )}
                {activeMarker.rating && (
                  <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-navy-900">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {activeMarker.rating}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {activeMarker.address}
                {activeMarker.city ? `, ${activeMarker.city}` : ''}
                {activeMarker.distanceKm !== undefined ? ` · ${activeMarker.distanceKm} km straight-line` : ''}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleComputeRoute('DRIVE')}
                disabled={routeLoading}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                  routeSummary?.travelMode === 'DRIVE'
                    ? 'bg-brand-500 text-white border-brand-500'
                    : 'border-slate-200 hover:bg-slate-50 text-navy-900'
                }`}
              >
                <Car className="w-3.5 h-3.5" /> Drive Route
              </button>
              <button
                type="button"
                onClick={() => void handleComputeRoute('WALK')}
                disabled={routeLoading}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                  routeSummary?.travelMode === 'WALK'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'border-slate-200 hover:bg-slate-50 text-navy-900'
                }`}
              >
                <Footprints className="w-3.5 h-3.5" /> Walk
              </button>
              <a
                href={`https://www.google.com/maps/dir/?api=1&${
                  customerLocation?.latitude != null && customerLocation?.longitude != null
                    ? `origin=${customerLocation.latitude},${customerLocation.longitude}&`
                    : ''
                }destination=${activeMarker.latitude},${activeMarker.longitude}&travelmode=${
                  travelMode === 'WALK' ? 'walking' : 'driving'
                }`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-navy-900"
              >
                <Navigation className="w-3.5 h-3.5 text-brand-500" />
                <span>Google Maps</span>
                <ExternalLink className="w-3 h-3 text-slate-400" />
              </a>
              {activeMarker.href && (
                <Link
                  href={activeMarker.href}
                  className="px-3.5 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold"
                >
                  Open Listing
                </Link>
              )}
            </div>
          </div>

          {routeLoading && (
            <p className="text-xs font-semibold text-brand-600">
              Calculating real road route via Google Routes API...
            </p>
          )}
          {routeError && (
            <p className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              {routeError}
            </p>
          )}
          {routeSummary && (
            <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-navy-900">
                {routeSummary.travelMode === 'WALK' ? 'Walking' : 'Driving'} Road Distance:{' '}
                <span className="text-brand-600">{routeSummary.distanceText}</span> · Est. Travel Time:{' '}
                <span className="text-emerald-700">{routeSummary.durationText}</span>
              </div>
              {routeSummary.steps && routeSummary.steps[0] && (
                <span className="text-[11px] text-slate-500 truncate max-w-md">
                  First turn: {routeSummary.steps[0]}
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
