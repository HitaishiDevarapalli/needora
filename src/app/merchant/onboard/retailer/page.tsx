'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Store, MapPin, Upload, AlertCircle, ShieldCheck } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import GoogleMapsView, { type PickedLocationPayload } from '@/components/maps/GoogleMapsView';
import {
  ALLOWED_STATES,
  isWithinTelanganaAndhraPradesh,
  validateGstin,
  validatePincode,
  type AllowedState,
} from '@/lib/trValidation';
import { patchTrSession } from '@/lib/trClientStore';

export default function RetailerOnboardPage() {
  const router = useRouter();
  const [businessName, setBusinessName] = useState('');
  const [legalName, setLegalName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [primaryCategory, setPrimaryCategory] = useState('Electronics & Appliances');
  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState('Vijayawada');
  const [stateName, setStateName] = useState<AllowedState>('Andhra Pradesh');
  const [pincode, setPincode] = useState('520010');
  const [gstin, setGstin] = useState('');
  const [tradeLicense, setTradeLicense] = useState('');
  const [lat, setLat] = useState('16.4971');
  const [lng, setLng] = useState('80.6548');
  const [kycFileName, setKycFileName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('Storefront photo / KYC file must be 5 MB or smaller.');
      return;
    }
    setError(null);
    setKycFileName(file.name);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!businessName.trim() || !contactEmail.trim() || !addressLine.trim() || !tradeLicense.trim()) {
      setError('Please fill all required store details including Trade License number.');
      return;
    }
    const pinErr = validatePincode(pincode);
    if (pinErr) {
      setError(pinErr);
      return;
    }
    const gstErr = validateGstin(gstin, Boolean(gstin.trim()));
    if (gstErr) {
      setError(gstErr);
      return;
    }
    const nLat = Number(lat);
    const nLng = Number(lng);
    if (!isWithinTelanganaAndhraPradesh(nLat, nLng)) {
      setError('Latitude and Longitude must fall inside Telangana or Andhra Pradesh.');
      return;
    }
    if (!kycFileName) {
      setError('Please upload a storefront photo or GST/Trade License KYC document (JPEG/PNG/PDF, max 5MB).');
      return;
    }

    setSubmitting(true);
    localStorage.setItem(
      'needora_retailer_application_v35',
      JSON.stringify({
        business_name: businessName.trim(),
        legal_name: legalName.trim() || businessName.trim(),
        contact_email: contactEmail.trim(),
        primary_category: primaryCategory,
        address_line: addressLine.trim(),
        city: city.trim(),
        state: stateName,
        pincode: pincode.trim(),
        gstin: gstin.trim().toUpperCase(),
        trade_license_number: tradeLicense.trim(),
        latitude: nLat,
        longitude: nLng,
        kyc_document_path: `verification-docs/${kycFileName}`,
        kyc_status: 'pending',
      })
    );
    patchTrSession({ merchantRole: 'retailer', merchantStatus: 'pending' });
    router.push('/merchant/pending-kyc');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Header />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-bold uppercase text-brand-600">
            <Store className="h-4 w-4" /> Retailer Partner Registration (TR-07)
          </div>
          <h1 className="mt-1 text-2xl font-extrabold text-navy-900">Register Your Physical Storefront</h1>
          <p className="mt-1 text-xs text-slate-600">
            Verified retailers across Telangana &amp; Andhra Pradesh go live after Admin KYC verification.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">Business Trade Name *</label>
                <input
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Vijay Digitals"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">Legal Entity Name</label>
                <input
                  value={legalName}
                  onChange={(e) => setLegalName(e.target.value)}
                  placeholder="Vijay Electronics Pvt Ltd"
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
                  placeholder="owner@vijaydigitals.in"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">Primary Category *</label>
                <select
                  value={primaryCategory}
                  onChange={(e) => setPrimaryCategory(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
                >
                  <option>Electronics &amp; Appliances</option>
                  <option>Pharmacy &amp; Wellness</option>
                  <option>Grocery &amp; Supermarkets</option>
                  <option>Home Decor &amp; Furniture</option>
                  <option>Fashion &amp; Footwear</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-500">Store Street Address *</label>
              <input
                required
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                placeholder="Shop 4, MG Road, Benz Circle"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">State *</label>
                <select
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value as AllowedState)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
                >
                  {ALLOWED_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">City *</label>
                <input
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">6-Digit Pincode *</label>
                <input
                  required
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">GSTIN (15 chars, Optional)</label>
                <input
                  maxLength={15}
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value.toUpperCase())}
                  placeholder="37AABCU9603R1ZM"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">Municipal Trade License *</label>
                <input
                  required
                  value={tradeLicense}
                  onChange={(e) => setTradeLicense(e.target.value)}
                  placeholder="VMC-TL-2026-88412"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <p className="flex items-center gap-1.5 text-xs font-bold text-navy-900">
                <MapPin className="h-4 w-4 text-brand-500" /> Pin Exact Store Location on Google Maps (TS &amp; AP)
              </p>
              <GoogleMapsView
                mode="picker"
                selectedLocation={{
                  address: addressLine,
                  city,
                  state: stateName,
                  postalCode: pincode,
                  latitude: Number(lat) || 16.4971,
                  longitude: Number(lng) || 80.6548,
                }}
                onLocationChange={(loc: PickedLocationPayload) => {
                  setLat(loc.latitude.toFixed(6));
                  setLng(loc.longitude.toFixed(6));
                  if (loc.formattedAddress) setAddressLine(loc.formattedAddress);
                  if (loc.city) setCity(loc.city);
                  if (loc.postalCode && /^\d{6}$/.test(loc.postalCode)) setPincode(loc.postalCode);
                  if (loc.state === 'Telangana' || loc.state === 'Andhra Pradesh') {
                    setStateName(loc.state);
                  }
                }}
                heightClass="h-64"
              />
            </div>

            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center">
              <Upload className="mx-auto h-6 w-6 text-brand-500" />
              <p className="mt-2 text-xs font-bold text-navy-900">
                Upload Storefront Photo / KYC Certificate (verification-docs bucket, max 5MB)
              </p>
              <input
                type="file"
                accept="image/jpeg,image/png,application/pdf"
                onChange={handleFile}
                className="mt-3 text-xs text-slate-600"
              />
              {kycFileName && (
                <p className="mt-2 text-xs font-bold text-emerald-700">Attached: {kycFileName}</p>
              )}
            </div>

            {error && (
              <p className="flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" /> {error}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <Link href="/profile/become-merchant" className="text-xs font-bold text-slate-500 hover:text-navy-900">
                Cancel
              </Link>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-6 py-3 text-sm font-bold text-white hover:bg-navy-800"
              >
                <ShieldCheck className="h-4 w-4" />
                Submit Store for Admin KYC Review
              </button>
            </div>
          </form>
        </div>
      </main>
      <Footer />
    </div>
  );
}
