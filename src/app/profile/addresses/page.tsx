'use client';

import React, { useState } from 'react';
import { MapPin, Plus, CheckCircle2, Trash2, AlertCircle } from 'lucide-react';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';
import {
  ALLOWED_STATES,
  isWithinTelanganaAndhraPradesh,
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
  latitude: number;
  longitude: number;
  is_default: boolean;
}

export default function ProfileAddressesPage() {
  const [addresses, setAddresses] = useState<AddressItem[]>([
    {
      id: 'addr-1',
      label: 'Home',
      address_line: 'Flat 402, Sri Sai Towers',
      locality: 'Benz Circle',
      city: 'Vijayawada',
      state: 'Andhra Pradesh',
      pincode: '520010',
      latitude: 16.4971,
      longitude: 80.6548,
      is_default: true,
    },
    {
      id: 'addr-2',
      label: 'Work',
      address_line: 'Plot 18, Madhapur Main Rd',
      locality: 'Madhapur',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500081',
      latitude: 17.4486,
      longitude: 78.3908,
      is_default: false,
    },
  ]);

  const [label, setLabel] = useState<'Home' | 'Work' | 'Other'>('Home');
  const [addressLine, setAddressLine] = useState('');
  const [locality, setLocality] = useState('');
  const [city, setCity] = useState('Vijayawada');
  const [stateName, setStateName] = useState<AllowedState>('Andhra Pradesh');
  const [pincode, setPincode] = useState('520010');
  const [lat, setLat] = useState('16.5062');
  const [lng, setLng] = useState('80.6480');
  const [error, setError] = useState<string | null>(null);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const pinErr = validatePincode(pincode);
    if (pinErr) {
      setError(pinErr);
      return;
    }
    const nLat = Number(lat);
    const nLng = Number(lng);
    if (!isWithinTelanganaAndhraPradesh(nLat, nLng)) {
      setError('Location coordinates must be inside Telangana or Andhra Pradesh bounds (lat 12.6–19.95, lng 76.7–84.85).');
      return;
    }
    if (!addressLine.trim() || !locality.trim() || !city.trim()) {
      setError('Please complete street address, locality, and city.');
      return;
    }

    setAddresses((prev) => [
      ...prev,
      {
        id: `addr-${Date.now()}`,
        label,
        address_line: addressLine.trim(),
        locality: locality.trim(),
        city: city.trim(),
        state: stateName,
        pincode: pincode.trim(),
        latitude: nLat,
        longitude: nLng,
        is_default: false,
      },
    ]);
    setAddressLine('');
    setLocality('');
  };

  const setDefault = (id: string) => {
    setAddresses((prev) => prev.map((a) => ({ ...a, is_default: a.id === id })));
  };

  const remove = (id: string) => {
    const target = addresses.find((a) => a.id === id);
    if (target?.is_default && addresses.length > 1) {
      setError('Please set another address as default before deleting the primary address.');
      return;
    }
    setAddresses((prev) => prev.filter((a) => a.id !== id));
  };

  return (
    <ProfileSubpageShell
      title="Saved Service & Pickup Addresses"
      subtitle="Telangana & Andhra Pradesh PostGIS-validated locations (coordinates geography Point, 4326)."
    >
      <div className="space-y-3 mb-8">
        {addresses.map((a) => (
          <div
            key={a.id}
            className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
              a.is_default ? 'border-navy-900 bg-slate-50' : 'border-slate-200 bg-white'
            }`}
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded bg-navy-900 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                  {a.label}
                </span>
                {a.is_default && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Default Pin
                  </span>
                )}
              </div>
              <p className="mt-1 font-bold text-navy-900">{a.address_line}</p>
              <p className="text-xs text-slate-600">
                {a.locality}, {a.city}, {a.state} — {a.pincode} ({a.latitude.toFixed(4)}, {a.longitude.toFixed(4)})
              </p>
            </div>
            <div className="flex items-center gap-2">
              {!a.is_default && (
                <button
                  type="button"
                  onClick={() => setDefault(a.id)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-navy-900 hover:bg-slate-100"
                >
                  Set Default
                </button>
              )}
              <button
                type="button"
                onClick={() => remove(a.id)}
                className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={handleAdd} className="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-4">
        <h3 className="flex items-center gap-2 text-sm font-extrabold text-navy-900">
          <Plus className="h-4 w-4 text-brand-500" /> Add New TS / AP Address
        </h3>
        <div className="grid gap-3 sm:grid-cols-3">
          <select
            value={label}
            onChange={(e) => setLabel(e.target.value as 'Home' | 'Work' | 'Other')}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="Home">Home</option>
            <option value="Work">Work</option>
            <option value="Other">Other</option>
          </select>
          <select
            value={stateName}
            onChange={(e) => setStateName(e.target.value as AllowedState)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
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
            value={pincode}
            onChange={(e) => setPincode(e.target.value)}
            placeholder="Pincode (e.g. 520010)"
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            value={addressLine}
            onChange={(e) => setAddressLine(e.target.value)}
            placeholder="House / Flat / Street Address"
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={locality}
            onChange={(e) => setLocality(e.target.value)}
            placeholder="Locality (e.g. Hanamkonda / Benz Circle)"
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="City"
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={lat}
              onChange={(e) => setLat(e.target.value)}
              placeholder="Latitude"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={lng}
              onChange={(e) => setLng(e.target.value)}
              placeholder="Longitude"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>
        </div>
        {error && (
          <p className="flex items-center gap-1.5 text-xs font-bold text-red-600">
            <AlertCircle className="h-4 w-4" /> {error}
          </p>
        )}
        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-navy-800"
        >
          <MapPin className="h-4 w-4" /> Save Verified TS/AP Pin
        </button>
      </form>
    </ProfileSubpageShell>
  );
}
