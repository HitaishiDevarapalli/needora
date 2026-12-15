'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Check,
  CheckCircle2,
  Compass,
  ExternalLink,
  Loader2,
  LocateFixed,
  MapPin,
  Navigation,
  Route,
  Store,
  Wrench,
} from 'lucide-react';
import PlacesAutocompleteInput, { type PlaceSelection } from './PlacesAutocompleteInput';
import { checkResponseForMapsQuota } from './MapsQuotaBanner';
import {
  GMP_ATTRIBUTION_IDS,
  getClientGoogleMapsKey,
  getGoogleMapsMapId,
} from '@/lib/maps/config';

export interface MapMarkerItem {
  id: string;
  name: string;
  type?: 'shop' | 'service' | 'customer' | string;
  businessType?: string;
  category?: string;
  address?: string;
  locality?: string;
  city?: string;
  latitude: number;
  longitude: number;
  distanceKm?: number;
  verified?: boolean;
  rating?: number;
  href?: string;
}

export interface PickedLocation {
  latitude: number;
  longitude: number;
  address: string;
  locality: string;
  city: string;
  state: string;
  postalCode?: string;
  placeId?: string;
}

export type PickedLocationPayload = PickedLocation;

export interface GoogleMapsViewProps {
  mode?: 'directory' | 'picker';
  markers?: MapMarkerItem[];
  customerPosition?: {
    latitude: number;
    longitude: number;
    accuracyMeters?: number;
    label?: string;
  } | null;
  selectedLocation?: {
    latitude?: number | null;
    longitude?: number | null;
    address?: string;
    locality?: string;
    city?: string;
  };
  onLocationChange?: (loc: PickedLocation) => void;
  onConfirmSave?: (loc: PickedLocation) => Promise<void> | void;
  savingLocation?: boolean;
  heightClass?: string;
  className?: string;
}

const DEFAULT_CENTER = { lat: 16.5262, lng: 80.7066 }; // Nidamanuru, Vijayawada

function MapCameraSync({
  center,
  zoom,
}: {
  center: { lat: number; lng: number };
  zoom: number;
}) {
  const map = useMap();
  const prevRef = useRef<string>('');

  useEffect(() => {
    if (!map) return;
    const key = `${center.lat.toFixed(5)},${center.lng.toFixed(5)},${zoom}`;
    if (prevRef.current === key) return;
    prevRef.current = key;
    map.panTo(center);
    if (map.getZoom() !== zoom) {
      map.setZoom(zoom);
    }
  }, [map, center, zoom]);

  return null;
}

function RoutePolylineOverlay({ encodedPolyline }: { encodedPolyline: string | null }) {
  const map = useMap();
  const geometryLib = useMapsLibrary('geometry');

  useEffect(() => {
    if (!map || !geometryLib || !encodedPolyline) return;
    const path = geometryLib.encoding.decodePath(encodedPolyline);
    const polyline = new google.maps.Polyline({
      path,
      geodesic: true,
      strokeColor: '#C69A3D',
      strokeOpacity: 0.95,
      strokeWeight: 4,
      map,
    });
    return () => {
      polyline.setMap(null);
    };
  }, [map, geometryLib, encodedPolyline]);

  return null;
}

export default function GoogleMapsView({
  mode = 'directory',
  markers = [],
  customerPosition,
  selectedLocation,
  onLocationChange,
  onConfirmSave,
  savingLocation = false,
  heightClass = 'h-80',
  className = '',
}: GoogleMapsViewProps) {
  const apiKey = getClientGoogleMapsKey();
  const mapId = getGoogleMapsMapId();

  const initialLat =
    typeof selectedLocation?.latitude === 'number' && Number.isFinite(selectedLocation.latitude)
      ? selectedLocation.latitude
      : typeof customerPosition?.latitude === 'number' && Number.isFinite(customerPosition.latitude)
        ? customerPosition.latitude
        : markers[0]?.latitude ?? DEFAULT_CENTER.lat;
  const initialLng =
    typeof selectedLocation?.longitude === 'number' && Number.isFinite(selectedLocation.longitude)
      ? selectedLocation.longitude
      : typeof customerPosition?.longitude === 'number' && Number.isFinite(customerPosition.longitude)
        ? customerPosition.longitude
        : markers[0]?.longitude ?? DEFAULT_CENTER.lng;

  const [lat, setLat] = useState<number>(initialLat);
  const [lng, setLng] = useState<number>(initialLng);
  const [zoom, setZoom] = useState<number>(mode === 'picker' ? 15 : 13);
  const [address, setAddress] = useState<string>(selectedLocation?.address || customerPosition?.label || '');
  const [locality, setLocality] = useState<string>(selectedLocation?.locality || '');
  const [city, setCity] = useState<string>(selectedLocation?.city || 'Nidamanuru');
  const [stateName, setStateName] = useState<string>('Andhra Pradesh');
  const [postalCode, setPostalCode] = useState<string>('');
  const [searchValue, setSearchValue] = useState<string>(selectedLocation?.address || '');
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const isSaving = saving || Boolean(savingLocation);
  const [savedToast, setSavedToast] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [selectedMarker, setSelectedMarker] = useState<MapMarkerItem | null>(null);
  const [routeSummary, setRouteSummary] = useState<{
    targetId: string;
    distanceText: string;
    durationText: string;
    encodedPolyline: string | null;
  } | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);

  const validMarkers = useMemo(
    () =>
      markers.filter(
        (m) =>
          typeof m.latitude === 'number' &&
          typeof m.longitude === 'number' &&
          Number.isFinite(m.latitude) &&
          Number.isFinite(m.longitude)
      ),
    [markers]
  );

  useEffect(() => {
    if (
      typeof selectedLocation?.latitude === 'number' &&
      Number.isFinite(selectedLocation.latitude) &&
      typeof selectedLocation?.longitude === 'number' &&
      Number.isFinite(selectedLocation.longitude)
    ) {
      setLat(selectedLocation.latitude);
      setLng(selectedLocation.longitude);
    }
    if (selectedLocation?.address) {
      setAddress(selectedLocation.address);
      setSearchValue(selectedLocation.address);
    }
    if (selectedLocation?.locality) setLocality(selectedLocation.locality);
    if (selectedLocation?.city) setCity(selectedLocation.city);
  }, [
    selectedLocation?.latitude,
    selectedLocation?.longitude,
    selectedLocation?.address,
    selectedLocation?.locality,
    selectedLocation?.city,
  ]);

  const emitChange = useCallback(
    (next: PickedLocation) => {
      setLat(next.latitude);
      setLng(next.longitude);
      setAddress(next.address);
      setLocality(next.locality);
      setCity(next.city);
      setStateName(next.state);
      if (next.postalCode) setPostalCode(next.postalCode);
      setSearchValue(next.address);
      onLocationChange?.(next);
    },
    [onLocationChange]
  );

  const reverseGeocode = useCallback(
    async (nextLat: number, nextLng: number) => {
      setLat(nextLat);
      setLng(nextLng);
      try {
        const res = await fetch(
          `/api/maps/geocode?lat=${encodeURIComponent(nextLat)}&lng=${encodeURIComponent(nextLng)}`,
          { cache: 'no-store' }
        );
        const json = await res.json().catch(() => ({}));
        if (checkResponseForMapsQuota(res, json)) {
          setStatusMessage('Google Maps lookup limit reached. Coordinates were updated directly.');
          return;
        }
        const first = json.results?.[0];
        if (first) {
          emitChange({
            latitude: nextLat,
            longitude: nextLng,
            address: first.formattedAddress || `${nextLat.toFixed(5)}, ${nextLng.toFixed(5)}`,
            locality: first.locality || '',
            city: first.city || 'Nidamanuru',
            state: first.state || 'Andhra Pradesh',
            postalCode: first.postalCode || '',
            placeId: first.placeId,
          });
          setStatusMessage(`Pin updated to ${first.locality || first.city || 'selected point'}.`);
        } else {
          emitChange({
            latitude: nextLat,
            longitude: nextLng,
            address: `${nextLat.toFixed(5)}, ${nextLng.toFixed(5)}`,
            locality,
            city,
            state: stateName,
          });
        }
      } catch {
        emitChange({
          latitude: nextLat,
          longitude: nextLng,
          address: `${nextLat.toFixed(5)}, ${nextLng.toFixed(5)}`,
          locality,
          city,
          state: stateName,
        });
      }
    },
    [city, emitChange, locality, stateName]
  );

  const handlePlaceSelect = useCallback(
    (place: PlaceSelection) => {
      setZoom(15);
      emitChange({
        latitude: place.latitude,
        longitude: place.longitude,
        address: place.formattedAddress,
        locality: place.locality,
        city: place.city,
        state: place.state,
        postalCode: place.postalCode,
        placeId: place.placeId,
      });
      setStatusMessage(`Pinned ${place.locality || place.city}.`);
    },
    [emitChange]
  );

  const handleUseCurrentLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setStatusMessage('Browser geolocation is unavailable.');
      return;
    }
    setLocating(true);
    setStatusMessage(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const nextLat = pos.coords.latitude;
        const nextLng = pos.coords.longitude;
        setZoom(16);
        await reverseGeocode(nextLat, nextLng);
        setLocating(false);
      },
      (err) => {
        setStatusMessage(err.message || 'Location permission denied.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleComputeRoute = async (marker: MapMarkerItem) => {
    setRouteLoading(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/maps/routes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          originLat: lat,
          originLng: lng,
          destLat: marker.latitude,
          destLng: marker.longitude,
          travelMode: 'DRIVE',
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (checkResponseForMapsQuota(res, json)) {
        setStatusMessage('Google Routes quota reached.');
        return;
      }
      if (res.ok && json.distanceText) {
        setRouteSummary({
          targetId: marker.id,
          distanceText: json.distanceText,
          durationText: json.durationText,
          encodedPolyline: json.encodedPolyline || null,
        });
      }
    } finally {
      setRouteLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (!onConfirmSave) return;
    setSaving(true);
    try {
      await onConfirmSave({
        latitude: lat,
        longitude: lng,
        address: address || searchValue || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
        locality,
        city,
        state: stateName,
        postalCode,
      });
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  const center = useMemo(() => ({ lat, lng }), [lat, lng]);
  const externalDirectionsUrl = selectedMarker
    ? `https://www.google.com/maps/dir/?api=1&destination=${selectedMarker.latitude},${selectedMarker.longitude}`
    : `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

  return (
    <div
      className={`rounded-2xl border border-[#5c3e2e]/20 bg-white overflow-hidden shadow-[0_18px_42px_-24px_rgba(16,35,71,0.22)] ${className}`}
    >
      {/* Top Interactive Controls Bar */}
      <div className="p-3.5 bg-[#f4ede2] border-b border-[#5c3e2e]/16 flex flex-wrap items-center gap-2.5">
        <div className="flex-1 min-w-[220px]">
          <PlacesAutocompleteInput
            value={searchValue}
            onChange={setSearchValue}
            onSelect={handlePlaceSelect}
            placeholder={
              mode === 'picker'
                ? 'Search shop or service address via Google Places…'
                : 'Search neighbourhood or landmark on Google Maps…'
            }
          />
        </div>
        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={locating}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#5c3e2e]/22 text-[#102347] hover:border-[#c69a3d] hover:bg-[#faf4e6] text-xs font-semibold cursor-pointer disabled:opacity-60 transition-colors"
        >
          {locating ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#c69a3d]" />
          ) : (
            <LocateFixed className="w-3.5 h-3.5 text-[#c69a3d]" />
          )}
          <span>{locating ? 'Locating…' : 'Use GPS'}</span>
        </button>
        <a
          href={externalDirectionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#102347] text-[#f7e8bf] hover:bg-[#1a3666] text-xs font-bold transition-colors"
        >
          <Navigation className="w-3.5 h-3.5" />
          <span>Google Maps</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      {/* Live Google Map Canvas */}
      <div className={`relative w-full ${heightClass} min-h-[260px] bg-[#102347]`}>
        {apiKey ? (
          <APIProvider apiKey={apiKey} language="en" region="IN">
            <GoogleMap
              defaultCenter={center}
              defaultZoom={zoom}
              mapId={mapId}
              internalUsageAttributionIds={GMP_ATTRIBUTION_IDS}
              gestureHandling="greedy"
              streetViewControl={false}
              mapTypeControl={false}
              fullscreenControl={true}
              colorScheme="LIGHT"
              onClick={(event) => {
                if (mode !== 'picker') return;
                const latLng = event.detail.latLng;
                if (latLng) {
                  void reverseGeocode(latLng.lat, latLng.lng);
                }
              }}
              className="w-full h-full"
            >
              <MapCameraSync center={center} zoom={zoom} />
              <RoutePolylineOverlay encodedPolyline={routeSummary?.encodedPolyline || null} />

              {mode === 'picker' ? (
                <AdvancedMarker
                  position={center}
                  draggable={true}
                  title={address || 'Selected Location'}
                  onDragEnd={(event) => {
                    const pos = event.latLng;
                    if (pos) {
                      void reverseGeocode(pos.lat(), pos.lng());
                    }
                  }}
                >
                  <Pin
                    background="#c69a3d"
                    borderColor="#102347"
                    glyphColor="#102347"
                    scale={1.15}
                  />
                </AdvancedMarker>
              ) : (
                <>
                  {/* Active Neighbourhood Anchor Pin */}
                  <AdvancedMarker position={center} title={city || 'Selected Neighbourhood'}>
                    <Pin
                      background="#c69a3d"
                      borderColor="#102347"
                      glyphColor="#102347"
                      scale={1.1}
                    />
                  </AdvancedMarker>

                  {/* Verified Local Businesses & Services */}
                  {validMarkers.map((marker) => {
                    const isService = marker.type === 'service';
                    const isSelected = selectedMarker?.id === marker.id;
                    return (
                      <AdvancedMarker
                        key={marker.id}
                        position={{ lat: marker.latitude, lng: marker.longitude }}
                        title={marker.name}
                        onClick={() => {
                          setSelectedMarker(marker);
                          setRouteSummary(null);
                        }}
                      >
                        <Pin
                          background={isSelected ? '#e8c574' : isService ? '#3a251a' : '#102347'}
                          borderColor="#c69a3d"
                          glyphColor="#faf7f2"
                          scale={isSelected ? 1.25 : 1}
                        />
                      </AdvancedMarker>
                    );
                  })}

                  {selectedMarker && (
                    <InfoWindow
                      position={{
                        lat: selectedMarker.latitude,
                        lng: selectedMarker.longitude,
                      }}
                      onCloseClick={() => setSelectedMarker(null)}
                    >
                      <div className="min-w-[210px] max-w-[250px] p-1 text-[#241a14] space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-xs font-extrabold leading-tight text-[#102347]">
                              {selectedMarker.name}
                            </div>
                            <div className="text-[11px] font-semibold text-[#8c6419] mt-0.5 flex items-center gap-1">
                              {selectedMarker.type === 'service' ? (
                                <Wrench className="w-3 h-3" />
                              ) : (
                                <Store className="w-3 h-3" />
                              )}
                              <span>{selectedMarker.category || selectedMarker.type}</span>
                            </div>
                          </div>
                          {selectedMarker.verified && (
                            <CheckCircle2 className="w-4 h-4 text-[#c69a3d] shrink-0" />
                          )}
                        </div>
                        {selectedMarker.address && (
                          <p className="text-[11px] text-[#5a4538] leading-snug">
                            {selectedMarker.address}
                          </p>
                        )}
                        {routeSummary && routeSummary.targetId === selectedMarker.id && (
                          <div className="rounded-lg bg-[#faf4e6] border border-[#c69a3d]/35 px-2.5 py-1.5 text-[11px] font-bold text-[#102347]">
                            {routeSummary.distanceText} · {routeSummary.durationText} drive
                          </div>
                        )}
                        <div className="flex items-center gap-1.5 pt-1">
                          <button
                            type="button"
                            onClick={() => void handleComputeRoute(selectedMarker)}
                            disabled={routeLoading}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#102347] px-2.5 py-1.5 text-[11px] font-bold text-[#f7e8bf] hover:bg-[#1a3666] cursor-pointer"
                          >
                            {routeLoading ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Route className="w-3 h-3" />
                            )}
                            <span>Route ETA</span>
                          </button>
                          {selectedMarker.href && (
                            <a
                              href={selectedMarker.href}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#c69a3d]/45 bg-[#faf4e6] px-2.5 py-1.5 text-[11px] font-bold text-[#102347] hover:bg-[#f3e6cb]"
                            >
                              <span>Open</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    </InfoWindow>
                  )}
                </>
              )}
            </GoogleMap>
          </APIProvider>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center gap-3 bg-[radial-gradient(circle_at_50%_30%,#1a3666,#102347_75%)]">
            <div className="w-12 h-12 rounded-2xl bg-[#102347] border border-[#e8c574]/45 flex items-center justify-center text-[#f3d586]">
              <Compass className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-bold text-white">Interactive Google Map Connecting…</p>
              <p className="text-xs text-[#e8dfd2] mt-1 max-w-sm">
                Restarting with the provisioned Google Maps key will activate full interactive map
                tiles. Coordinates and Places search remain ready below.
              </p>
            </div>
          </div>
        )}

        {/* Coordinates Badge */}
        <div className="pointer-events-none absolute bottom-3 left-3 z-10 inline-flex items-center gap-2 rounded-xl border border-[#e8c574]/35 bg-[#102347]/92 px-3 py-1.5 text-[11px] text-[#faf7f2] backdrop-blur-md">
          <MapPin className="w-3.5 h-3.5 text-[#e8c574]" />
          <span className="font-semibold truncate max-w-[200px]">
            {locality || city || 'Nidamanuru'}
          </span>
          <span className="font-mono text-[#f3d586] tabular-nums">
            {lat.toFixed(4)}, {lng.toFixed(4)}
          </span>
        </div>
      </div>

      {/* Footer Status & Picker Confirm Bar */}
      <div className="px-4 py-3 bg-[#f4ede2] border-t border-[#5c3e2e]/16 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="min-w-0 flex-1">
          <div className="font-bold text-[#102347] truncate">
            {address || `${locality ? `${locality}, ` : ''}${city}, ${stateName}`}
          </div>
          <div className="text-[11px] text-[#5a4538] mt-0.5">
            {statusMessage ||
              (mode === 'picker'
                ? 'Click anywhere on the map or drag the gold pin to set your exact storefront coordinates.'
                : `${validMarkers.length} verified location${validMarkers.length === 1 ? '' : 's'} shown on Google Maps.`)}
          </div>
        </div>

        {mode === 'picker' && onConfirmSave && (
          <button
            type="button"
            onClick={() => void handleConfirm()}
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#e8c574] to-[#c69a3d] text-[#1b130e] hover:brightness-105 font-bold text-xs cursor-pointer disabled:opacity-60 transition-all"
          >
            {isSaving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : savedToast ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              <MapPin className="w-3.5 h-3.5" />
            )}
            <span>{savedToast ? 'Pin Saved!' : isSaving ? 'Saving…' : 'Confirm Map Pin'}</span>
          </button>
        )}
      </div>
    </div>
  );
}
