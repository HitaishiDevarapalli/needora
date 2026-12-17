'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  MapPin,
  ArrowRight,
  Navigation,
  Map as MapIcon,
  List as ListIcon,
  ShieldCheck,
  LocateFixed,
} from 'lucide-react';
import GoogleMapsView, { MapMarkerItem } from '@/components/maps/GoogleMapsView';
import PlacesAutocompleteInput, { type PlaceSelection } from '@/components/maps/PlacesAutocompleteInput';
import { DEFAULT_CITY, getStoredCity } from '@/lib/preferences';

export default function NearbyDiscoverySection() {
  const [city, setCity] = useState(DEFAULT_CITY);
  const [viewMode, setViewMode] = useState<'split' | 'map' | 'list'>('split');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [kindFilter, setKindFilter] = useState<'all' | 'retailer' | 'service_provider'>('all');
  const [radiusKm, setRadiusKm] = useState<number>(25);
  const [placeInput, setPlaceInput] = useState('');
  const [customerPos, setCustomerPos] = useState<{
    latitude: number;
    longitude: number;
    accuracyMeters?: number;
    label?: string;
  }>({ latitude: 16.5062, longitude: 80.648, label: 'Nidamanuru' });
  const [gpsStatus, setGpsStatus] = useState('');
  const [items, setItems] = useState<Array<{
    id: string;
    slug?: string;
    merchantKind: string;
    name: string;
    category: string;
    address: string;
    locality: string;
    city: string;
    latitude: number;
    longitude: number;
    verified: boolean;
    distanceKm: number;
    href: string;
  }>>([]);

  useEffect(() => {
    setCity(getStoredCity());
    fetch('/api/customer/location', { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => {
        if (json?.authenticated && json?.location?.latitude != null && json?.location?.longitude != null) {
          setCustomerPos({
            latitude: Number(json.location.latitude),
            longitude: Number(json.location.longitude),
            accuracyMeters: json.location.accuracyMeters,
            label: json.location.formattedAddress || json.location.city,
          });
          setPlaceInput(json.location.formattedAddress || '');
        }
      })
      .catch(() => {});

    const onCity = (e: Event) => {
      const c = e as CustomEvent<string>;
      setCity(c.detail || getStoredCity());
    };
    window.addEventListener('needora_city_change', onCity);
    return () => window.removeEventListener('needora_city_change', onCity);
  }, []);

  const loadNearby = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        lat: String(customerPos.latitude),
        lng: String(customerPos.longitude),
        radiusKm: String(radiusKm),
        kind: kindFilter,
        category: categoryFilter === 'All' ? '' : categoryFilter,
      });
      const res = await fetch(`/api/maps/nearby?${params.toString()}`, { cache: 'no-store' });
      const json = await res.json();
      if (Array.isArray(json.items)) {
        setItems(json.items);
      }
    } catch {
      // Keep current list on transient network errors
    }
  }, [customerPos.latitude, customerPos.longitude, radiusKm, kindFilter, categoryFilter]);

  useEffect(() => {
    void loadNearby();
  }, [loadNearby]);

  const handleDetectGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsStatus('Browser geolocation unavailable.');
      return;
    }
    setGpsStatus('Requesting GPS permission…');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const acc = Math.round(pos.coords.accuracy);
        let addr = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
        let detectedCity = city.split(',')[0];
        let locality = '';
        let state = '';
        let postalCode = '';
        try {
          const res = await fetch(`/api/maps/geocode?lat=${lat}&lng=${lng}`);
          const json = await res.json();
          const hit = json.results?.[0];
          if (hit) {
            addr = hit.formattedAddress || addr;
            detectedCity = hit.city || detectedCity;
            locality = hit.locality || '';
            state = hit.state || '';
            postalCode = hit.postalCode || '';
          }
        } catch {
          // Keep coordinates
        }
        setCustomerPos({ latitude: lat, longitude: lng, accuracyMeters: acc, label: addr });
        setPlaceInput(addr);
        setGpsStatus(`Detected (±${acc}m): ${addr}`);
        void fetch('/api/customer/location', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ formattedAddress: addr, locality, city: detectedCity, state, postalCode, latitude: lat, longitude: lng, accuracyMeters: acc }),
        }).catch(() => {});
      },
      () => setGpsStatus('GPS permission denied. Search your address or locality instead.'),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handlePlaceSelect = (place: PlaceSelection) => {
    setCustomerPos({ latitude: place.latitude, longitude: place.longitude, label: place.formattedAddress });
    setGpsStatus(`Set to: ${place.formattedAddress}`);
    void fetch('/api/customer/location', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(place),
    }).catch(() => {});
  };

  const categories = ['All', ...Array.from(new Set(items.map((s) => s.category))).slice(0, 6)];

  const mapMarkers: MapMarkerItem[] = useMemo(
    () =>
      items.map((s) => ({
        id: s.id,
        name: s.name,
        category: s.category,
        address: s.address,
        locality: s.locality,
        city: s.city,
        latitude: s.latitude,
        longitude: s.longitude,
        distanceKm: s.distanceKm,
        businessType: s.merchantKind,
        verified: s.verified,
        href: s.href,
      })),
    [items]
  );

  return (
    <section id="nearby-discovery" className="py-12 bg-slate-50/70 border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-navy-900">
              Nearby Verified Shops &amp; Services (PostGIS + OpenStreetMap)
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Live radius search around {customerPos.label || city.split(',')[0]}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs font-semibold">
              {(['split', 'map', 'list'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setViewMode(m)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md cursor-pointer capitalize ${
                    viewMode === m ? 'bg-navy-900 text-white' : 'text-slate-600'
                  }`}
                >
                  {m === 'map' && <MapIcon className="w-3.5 h-3.5" />}
                  {m === 'list' && <ListIcon className="w-3.5 h-3.5" />}
                  {m === 'split' ? 'Split View' : m}
                </button>
              ))}
            </div>

            <Link
              href="/explore"
              className="inline-flex items-center gap-1 text-xs font-semibold text-navy-900 hover:text-brand-600 ml-2"
            >
              <span>Explore Directory</span>
              <ArrowRight className="w-3.5 h-3.5 text-brand-500" />
            </Link>
          </div>
        </div>

        {/* Location Controls + Radius & Kind Filter */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center gap-3">
          <PlacesAutocompleteInput
            value={placeInput}
            onChange={setPlaceInput}
            onSelect={handlePlaceSelect}
            placeholder="Enter address, area, or landmark to search nearby..."
            className="flex-1 min-w-[230px]"
          />
          <button
            type="button"
            onClick={handleDetectGps}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-navy-900 text-white text-xs font-bold hover:bg-navy-800 cursor-pointer"
          >
            <LocateFixed className="w-3.5 h-3.5 text-brand-400" />
            <span>Detect my location</span>
          </button>
          <select
            aria-label="Search radius"
            value={radiusKm}
            onChange={(e) => setRadiusKm(Number(e.target.value))}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-navy-900 bg-slate-50"
          >
            <option value={5}>Within 5 km</option>
            <option value={10}>Within 10 km</option>
            <option value={25}>Within 25 km</option>
            <option value={50}>Within 50 km</option>
          </select>
          <select
            aria-label="Listing type filter"
            value={kindFilter}
            onChange={(e) => setKindFilter(e.target.value as 'all' | 'retailer' | 'service_provider')}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-navy-900 bg-slate-50"
          >
            <option value="all">Retailers &amp; Services</option>
            <option value="retailer">Retailers Only</option>
            <option value="service_provider">Service Providers Only</option>
          </select>
        </div>

        {gpsStatus && <p className="text-xs font-medium text-emerald-700">{gpsStatus}</p>}

        {/* Category Filter Chips */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-brand-500 text-white'
                  : 'bg-white border border-slate-200 text-navy-800 hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className={`grid grid-cols-1 ${viewMode === 'split' ? 'lg:grid-cols-12' : ''} gap-6 items-start`}>
          {viewMode !== 'map' && (
            <div className={`${viewMode === 'split' ? 'lg:col-span-6' : ''} grid grid-cols-1 sm:grid-cols-2 gap-4`}>
              {items.length === 0 ? (
                <div className="sm:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 text-xs text-slate-600">
                  No verified registered shops or service providers found within {radiusKm} km of this location yet.
                </div>
              ) : (
                items.slice(0, 6).map((biz) => (
                  <div
                    key={biz.id}
                    className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-2xs hover:shadow-card transition-all flex flex-col justify-between space-y-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          biz.merchantKind === 'service_provider'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-brand-50 text-brand-700'
                        }`}>
                          {biz.merchantKind === 'service_provider' ? 'Service Partner' : 'Retailer'}
                        </span>
                        <span className="text-[11px] font-bold text-navy-900">{biz.distanceKm} km</span>
                      </div>
                      <h3 className="text-sm font-bold text-navy-900 truncate">{biz.name}</h3>
                      <div className="text-[11px] font-medium text-brand-600 truncate">{biz.category}</div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="truncate">{biz.address}, {biz.city}</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                        <ShieldCheck className="w-3 h-3" /> Verified
                      </span>
                      <div className="flex items-center gap-2">
                        <a
                          href={`https://www.openstreetmap.org/search?query=${biz.latitude},${biz.longitude}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-navy-900 hover:text-brand-600 inline-flex items-center gap-0.5"
                        >
                          <Navigation className="w-3 h-3 text-brand-500" /> Directions
                        </a>
                        <Link href={biz.href} className="font-semibold text-navy-900 hover:text-brand-600">
                          Visit &rarr;
                        </Link>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {viewMode !== 'list' && (
            <div className={viewMode === 'split' ? 'lg:col-span-6' : 'w-full'}>
              <GoogleMapsView
                mode="directory"
                markers={mapMarkers}
                customerPosition={customerPos}
                heightClass={viewMode === 'map' ? 'h-[420px]' : 'h-[360px]'}
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
