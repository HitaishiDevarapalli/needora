'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  LocateFixed,
  MapPin,
  Navigation,
  Route,
  Store,
  Wrench,
} from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import PlacesAutocompleteInput, { type PlaceSelection } from './PlacesAutocompleteInput';
import { MAP_CONFIG } from '@/lib/maps/config';
import { encodeGeohash, isValidCoordinatePair } from '@/lib/maps/geohash';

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
  geohash?: string;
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

const DEFAULT_CENTER: [number, number] = [16.5062, 80.648];

function createMochaPinHtml(variant: 'mocha' | 'amber' | 'customer', label?: string): string {
  const fill = variant === 'amber' ? '#0B7268' : variant === 'customer' ? '#2C4643' : '#062B2A';
  const dot = '#E3F1EC';
  const safeLabel = label ? label.replace(/[<>&"']/g, '') : '';
  return `
    <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
      ${
        safeLabel
          ? `<span style="margin-bottom:3px;padding:2px 7px;border-radius:999px;background:#FFFFFF;border:1px solid rgba(6,43,42,0.28);color:#062B2A;font-size:10px;font-weight:700;white-space:nowrap;box-shadow:0 4px 10px rgba(6,43,42,0.2);">${safeLabel}</span>`
          : ''
      }
      <svg width="32" height="40" viewBox="0 0 32 40" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 5px 8px rgba(6,43,42,0.35));">
        <path d="M16 39C16 39 30 24.5 30 15C30 7.26801 23.732 1 16 1C8.26801 1 2 7.26801 2 15C2 24.5 16 39 16 39Z" fill="${fill}" stroke="#E3F1EC" stroke-width="2"/>
        <circle cx="16" cy="15" r="5.5" fill="${dot}"/>
      </svg>
    </div>
  `;
}

export function NeedoraLeafletMap(props: GoogleMapsViewProps) {
  return <GoogleMapsView {...props} />;
}

export default function GoogleMapsView({
  mode = 'directory',
  markers = [],
  customerPosition = null,
  selectedLocation,
  onLocationChange,
  onConfirmSave,
  savingLocation = false,
  heightClass = 'h-[420px]',
  className = '',
}: GoogleMapsViewProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const leafletRef = useRef<any>(null);
  const mapInstanceRef = useRef<any>(null);
  const layerGroupRef = useRef<any>(null);
  const routeLayerRef = useRef<any>(null);
  const onLocationChangeRef = useRef(onLocationChange);
  const lastDirectoryViewRef = useRef<string>('');
  const fittedDirectoryBoundsRef = useRef<string>('');

  useEffect(() => {
    onLocationChangeRef.current = onLocationChange;
  }, [onLocationChange]);

  const rawSelLat = Number(selectedLocation?.latitude);
  const rawSelLng = Number(selectedLocation?.longitude);
  const hasValidSelected =
    selectedLocation?.latitude != null &&
    selectedLocation?.longitude != null &&
    isValidCoordinatePair(rawSelLat, rawSelLng);

  const initialLat = hasValidSelected
    ? rawSelLat
    : customerPosition?.latitude || DEFAULT_CENTER[0];
  const initialLng = hasValidSelected
    ? rawSelLng
    : customerPosition?.longitude || DEFAULT_CENTER[1];

  const [pinPos, setPinPos] = useState<[number, number]>([initialLat, initialLng]);
  const [searchText, setSearchText] = useState(selectedLocation?.address || '');
  const [locInfo, setLocInfo] = useState<PickedLocation>({
    latitude: initialLat,
    longitude: initialLng,
    geohash: encodeGeohash(initialLat, initialLng, 7),
    address: selectedLocation?.address || '',
    locality: selectedLocation?.locality || '',
    city: selectedLocation?.city || 'Nidamanuru',
    state: 'Andhra Pradesh',
  });
  const [detecting, setDetecting] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [routeProblem, setRouteProblem] = useState('');
  const [activeMarker, setActiveMarker] = useState<MapMarkerItem | null>(null);
  const [routeSummary, setRouteSummary] = useState<{
    distanceText: string;
    durationText: string;
    provider: string;
    steps: { instruction: string; distanceText: string }[];
  } | null>(null);
  const [routingBusy, setRoutingBusy] = useState(false);
  const [mapReady, setMapReady] = useState(false);

  const validMarkers = useMemo(
    () =>
      markers.filter(
        (m) => isValidCoordinatePair(Number(m.latitude), Number(m.longitude))
      ),
    [markers]
  );

  const markersSignature = useMemo(
    () => validMarkers.map((m) => `${m.id}:${Number(m.latitude).toFixed(5)},${Number(m.longitude).toFixed(5)}`).join('|'),
    [validMarkers]
  );

  useEffect(() => {
    const lat = Number(selectedLocation?.latitude);
    const lng = Number(selectedLocation?.longitude);
    if (
      selectedLocation?.latitude != null &&
      selectedLocation?.longitude != null &&
      isValidCoordinatePair(lat, lng)
    ) {
      setPinPos((prev) => (Math.abs(prev[0] - lat) < 1e-6 && Math.abs(prev[1] - lng) < 1e-6 ? prev : [lat, lng]));
      setLocInfo((prev) => ({
        ...prev,
        latitude: lat,
        longitude: lng,
        geohash: encodeGeohash(lat, lng, 7),
        address: selectedLocation.address ?? prev.address,
        locality: selectedLocation.locality ?? prev.locality,
        city: selectedLocation.city ?? prev.city,
      }));
      if (selectedLocation.address) setSearchText(selectedLocation.address);
    }
  }, [
    selectedLocation?.latitude,
    selectedLocation?.longitude,
    selectedLocation?.address,
    selectedLocation?.locality,
    selectedLocation?.city,
  ]);

  const reverseGeocode = useCallback(async (lat: number, lng: number) => {
    setGeocoding(true);
    const gh = encodeGeohash(lat, lng, 7);
    try {
      const res = await fetch(`/api/maps/geocode?lat=${lat}&lng=${lng}`, { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      const hit = json?.results?.[0];
      const next: PickedLocation = {
        latitude: lat,
        longitude: lng,
        geohash: hit?.geohash || gh,
        address: hit?.formattedAddress || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
        locality: hit?.locality || hit?.city || '',
        city: hit?.city || hit?.locality || 'Nidamanuru',
        state: hit?.state || 'Andhra Pradesh',
        postalCode: hit?.postalCode || '',
        placeId: hit?.placeId,
      };
      setLocInfo(next);
      setSearchText(next.address);
      onLocationChangeRef.current?.(next);
    } catch {
      const fallback: PickedLocation = {
        latitude: lat,
        longitude: lng,
        geohash: gh,
        address: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
        locality: '',
        city: 'Nidamanuru',
        state: 'Andhra Pradesh',
      };
      setLocInfo(fallback);
      onLocationChangeRef.current?.(fallback);
    } finally {
      setGeocoding(false);
    }
  }, []);

  // Initialize Leaflet Map with OpenStreetMap Tiles
  useEffect(() => {
    let disposed = false;
    const container = mapContainerRef.current;
    if (!container || typeof window === 'undefined') return;

    (async () => {
      const L = (await import('leaflet')).default;
      if (disposed || !container) return;

      leafletRef.current = L;
      const map = L.map(container, {
        center: [initialLat, initialLng],
        zoom: mode === 'picker' ? 15 : 13,
        zoomControl: true,
      });

      L.tileLayer(MAP_CONFIG.tileUrl, {
        attribution: MAP_CONFIG.tileAttribution,
        maxZoom: 19,
      }).addTo(map);

      const layers = L.layerGroup().addTo(map);
      const routeLayers = L.layerGroup().addTo(map);

      mapInstanceRef.current = map;
      layerGroupRef.current = layers;
      routeLayerRef.current = routeLayers;

      if (mode === 'picker') {
        map.on('click', (e: any) => {
          const lat = Number(e.latlng.lat);
          const lng = Number(e.latlng.lng);
          setPinPos([lat, lng]);
          void reverseGeocode(lat, lng);
        });
      }

      setMapReady(true);
    })();

    return () => {
      disposed = true;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [mode]);

  // Sync Markers onto Leaflet LayerGroup
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapInstanceRef.current;
    const layers = layerGroupRef.current;
    if (!mapReady || !L || !map || !layers) return;

    layers.clearLayers();

    if (mode === 'picker') {
      const icon = L.divIcon({
        className: '',
        html: createMochaPinHtml('mocha', 'Drag me'),
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });
      const marker = L.marker(pinPos, { icon, draggable: true }).addTo(layers);
      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        const lat = Number(pos.lat);
        const lng = Number(pos.lng);
        setPinPos([lat, lng]);
        void reverseGeocode(lat, lng);
      });
      map.panTo(pinPos, { animate: true });
      return;
    }

    // Directory mode: Customer marker + nearby business markers
    if (customerPosition) {
      const cIcon = L.divIcon({
        className: '',
        html: createMochaPinHtml('customer', customerPosition.label || 'You'),
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });
      L.marker([customerPosition.latitude, customerPosition.longitude], { icon: cIcon }).addTo(layers);
    }

    validMarkers.forEach((m) => {
      const isService = m.type === 'service' || m.businessType === 'service_provider';
      const mIcon = L.divIcon({
        className: '',
        html: createMochaPinHtml(isService ? 'amber' : 'mocha', m.name),
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });
      const marker = L.marker([Number(m.latitude), Number(m.longitude)], { icon: mIcon }).addTo(layers);
      marker.on('click', () => {
        setActiveMarker(m);
        setRouteSummary(null);
        routeLayerRef.current?.clearLayers();
      });
    });

    if (validMarkers.length > 0 && !activeMarker && fittedDirectoryBoundsRef.current !== markersSignature) {
      fittedDirectoryBoundsRef.current = markersSignature;
      const boundsPoints: [number, number][] = validMarkers.map((m) => [
        Number(m.latitude),
        Number(m.longitude),
      ]);
      if (customerPosition) {
        boundsPoints.push([customerPosition.latitude, customerPosition.longitude]);
      }
      if (boundsPoints.length > 1) {
        map.fitBounds(boundsPoints, { padding: [40, 40], maxZoom: 15 });
      } else {
        map.setView(boundsPoints[0], 14);
      }
    }
  }, [mapReady, mode, pinPos, validMarkers, markersSignature, customerPosition, reverseGeocode, activeMarker]);

  // Smoothly focus directory map when an external selectedLocation changes (e.g., neighbourhood hub click)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!mapReady || !map || mode !== 'directory') return;
    const lat = Number(selectedLocation?.latitude);
    const lng = Number(selectedLocation?.longitude);
    if (
      selectedLocation?.latitude != null &&
      selectedLocation?.longitude != null &&
      isValidCoordinatePair(lat, lng)
    ) {
      const sig = `${lat.toFixed(5)},${lng.toFixed(5)}`;
      if (lastDirectoryViewRef.current !== sig) {
        lastDirectoryViewRef.current = sig;
        map.setView([lat, lng], 14, { animate: true });
      }
    }
  }, [mapReady, mode, selectedLocation?.latitude, selectedLocation?.longitude]);

  const detectCurrentLocation = () => {
    if (!navigator.geolocation) return;
    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setPinPos([lat, lng]);
        mapInstanceRef.current?.setView([lat, lng], 16, { animate: true });
        void reverseGeocode(lat, lng).finally(() => setDetecting(false));
      },
      () => setDetecting(false),
      { enableHighAccuracy: true, timeout: 9000 }
    );
  };

  const handlePlaceSelect = (place: PlaceSelection) => {
    const lat = place.latitude;
    const lng = place.longitude;
    const gh = place.geohash || encodeGeohash(lat, lng, 7);
    setPinPos([lat, lng]);
    mapInstanceRef.current?.setView([lat, lng], 16, { animate: true });
    const next: PickedLocation = {
      latitude: lat,
      longitude: lng,
      geohash: gh,
      address: place.formattedAddress,
      locality: place.locality,
      city: place.city,
      state: place.state,
      postalCode: place.postalCode,
      placeId: place.placeId,
    };
    setLocInfo(next);
    onLocationChangeRef.current?.(next);
  };

  const calculateOsrmRoute = async (dest: MapMarkerItem) => {
    setRoutingBusy(true);
    setRouteProblem('');
    try {
      // Without a known place, the customer is asked where they are. A route from anywhere else would be wrong.
      const start = customerPosition || await new Promise<{ latitude: number; longitude: number } | null>((found) => {
        if (!navigator.geolocation) return found(null);
        navigator.geolocation.getCurrentPosition(({ coords }) => found(coords), () => found(null), { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
      });
      if (!start) return setRouteProblem('We need your location to show the way. Allow location in your browser, or open Google Maps.');
      const originLat = start.latitude, originLng = start.longitude;
      const res = await fetch('/api/maps/routes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          originLat,
          originLng,
          destLat: dest.latitude,
          destLng: dest.longitude,
          travelMode: 'DRIVE',
        }),
      });
      const json = await res.json();
      if (!res.ok) setRouteProblem('We couldn’t find the way just now. Try again, or open Google Maps.');
      if (res.ok) {
        setRouteSummary({
          distanceText: json.distanceText,
          durationText: json.durationText,
          provider: json.provider || 'osrm',
          steps: Array.isArray(json.steps) ? json.steps : [],
        });

        const L = leafletRef.current;
        const map = mapInstanceRef.current;
        const routeLayer = routeLayerRef.current;
        if (L && map && routeLayer && Array.isArray(json.coordinates) && json.coordinates.length > 1) {
          routeLayer.clearLayers();
          const poly = L.polyline(json.coordinates, {
            color: '#0B7268',
            weight: 5,
            opacity: 0.9,
          }).addTo(routeLayer);
          map.fitBounds(poly.getBounds(), { padding: [44, 44] });
        }
      }
    } catch {
      setRouteProblem('We couldn’t find the way just now. Try again, or open Google Maps.');
    } finally {
      setRoutingBusy(false);
    }
  };

  return (
    <div className={`space-y-3 ${className}`}>
      {mode === 'picker' && (
        <div className="flex flex-col sm:flex-row gap-2">
          <PlacesAutocompleteInput
            value={searchText}
            onChange={setSearchText}
            onSelect={handlePlaceSelect}
            placeholder="Search for a street, landmark or area"
            className="flex-1"
          />
          <button
            type="button"
            onClick={detectCurrentLocation}
            disabled={detecting}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#062B2A]/25 bg-[#F5F8F6] px-3.5 py-2.5 text-xs font-bold text-[#062B2A] hover:bg-[#062B2A] hover:text-white transition cursor-pointer shrink-0 disabled:opacity-60"
          >
            {detecting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LocateFixed className="h-3.5 w-3.5" />}
            <span>{detecting ? 'Finding you…' : 'Use my location'}</span>
          </button>
        </div>
      )}

      <div className={`relative w-full overflow-hidden rounded-2xl border border-[#062B2A]/20 bg-[#F5F8F6]/40 ${heightClass}`}>
        <div ref={mapContainerRef} className="h-full w-full z-0" />

        {!mapReady && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#F5F8F6]/80 text-xs font-semibold text-[#062B2A] gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-[#0B7268]" /> Loading the map…
          </div>
        )}

        {geocoding && (
          <div className="absolute left-3 top-3 z-[400] inline-flex items-center gap-1.5 rounded-full bg-white/95 border border-[#062B2A]/20 px-3 py-1 text-[11px] font-semibold text-[#062B2A] shadow-sm">
            <Loader2 className="h-3 w-3 animate-spin text-[#0B7268]" /> Finding the address…
          </div>
        )}
      </div>

      {mode === 'picker' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#062B2A]/15 bg-[#F5F8F6]/55 px-3.5 py-2.5 text-xs">
          <div className="min-w-0 flex-1 space-y-0.5">
            <p className="font-bold text-[#2C4643] truncate">
              {locInfo.address || 'Drag the pin, or click the map, to set the exact spot'}
            </p>
          </div>
          {onConfirmSave && (
            <button
              type="button"
              disabled={savingLocation}
              onClick={() => void onConfirmSave(locInfo)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#062B2A] px-4 py-2 text-xs font-bold text-white hover:bg-[#0B7268] transition cursor-pointer disabled:opacity-60"
            >
              {savingLocation ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
              <span>Confirm Pin</span>
            </button>
          )}
        </div>
      )}

      {mode === 'directory' && activeMarker && (
        <div className="rounded-2xl border border-[#062B2A]/15 bg-white p-4 shadow-sm space-y-3 text-xs">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                {activeMarker.type === 'service' || activeMarker.businessType === 'service_provider' ? (
                  <Wrench className="h-4 w-4 text-[#0B7268]" />
                ) : (
                  <Store className="h-4 w-4 text-[#062B2A]" />
                )}
                <h3 className="text-sm font-bold text-[#2C4643]">{activeMarker.name}</h3>
              </div>
              <p className="text-[#546C68] flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[#0B7268]" />
                {activeMarker.address || activeMarker.locality || activeMarker.city}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={routingBusy}
                onClick={() => void calculateOsrmRoute(activeMarker)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#062B2A] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#0B7268] transition cursor-pointer disabled:opacity-60"
              >
                {routingBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Route className="h-3.5 w-3.5" />}
                <span>{routingBusy ? 'Finding the way…' : 'Show the way'}</span>
              </button>
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${activeMarker.latitude},${activeMarker.longitude}&travelmode=driving`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-[#062B2A]/25 bg-white px-3 py-1.5 text-xs font-semibold text-[#062B2A] hover:bg-[#F5F8F6]"
              >
                <Navigation className="h-3 w-3" /> Google Maps <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          {routeProblem && <p role="alert" className="text-sm font-semibold text-[#B42318]">{routeProblem}</p>}
          {routeSummary && (
            <div className="rounded-xl border border-[#0B7268]/30 bg-[#F5F8F6]/60 p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-[#062B2A]">
                <span className="text-sm">{routeSummary.provider === 'osrm' ? '' : 'About '}{routeSummary.distanceText}, {routeSummary.durationText} by car</span>
              </div>
              {!routeSummary.steps.length && <p className="text-sm text-[#546C68]">The turn-by-turn way isn’t available right now. Open Google Maps instead.</p>}
              {routeSummary.steps.length > 0 && (
                <ol className="max-h-64 space-y-2 overflow-y-auto text-sm text-[#2C4643] list-decimal pl-5">
                  {routeSummary.steps.map((st, idx) => (
                    <li key={idx}>{st.instruction}{st.distanceText && <span className="text-[#546C68]">, {st.distanceText}</span>}</li>
                  ))}
                </ol>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
