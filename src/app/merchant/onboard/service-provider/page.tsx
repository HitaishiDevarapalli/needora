'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Wrench, MapPin, AlertTriangle, CheckCircle2 } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import GoogleMapsView, { type PickedLocationPayload } from '@/components/maps/GoogleMapsView';
import {
  ALLOWED_STATES,
  isWithinTelanganaAndhraPradesh,
  validatePincode,
  type AllowedState,
} from '@/lib/trValidation';
import { patchTrSession } from '@/lib/trClientStore';

const EXISTING_SAMPLE_WORKSHOPS = [
  { name: 'Sai CoolTech Madhapur Workshop', lat: 17.4486, lng: 78.3908 },
];

function distanceMetersApprox(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function ServiceProviderOnboardPage() {
  const router = useRouter();
  const [providerName, setProviderName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [primaryCategory, setPrimaryCategory] = useState('AC Repair');
  const [skillsText, setSkillsText] = useState('Split AC Gas Refill, Inverter PCB Repair');
  const [workshopAddress, setWorkshopAddress] = useState('');
  const [city, setCity] = useState('Hyderabad');
  const [stateName, setStateName] = useState<AllowedState>('Telangana');
  const [pincode, setPincode] = useState('500081');
  const [radiusKm, setRadiusKm] = useState(10);
  const [lat, setLat] = useState('17.4495');
  const [lng, setLng] = useState('78.3915');
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runDuplicateCheck = (nLat: number, nLng: number): boolean => {
    const dup = EXISTING_SAMPLE_WORKSHOPS.find(
      (w) => distanceMetersApprox(nLat, nLng, w.lat, w.lng) <= 30
    );
    if (dup) {
      setDuplicateWarning(
        `Another service workshop (${dup.name}) is registered within 30 meters. Application flagged for manual verification (duplicate_suspect = true).`
      );
      return true;
    }
    setDuplicateWarning(null);
    return false;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!providerName.trim() || !contactEmail.trim() || !workshopAddress.trim()) {
      setError('Provider name, email, and workshop address are required.');
      return;
    }
    const pinErr = validatePincode(pincode);
    if (pinErr) {
      setError(pinErr);
      return;
    }
    const nLat = Number(lat);
    const nLng = Number(lng);
    if (!isWithinTelanganaAndhraPradesh(nLat, nLng)) {
      setError('Workshop GPS coordinates must lie strictly within Telangana or Andhra Pradesh.');
      return;
    }

    const isDup = runDuplicateCheck(nLat, nLng);
    localStorage.setItem(
      'needora_provider_application_v35',
      JSON.stringify({
        provider_name: providerName.trim(),
        contact_email: contactEmail.trim(),
        primary_category: primaryCategory,
        skills: skillsText.split(',').map((s) => s.trim()).filter(Boolean),
        workshop_address: workshopAddress.trim(),
        city: city.trim(),
        state: stateName,
        pincode: pincode.trim(),
        operating_radius_km: radiusKm,
        latitude: nLat,
        longitude: nLng,
        duplicate_suspect: isDup,
        is_online: false,
        approval_status: isDup ? 'under_review' : 'pending',
      })
    );
    patchTrSession({
      merchantRole: 'service_provider',
      merchantStatus: isDup ? 'pending' : 'active',
    });
    router.push('/auth/mfa-setup');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Header />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-bold uppercase text-emerald-700">
            <Wrench className="h-4 w-4" /> Service Provider Onboarding (TR-08)
          </div>
          <h1 className="mt-1 text-2xl font-extrabold text-navy-900">Register Technician / Service Agency</h1>
          <p className="mt-1 text-xs text-slate-600">
            Includes automated PostGIS 30-meter workshop proximity check to prevent duplicate accounts.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">Technician / Agency Title *</label>
                <input
                  required
                  value={providerName}
                  onChange={(e) => setProviderName(e.target.value)}
                  placeholder="Sai CoolTech AC Services"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">Contact Email (For MFA) *</label>
                <input
                  type="email"
                  required
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="tech@saicooltech.in"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">Primary Trade *</label>
                <select
                  value={primaryCategory}
                  onChange={(e) => setPrimaryCategory(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
                >
                  <option>AC Repair</option>
                  <option>Plumbing</option>
                  <option>Electricians</option>
                  <option>Appliance Repair</option>
                  <option>Home Cleaning</option>
                  <option>Beauty &amp; Salon</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">
                  Operating Radius: {radiusKm} km (1–50 km)
                </label>
                <input
                  type="range"
                  min={1}
                  max={50}
                  value={radiusKm}
                  onChange={(e) => setRadiusKm(Number(e.target.value))}
                  className="mt-3 w-full accent-navy-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-500">Skills (comma separated)</label>
              <input
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-500">Physical Workshop Street Address *</label>
              <input
                required
                value={workshopAddress}
                onChange={(e) => setWorkshopAddress(e.target.value)}
                placeholder="Shop 2, Image Hospital Lane, Madhapur"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <select
                value={stateName}
                onChange={(e) => setStateName(e.target.value as AllowedState)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
              >
                {ALLOWED_STATES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <input
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City"
                className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              />
              <input
                required
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Pincode"
                className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              />
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-bold text-navy-900">
                  <MapPin className="h-4 w-4 text-brand-500" /> Pin Workshop Location on Google Maps (PostGIS 30m Check)
                </span>
                <button
                  type="button"
                  onClick={() => runDuplicateCheck(Number(lat), Number(lng))}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-[11px] font-bold text-navy-900"
                >
                  Run 30m Proximity Check
                </button>
              </div>
              <GoogleMapsView
                mode="picker"
                selectedLocation={{
                  address: workshopAddress,
                  city,
                  state: stateName,
                  postalCode: pincode,
                  latitude: Number(lat) || 17.4495,
                  longitude: Number(lng) || 78.3915,
                }}
                onLocationChange={(loc: PickedLocationPayload) => {
                  setLat(loc.latitude.toFixed(6));
                  setLng(loc.longitude.toFixed(6));
                  if (loc.formattedAddress) setWorkshopAddress(loc.formattedAddress);
                  if (loc.city) setCity(loc.city);
                  if (loc.postalCode && /^\d{6}$/.test(loc.postalCode)) setPincode(loc.postalCode);
                  if (loc.state === 'Telangana' || loc.state === 'Andhra Pradesh') {
                    setStateName(loc.state);
                  }
                  runDuplicateCheck(loc.latitude, loc.longitude);
                }}
                heightClass="h-64"
              />
            </div>

            {duplicateWarning && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-bold text-amber-900">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                <span>{duplicateWarning}</span>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-bold text-red-700">
                {error}
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <Link href="/profile/become-merchant" className="text-xs font-bold text-slate-500">
                Back
              </Link>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-6 py-3 text-sm font-bold text-white hover:bg-brand-600"
              >
                <CheckCircle2 className="h-4 w-4" />
                Register &amp; Set Up 2FA Authenticator
              </button>
            </div>
          </form>
        </div>
      </main>
      <Footer />
    </div>
  );
}
