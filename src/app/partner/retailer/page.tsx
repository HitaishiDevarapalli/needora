'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import MediaUpload from '@/components/MediaUpload';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import GoogleMapsView from '@/components/maps/GoogleMapsView';
import PartnerApplicationPopup, { ApplicationStatusTimeline } from '@/components/PartnerApplicationPopup';
import { navigateBackSafely } from '@/lib/navigation';
import {
  Store,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowLeft,
  Compass,
  MapPin,
} from 'lucide-react';
import { SHOP_CATEGORIES } from '@/data/futuristicCatalog';
import type { UnifiedUserSession } from '@/lib/rbac';
import { getClientAuthSession } from '@/lib/auth/clientSessionCache';
import { getStoredAutofill, saveAutofillDetails } from '@/lib/autofill';

const DRAFT_KEY = 'needora_retailer_apply_draft';

export default function BecomeRetailerPartnerPage() {
  const router = useRouter();
  const [session, setSession] = useState<UnifiedUserSession | null>(null);
  const [loadingSession, setLoadingSession] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [detectingLoc, setDetectingLoc] = useState(false);
  const [locNotice, setLocNotice] = useState<string | null>(null);
  const [existingStatus, setExistingStatus] = useState<string | null>(null);
  const [result, setResult] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [popupOpen, setPopupOpen] = useState(false);

  const [form, setForm] = useState({
    businessName: '',
    ownerName: '',
    phone: '',
    email: '',
    categoryName: SHOP_CATEGORIES[0].name,
    otherCategory: '',
    description: '',
    address: '',
    locality: 'Nidamanuru',
    city: 'Nidamanuru',
    state: 'Andhra Pradesh' as const,
    pincode: '521104',
    latitude: null as number | null,
    longitude: null as number | null,
    imageUrl: '',
    kycDocType: 'Shop & Establishment License / GSTIN',
    kycDocUrl: '',
    gstin: '',
  });

  useEffect(() => {
    const cached = getStoredAutofill();
    if (cached.name || cached.email || cached.phone || cached.address) {
      setForm((prev) => ({
        ...prev,
        ownerName: prev.ownerName || cached.name || '',
        email: prev.email || cached.email || '',
        phone: prev.phone || cached.phone || '',
        address: prev.address || cached.address || '',
        locality: prev.locality || cached.locality || '',
        city: cached.city || prev.city,
        pincode: prev.pincode || cached.pincode || '',
        latitude: prev.latitude ?? cached.latitude ?? null,
        longitude: prev.longitude ?? cached.longitude ?? null,
      }));
    }

    Promise.all([
      getClientAuthSession(),
      fetch('/api/partners/profile?kind=retailer', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    ])
      .then(([sJson, pJson]) => {
        const uid = sJson?.authenticated && sJson?.session?.userId ? String(sJson.session.userId) : '';
        try {
          const savedDraft = sessionStorage.getItem(DRAFT_KEY);
          if (savedDraft) {
            const parsed = JSON.parse(savedDraft);
            if (parsed.kycDocUrl && (!uid || !String(parsed.kycDocUrl).startsWith(uid + '/'))) {
              delete parsed.kycDocUrl;
            }
            setForm((prev) => ({ ...prev, ...parsed }));
          }
        } catch {
          // Ignore draft parse errors
        }
        if (sJson?.authenticated && sJson?.session) {
          setSession(sJson.session);
          setForm((prev) => ({
            ...prev,
            ownerName: prev.ownerName || sJson.session?.name || '',
            email: prev.email || sJson.session?.email || '',
            phone: prev.phone || sJson.session?.phone || '',
          }));
          saveAutofillDetails({
            name: sJson.session.name || undefined,
            email: sJson.session.email || undefined,
            phone: sJson.session.phone || undefined,
          });
        }
        const row = pJson?.profile;
        if (row) {
          setExistingStatus(row.kyc_status || 'pending');
          setForm((prev) => ({
            ...prev,
            businessName: row.business_name || prev.businessName,
            ownerName: row.legal_name || prev.ownerName,
            phone: row.contact_phone || prev.phone,
            email: row.contact_email || prev.email,
            categoryName: row.primary_category || prev.categoryName,
            description: row.description || prev.description,
            address: row.address_line || prev.address,
            locality: row.locality || prev.locality,
            city: row.city || prev.city,
            state: row.state === 'Andhra Pradesh' ? 'Andhra Pradesh' : 'Andhra Pradesh',
            pincode: row.pincode || prev.pincode,
            imageUrl: row.logo_url || prev.imageUrl,
            kycDocType: row.trade_license_number || prev.kycDocType,
            kycDocUrl: row.kyc_document_path && uid && String(row.kyc_document_path).startsWith(uid + '/')
              ? row.kyc_document_path
              : prev.kycDocUrl,
            gstin: row.gstin || prev.gstin,
          }));
          saveAutofillDetails({
            name: row.legal_name || undefined,
            phone: row.contact_phone || undefined,
            email: row.contact_email || undefined,
            address: row.address_line || undefined,
            locality: row.locality || undefined,
            city: row.city || undefined,
            pincode: row.pincode || undefined,
          });
        }
      })
      .finally(() => setLoadingSession(false));
  }, []);

  useEffect(() => {
    try {
      const { kycDocUrl: _omitKyc, ...safeDraft } = form;
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(safeDraft));
    } catch {
      // Ignore storage quota issues
    }
  }, [form]);

  const handleAutoDetect = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setResult({ type: 'error', text: 'Automatic GPS detection is not supported in this browser.' });
      return;
    }
    setDetectingLoc(true);
    setLocNotice(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setForm((prev) => ({ ...prev, latitude: lat, longitude: lng }));
        try {
          const res = await fetch(`/api/maps/geocode?lat=${lat}&lng=${lng}`, { cache: 'no-store' });
          const json = await res.json();
          const hit = json.results?.[0];
          if (hit) {
            setForm((prev) => ({
              ...prev,
              address: hit.formattedAddress || prev.address,
              locality: hit.locality || prev.locality,
              city: hit.city || prev.city,
              state: String(hit.state || '').includes('Telangana') ? 'Andhra Pradesh' : 'Andhra Pradesh',
              pincode:
                hit.postalCode && /^[1-9][0-9]{5}$/.test(hit.postalCode) ? hit.postalCode : prev.pincode,
              latitude: lat,
              longitude: lng,
            }));
            setLocNotice(`Location automatically detected: ${hit.city || 'GPS Pin'}`);
          } else {
            setLocNotice('Location automatically detected from your device.');
          }
        } catch {
          setLocNotice('Location automatically detected from your device.');
        } finally {
          setDetectingLoc(false);
        }
      },
      () => {
        setDetectingLoc(false);
        setLocNotice('Could not read device GPS. City & address fields remain ready to save.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setResult(null);

    let lat = form.latitude;
    let lng = form.longitude;
    if (lat == null || lng == null) {
      try {
        const q = encodeURIComponent(`${form.address}, ${form.city}, ${form.state} ${form.pincode}`);
        const gRes = await fetch(`/api/maps/geocode?address=${q}`, { cache: 'no-store' });
        const gJson = await gRes.json();
        const hit = gJson.results?.[0];
        if (hit) {
          lat = hit.latitude ?? null;
          lng = hit.longitude ?? null;
        }
      } catch {
        // Server automatically resolves TS/AP city center when coords are null
      }
    }

    try {
      const res = await fetch('/api/partners/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'retailer',
          ...form,
          categoryName:
            form.categoryName === 'Other' && form.otherCategory.trim()
              ? form.otherCategory.trim()
              : form.categoryName,
          latitude: lat,
          longitude: lng,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setResult({ type: 'error', text: json.error || 'Failed to submit application.' });
      } else {
        saveAutofillDetails({
          name: form.ownerName,
          phone: form.phone,
          email: form.email,
          address: form.address,
          locality: form.locality,
          city: form.city,
          pincode: form.pincode,
          latitude: lat,
          longitude: lng,
        });
        setExistingStatus('pending');
        setResult({ type: 'success', text: json.message });
        setPopupOpen(true);
        window.dispatchEvent(new Event('needora_storage_update'));
      }
    } catch {
      setResult({ type: 'error', text: 'Network error submitting retailer application.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="premium-site min-h-screen flex flex-col bg-[#F5F8FC] text-[#142C50]">
      <Header />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 text-xs font-semibold">
            <button
              type="button"
              onClick={() => navigateBackSafely(router, '/profile/become-merchant')}
              className="inline-flex items-center gap-1.5 text-[#0B1830] hover:text-[#2563EB] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
            <span className="text-[#64748B]/50" aria-hidden="true">·</span>
            <Link href="/" className="text-[#64748B] hover:text-[#0B1830] transition-colors">
              Home
            </Link>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F5F8FC] text-[#0B1830] text-xs font-bold">
            <ShieldCheck className="w-3.5 h-3.5 text-[#2563EB]" /> Retailer KYC Verification
          </span>
        </div>

        <div className="bg-white rounded-2xl border border-[#CBD5E1] p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#CBD5E1]">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#F5F8FC] text-[#0B1830] flex items-center justify-center shrink-0">
                <Store className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-[#142C50]">Become a Retailer Partner</h1>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Uses your existing Customer account. Admin verifies your KYC before publishing your shop &amp; unlocking the Retailer Dashboard.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#F5F8FC] border border-[#CBD5E1] px-3 py-1 text-[11px] font-bold uppercase text-[#0B1830]">
                Status: {existingStatus || 'Drafted'}
              </span>
              {existingStatus && (
                <Link
                  href="/merchant/pending-kyc"
                  className="rounded-full bg-[#0B1830] px-3 py-1 text-[11px] font-bold text-white hover:bg-[#2563EB] transition-colors"
                >
                  Track Application &rarr;
                </Link>
              )}
            </div>
          </div>

          {existingStatus && (
            <ApplicationStatusTimeline status={existingStatus} />
          )}

          {/* Clear 3-step guide so next steps are obvious */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl bg-[#F5F8FC] border border-[#0B1830]/12 p-4 text-xs">
            <div className="flex items-start gap-2.5">
              <span className="w-6 h-6 rounded-full bg-[#0B1830] text-white text-[11px] font-bold flex items-center justify-center shrink-0">1</span>
              <div>
                <p className="font-bold text-[#334155]">Fill store &amp; KYC details</p>
                <p className="text-[#64748B] mt-0.5">Use the same Needora email — it works for both Retailer &amp; Service Partner.</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="w-6 h-6 rounded-full bg-[#2563EB] text-white text-[11px] font-bold flex items-center justify-center shrink-0">2</span>
              <div>
                <p className="font-bold text-[#334155]">Admin reviews KYC</p>
                <p className="text-[#64748B] mt-0.5">You’ll see a Pending Approval screen while we verify your store.</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="w-6 h-6 rounded-full bg-[#0B1830]/15 text-[#0B1830] text-[11px] font-bold flex items-center justify-center shrink-0">3</span>
              <div>
                <p className="font-bold text-[#334155]">Manage products in 1 dashboard</p>
                <p className="text-[#64748B] mt-0.5">Add unlimited products, orders, reels &amp; offline customers once approved.</p>
              </div>
            </div>
          </div>

          {!loadingSession && !session ? (
            <div className="p-6 rounded-xl bg-[#F5F8FC] border border-[#CBD5E1] text-center space-y-3">
              <p className="text-sm font-semibold text-[#142C50]">
                Sign in with your Customer account to apply as a Retailer Partner.
              </p>
              <Link href="/login?next=/partner/retailer" className="premium-button">
                Sign In to Continue
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5 text-xs">
              {result && (
                <div
                  className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 font-semibold ${
                    result.type === 'success'
                      ? 'bg-[#EAF3FF] border-[#EAF3FF] text-[#0D3076]'
                      : 'bg-[#EAF3FF] border-[#CCD8EF] text-[#2663DC]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {result.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{result.text}</span>
                  </div>
                  {result.type === 'success' && (
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href="/merchant/pending-kyc"
                        className="rounded-lg border border-[#0B1830]/25 bg-white px-3 py-1.5 text-[11px] font-bold text-[#0B1830] hover:bg-[#F5F8FC]"
                      >
                        Track Application &rarr;
                      </Link>
                      <Link
                        href="/retailer"
                        className="rounded-lg bg-[#0B1830] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#0B1830]"
                      >
                        Open Retailer Dashboard &rarr;
                      </Link>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-[#142C50] mb-1">
                    Business / Shop Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.businessName}
                    onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                    placeholder="e.g. Sri Sai Digital Electronics"
                    className="w-full px-3 py-2.5 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] focus:outline-none focus:border-[#0B1830]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#142C50] mb-1">Owner Name *</label>
                  <input
                    type="text"
                    required
                    value={form.ownerName}
                    onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] focus:outline-none focus:border-[#0B1830]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#142C50] mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    inputMode="tel"
                    required
                    minLength={10}
                    maxLength={16}
                    pattern="[\+\d\s\-()]{10,16}"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/[^\d+\s\-()]/g, '') })}
                    placeholder="9876543210"
                    className="w-full px-3 py-2.5 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] focus:outline-none focus:border-[#0B1830]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#142C50] mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] focus:outline-none focus:border-[#0B1830]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#142C50] mb-1">Business Category *</label>
                  <select
                    value={form.categoryName}
                    onChange={(e) => setForm({ ...form, categoryName: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#CBD5E1] bg-white focus:outline-none focus:border-[#0B1830]"
                  >
                    {SHOP_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                    <option value="Other">Other (specify)</option>
                  </select>
                  {form.categoryName === 'Other' && (
                    <input
                      type="text"
                      required
                      value={form.otherCategory}
                      onChange={(e) => setForm({ ...form, otherCategory: e.target.value })}
                      placeholder="Specify your store category (e.g. Organic Bakery, Pet Supplies)"
                      className="mt-2 w-full px-3 py-2.5 rounded-lg border border-[#2563EB]/45 bg-[#FFFFFF] text-xs focus:outline-none focus:border-[#0B1830]"
                    />
                  )}
                </div>
                <div>
                  <label className="block font-semibold text-[#142C50] mb-1">
                    Upload Shop / Storefront Photo (Optional)
                  </label>
                  <MediaUpload
                    purpose="image"
                    label="Choose Shop Image"
                    onUploaded={({ url }) => setForm((prev) => ({ ...prev, imageUrl: url }))}
                  />
                  {form.imageUrl && (
                    <div className="mt-2 flex items-center gap-3 rounded-lg border border-[#CBD5E1] bg-[#F5F8FC] p-2">
                      <img
                        src={form.imageUrl}
                        alt="Uploaded storefront"
                        className="h-11 w-11 rounded-md object-cover border border-[#CBD5E1]"
                      />
                      <span className="text-[11px] font-medium text-[#0D3076] flex-1 truncate">
                        Storefront photo uploaded
                      </span>
                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, imageUrl: '' }))}
                        className="text-[11px] font-semibold text-[#2663DC] hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#142C50] mb-1">
                  Business Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe your products, brands stocked, and customer service highlights..."
                  className="w-full px-3 py-2.5 rounded-lg border border-[#CBD5E1] bg-[#FFFFFF] focus:outline-none focus:border-[#0B1830]"
                />
              </div>

              {/* Clean Shop Address with Automatic Location Detection (No Manual Lat/Lng or Failing Map) */}
              <div className="p-4 rounded-xl bg-[#F5F8FC] border border-[#CBD5E1] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold text-[#142C50] flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#2563EB]" /> Shop Address &amp; Automatic Location
                  </div>
                  <button
                    type="button"
                    onClick={handleAutoDetect}
                    disabled={detectingLoc}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B1830] hover:bg-[#F5F8FC] cursor-pointer disabled:opacity-50"
                  >
                    {detectingLoc ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Compass className="w-3.5 h-3.5 text-[#2563EB]" />
                    )}
                    <span>{detectingLoc ? 'Detecting location…' : 'Auto-Detect Shop Location'}</span>
                  </button>
                </div>

                {locNotice && (
                  <p className="rounded-lg bg-[#EAF3FF] border border-[#EAF3FF] px-3 py-2 text-[11px] font-semibold text-[#0D3076]">
                    {locNotice}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Shop Address *"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="sm:col-span-2 px-3 py-2.5 rounded-lg border border-[#CBD5E1] bg-white"
                  />
                  <input
                    type="text"
                    required
                    placeholder="City *"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="px-3 py-2.5 rounded-lg border border-[#CBD5E1] bg-white"
                  />
                  <input
                    type="text"
                    required
                    inputMode="numeric"
                    maxLength={6}
                    pattern="[1-9][0-9]{5}"
                    placeholder="6-Digit Pincode *"
                    value={form.pincode}
                    onChange={(e) =>
                      setForm({ ...form, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })
                    }
                    className="px-3 py-2.5 rounded-lg border border-[#CBD5E1] bg-white"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Locality / Area (optional)"
                    value={form.locality}
                    onChange={(e) => setForm({ ...form, locality: e.target.value })}
                    className="px-3 py-2.5 rounded-lg border border-[#CBD5E1] bg-white"
                  />
                  <select
                    value={form.state}
                    onChange={(e) =>
                      setForm({ ...form, state: e.target.value as 'Andhra Pradesh' })
                    }
                    className="px-3 py-2.5 rounded-lg border border-[#CBD5E1] bg-white"
                  >
                    <option value="Andhra Pradesh">Andhra Pradesh (Nidamanuru · Vijayawada · Ramavarapadu)</option>
                  </select>
                </div>

                <GoogleMapsView
                  mode="picker"
                  heightClass="h-56"
                  selectedLocation={{
                    address: form.address || form.locality,
                    city: form.city,
                    latitude: form.latitude,
                    longitude: form.longitude,
                  }}
                  onLocationChange={(loc) => {
                    setForm((prev) => ({
                      ...prev,
                      address: loc.address || prev.address,
                      locality: loc.locality || prev.locality,
                      city: loc.city || prev.city,
                      state: String(loc.state || '').includes('Telangana') ? 'Andhra Pradesh' : 'Andhra Pradesh',
                      pincode: loc.postalCode && /^[1-9][0-9]{5}$/.test(loc.postalCode) ? loc.postalCode : prev.pincode,
                      latitude: loc.latitude,
                      longitude: loc.longitude,
                    }));
                    setLocNotice(`Map pin selected: ${loc.city || loc.locality || 'Coordinates attached'}`);
                  }}
                />
              </div>

              {/* Separate Retailer KYC Section */}
              <div className="p-4 rounded-xl bg-[#F5F8FC]/70 border border-[#CBD5E1] space-y-3">
                <div className="font-bold text-[#142C50]">KYC Verification Documents *</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
                  <select
                    value={form.kycDocType}
                    onChange={(e) => setForm({ ...form, kycDocType: e.target.value })}
                    className="px-3 py-2.5 rounded-lg border border-[#CBD5E1] bg-white"
                  >
                    <option>Shop &amp; Establishment License / GSTIN</option>
                    <option>Udyam MSME Registration</option>
                    <option>Trade License</option>
                    <option>Owner PAN / Aadhaar Business Proof</option>
                  </select>
                  <input
                    type="text"
                    placeholder="GSTIN (Optional)"
                    value={form.gstin}
                    onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
                    className="px-3 py-2.5 rounded-lg border border-[#CBD5E1] bg-white uppercase"
                  />
                  <div>
                    <MediaUpload
                      purpose="kyc"
                      label="Upload KYC Document (PDF/Image) *"
                      onUploaded={({ storageKey }) =>
                        setForm((prev) => ({ ...prev, kycDocUrl: storageKey }))
                      }
                      onCleared={() => setForm((prev) => ({ ...prev, kycDocUrl: '' }))}
                    />
                    {form.kycDocUrl ? (
                      <p className="mt-1 text-xs font-semibold text-[#0D3076]">
                        KYC document attached for admin review.
                      </p>
                    ) : (
                      <p className="mt-1 text-[11px] text-[#2663DC]">
                        Required: Upload license, GSTIN, or owner ID proof.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || !form.kycDocUrl}
                className="premium-button w-full cursor-pointer disabled:opacity-50"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Submit Retailer Partner Application &amp; KYC</span>
              </button>
            </form>
          )}
        </div>
      </main>
      <PartnerApplicationPopup
        open={popupOpen}
        onClose={() => setPopupOpen(false)}
        partnerKind="retailer"
        businessName={form.businessName}
        status={existingStatus || 'pending'}
        message={result?.text || 'Your retailer application & KYC document are queued for admin verification.'}
      />
      <Footer />
    </div>
  );
}
