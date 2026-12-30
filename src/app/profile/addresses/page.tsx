'use client';

import React, { useEffect, useState } from 'react';
import { MapPin, Plus, CheckCircle2, Trash2, AlertCircle, Compass, Loader2 } from 'lucide-react';
import { useAccountRecords } from '@/hooks/useAccountRecords';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';
import GoogleMapsView from '@/components/maps/GoogleMapsView';
import { saveAutofillDetails } from '@/lib/autofill';
import {
  ALLOWED_STATES,
  validatePincode,
  type AllowedState,
} from '@/lib/trValidation';

interface AddressItem {
  id: string;
  label: 'Home' | 'Work' | 'Other';
  address_line: string;
  locality: string;
  city: string;
  state: AllowedState;
  pincode: string;
  latitude: number | null;
  longitude: number | null;
  is_default: boolean;
}

const DRAFT_KEY = 'needora_address_form_draft';

export default function ProfileAddressesPage() {
  const { records: addresses, error: loadError, loading, mutate } = useAccountRecords<AddressItem>('addresses');

  const [editingId, setEditingId] = useState<string | undefined>();
  const [editingDefault, setEditingDefault] = useState(false);
  const [label, setLabel] = useState<'Home' | 'Work' | 'Other'>('Home');
  const [addressLine, setAddressLine] = useState('');
  const [locality, setLocality] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState<AllowedState>('Andhra Pradesh');
  const [pincode, setPincode] = useState('');
  const [coords, setCoords] = useState<{ latitude: number | null; longitude: number | null }>({
    latitude: null,
    longitude: null,
  });
  const [detecting, setDetecting] = useState(false);
  const [detectMsg, setDetectMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (d.label) setLabel(d.label);
        if (d.addressLine) setAddressLine(d.addressLine);
        if (d.locality) setLocality(d.locality);
        if (d.city) setCity(d.city);
        if (d.stateName) setStateName(d.stateName);
        if (d.pincode) setPincode(d.pincode);
      }
    } catch {
      // Ignore draft restore issues
    }
  }, []);

  useEffect(() => {
    if (editingId) return;
    try {
      sessionStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ label, addressLine, locality, city, stateName, pincode })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [editingId, label, addressLine, locality, city, stateName, pincode]);

  const handleAutoDetect = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setError('Automatic location detection is not supported in this browser.');
      return;
    }
    setDetecting(true);
    setError(null);
    setDetectMsg(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setCoords({ latitude: lat, longitude: lng });
        try {
          const res = await fetch(`/api/maps/geocode?lat=${lat}&lng=${lng}`, { cache: 'no-store' });
          const json = await res.json();
          const hit = json.results?.[0];
          if (hit) {
            if (hit.formattedAddress) setAddressLine(hit.formattedAddress);
            if (hit.locality) setLocality(hit.locality);
            if (hit.city) setCity(hit.city);
            if (hit.state) setStateName('Andhra Pradesh');
            if (hit.postalCode && /^[1-9][0-9]{5}$/.test(hit.postalCode)) setPincode(hit.postalCode);
            setDetectMsg(`Location auto-detected: ${hit.locality || hit.city || 'GPS Pin'}`);
          } else {
            setDetectMsg('GPS location detected. Complete street & city if needed.');
          }
        } catch {
          setDetectMsg('GPS location attached.');
        } finally {
          setDetecting(false);
        }
      },
      () => {
        setDetecting(false);
        setError('Could not read GPS location. Enter your address & city manually below.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const pinErr = validatePincode(pincode);
    if (pinErr) {
      setError(pinErr);
      return;
    }
    if (!addressLine.trim() || !locality.trim() || !city.trim()) {
      setError('Please enter street address, locality, and city.');
      return;
    }

    setSaving(true);
    let finalLat = coords.latitude;
    let finalLng = coords.longitude;

    // Auto-resolve coordinates cleanly in the background if user typed address manually
    if (finalLat == null || finalLng == null) {
      try {
        const q = encodeURIComponent(`${locality.trim()}, ${city.trim()}, ${stateName} ${pincode.trim()}`);
        const res = await fetch(`/api/maps/geocode?q=${q}`, { cache: 'no-store' });
        const json = await res.json();
        const hit = json.results?.[0];
        const hitLat = Number(hit?.latitude ?? hit?.lat);
        const hitLng = Number(hit?.longitude ?? hit?.lng);
        if (hit && Number.isFinite(hitLat) && Number.isFinite(hitLng) && hitLat !== 0 && hitLng !== 0) {
          finalLat = hitLat;
          finalLng = hitLng;
        }
      } catch {
        // Coordinates stay null safely when unavailable
      }
    }

    const saved = await mutate('POST', {
      id: editingId,
      label,
      addressLine: addressLine.trim(),
      locality: locality.trim(),
      city: city.trim(),
      state: stateName,
      pincode: pincode.trim(),
      latitude: finalLat,
      longitude: finalLng,
      isDefault: editingId ? editingDefault : addresses.length === 0,
    });
    setSaving(false);
    if (!saved) return;

    saveAutofillDetails({
      address: `${addressLine.trim()}, ${locality.trim()}, ${city.trim()} - ${pincode.trim()}`,
      locality: locality.trim(),
      city: city.trim(),
      pincode: pincode.trim(),
      latitude: finalLat,
      longitude: finalLng,
    });

    setEditingId(undefined);
    setEditingDefault(false);
    setAddressLine('');
    setLocality('');
    setCity('');
    setPincode('');
    setCoords({ latitude: null, longitude: null });
    setDetectMsg(null);
    try {
      sessionStorage.removeItem(DRAFT_KEY);
    } catch {
      // Ignore
    }
  };

  const setDefault = (id: string) => void mutate('PATCH', { id });
  const remove = (id: string) => {
    if (window.confirm('Remove this saved address? Existing order details will be retained.')) {
      void mutate('DELETE', { id });
    }
  };

  return (
    <ProfileSubpageShell
      error={error || loadError}
      loading={loading}
      title="Addresses"
      subtitle="Where shops deliver and service providers visit."
    >
      <div className="space-y-3 mb-8">
        {addresses.map((a) => (
          <div
            key={a.id}
            className={`rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
              a.is_default ? 'border-[#062B2A] bg-[#F5F8F6]' : 'border-[#BFD0CB] bg-white'
            }`}
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded bg-[#062B2A] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                  {a.label}
                </span>
                {a.is_default && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#062B2A]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#095A54]" /> Default Address
                  </span>
                )}
              </div>
              <p className="mt-1 font-bold text-[#0A3B39]">{a.address_line}</p>
              <p className="text-xs text-[#546C68]">
                {a.locality}, {a.city}, {a.state} — {a.pincode}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingId(a.id);
                  setEditingDefault(a.is_default);
                  setLabel(a.label);
                  setAddressLine(a.address_line);
                  setLocality(a.locality);
                  setCity(a.city);
                  setStateName(a.state);
                  setPincode(a.pincode);
                  setCoords({ latitude: a.latitude, longitude: a.longitude });
                }}
                className="rounded-lg border border-[#BFD0CB] bg-white px-3 py-1.5 text-xs font-semibold text-[#0A3B39] hover:bg-[#F5F8F6] cursor-pointer"
              >
                Edit
              </button>
              {!a.is_default && (
                <button
                  type="button"
                  onClick={() => setDefault(a.id)}
                  className="rounded-lg border border-[#BFD0CB] bg-white px-3 py-1.5 text-xs font-bold text-[#062B2A] hover:bg-[#F5F8F6] cursor-pointer"
                >
                  Set Default
                </button>
              )}
              <button
                type="button"
                onClick={() => remove(a.id)}
                className="rounded-lg p-2 text-[#546C68] hover:bg-[#E3F1EC] hover:text-[#2663DC] cursor-pointer"
                aria-label="Delete address"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={handleAdd} className="rounded-2xl border border-[#BFD0CB] bg-[#F5F8F6] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-bold text-[#0A3B39]">
            <Plus className="h-4 w-4 text-[#0B7268]" />{' '}
            {editingId ? 'Edit saved address' : 'Add New Neighbourhood Address'}
          </h3>
          <button
            type="button"
            onClick={handleAutoDetect}
            disabled={detecting}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#BFD0CB] bg-white px-3 py-1.5 text-xs font-semibold text-[#062B2A] hover:bg-[#F5F8F6] cursor-pointer disabled:opacity-50"
          >
            {detecting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Compass className="h-3.5 w-3.5 text-[#0B7268]" />}
            <span>{detecting ? 'Detecting location…' : 'Auto-Detect Location'}</span>
          </button>
        </div>

        {detectMsg && (
          <p className="rounded-lg bg-[#E3F1EC] border border-[#E3F1EC] px-3 py-2 text-xs font-semibold text-[#095A54]">
            {detectMsg}
          </p>
        )}

        <div className="grid gap-3 sm:grid-cols-3">
          <select
            aria-label="Type of address"
            value={label}
            onChange={(e) => setLabel(e.target.value as 'Home' | 'Work' | 'Other')}
            className="rounded-xl border border-[#BFD0CB] bg-white px-3 py-2.5 text-sm text-[#0A3B39]"
          >
            <option value="Home">Home</option>
            <option value="Work">Work</option>
            <option value="Other">Other</option>
          </select>
          <select
            aria-label="State"
            value={stateName}
            onChange={(e) => setStateName(e.target.value as AllowedState)}
            className="rounded-xl border border-[#BFD0CB] bg-white px-3 py-2.5 text-sm text-[#0A3B39]"
          >
            {ALLOWED_STATES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <input
            type="text"
            maxLength={6}
            inputMode="numeric"
            value={pincode}
            onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="Pincode (e.g. 520010)"
            className="rounded-xl border border-[#BFD0CB] bg-white px-3 py-2.5 text-sm text-[#0A3B39]"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <input
            type="text"
            value={addressLine}
            onChange={(e) => setAddressLine(e.target.value)}
            placeholder="House / Flat / Street Address *"
            className="sm:col-span-3 rounded-xl border border-[#BFD0CB] bg-white px-3 py-2.5 text-sm text-[#0A3B39]"
          />
          <input
            type="text"
            value={locality}
            onChange={(e) => setLocality(e.target.value)}
            placeholder="Locality (e.g. Benz Circle) *"
            className="sm:col-span-2 rounded-xl border border-[#BFD0CB] bg-white px-3 py-2.5 text-sm text-[#0A3B39]"
          />
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="City (e.g. Nidamanuru, Vijayawada, Ramavarapadu) *"
            className="rounded-xl border border-[#BFD0CB] bg-white px-3 py-2.5 text-sm text-[#0A3B39]"
          />
        </div>

        <GoogleMapsView
          mode="picker"
          heightClass="h-52"
          selectedLocation={{
            address: addressLine,
            city: city || 'Nidamanuru',
            latitude: coords.latitude,
            longitude: coords.longitude,
          }}
          onLocationChange={(loc) => {
            if (loc.address) setAddressLine(loc.address);
            if (loc.locality) setLocality(loc.locality);
            if (loc.city) setCity(loc.city);
            setStateName('Andhra Pradesh');
            if (loc.postalCode && /^[1-9][0-9]{5}$/.test(loc.postalCode)) setPincode(loc.postalCode);
            setCoords({ latitude: loc.latitude, longitude: loc.longitude });
            setDetectMsg(`Map pin selected: ${loc.locality || loc.city || 'Coordinates saved'}`);
          }}
        />

        {error && (
          <p className="flex items-center gap-1.5 text-xs font-bold text-[#2663DC]">
            <AlertCircle className="h-4 w-4" /> {error}
          </p>
        )}

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-[#062B2A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#062B2A] cursor-pointer disabled:opacity-50"
          >
            <MapPin className="h-4 w-4" />
            <span>{saving ? 'Saving Address…' : editingId ? 'Update Address' : 'Save Address'}</span>
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(undefined);
                setAddressLine('');
                setLocality('');
                setCity('');
                setPincode('');
              }}
              className="rounded-lg border border-[#BFD0CB] bg-white px-4 py-2.5 text-xs font-semibold text-[#0A3B39]"
            >
              Cancel Edit
            </button>
          )}
        </div>
      </form>
    </ProfileSubpageShell>
  );
}
