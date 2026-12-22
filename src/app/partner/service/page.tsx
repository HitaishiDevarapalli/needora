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
  Wrench,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowLeft,
  Compass,
  MapPin,
} from 'lucide-react';
import { SERVICE_CATEGORIES } from '@/data/futuristicCatalog';
import type { UnifiedUserSession } from '@/lib/rbac';
import { getClientAuthSession } from '@/lib/auth/clientSessionCache';
import { getStoredAutofill, saveAutofillDetails } from '@/lib/autofill';

const DRAFT_KEY = 'needora_service_apply_draft';

export default function BecomeServicePartnerPage() {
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
    providerName: '',
    contactPerson: '',
    phone: '',
    email: '',
    selectedCategory: SERVICE_CATEGORIES[0].name,
    selectedCategories: [SERVICE_CATEGORIES[0].name] as string[],
    otherCategory: '',
    skillsInput: '',
    description: '',
    locationsInput: 'Nidamanuru, Vijayawada, Ramavarapadu',
    city: 'Nidamanuru',
    state: 'Andhra Pradesh' as const,
    pincode: '521104',
    workingHours: '08:00 AM - 08:00 PM',
    latitude: null as number | null,
    longitude: null as number | null,
    profileImage: '',
    serviceImage: '',
    kycDocUrl: '',
  });

  useEffect(() => {
    const cached = getStoredAutofill();
    if (cached.name || cached.email || cached.phone || cached.city || cached.pincode) {
      setForm((prev) => ({
        ...prev,
        contactPerson: prev.contactPerson || cached.name || '',
        email: prev.email || cached.email || '',
        phone: prev.phone || cached.phone || '',
        locationsInput: prev.locationsInput || cached.locality || '',
        city: cached.city || prev.city,
        pincode: prev.pincode || cached.pincode || '',
        latitude: prev.latitude ?? cached.latitude ?? null,
        longitude: prev.longitude ?? cached.longitude ?? null,
      }));
    }

    Promise.all([
      getClientAuthSession(),
      fetch('/api/partners/profile?kind=provider', { cache: 'no-store' })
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
          // Ignore draft parse error
        }
        if (sJson?.authenticated && sJson?.session) {
          setSession(sJson.session);
          setForm((prev) => ({
            ...prev,
            contactPerson: prev.contactPerson || sJson.session?.name || '',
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
          setExistingStatus(row.approval_status || 'pending');
          setForm((prev) => ({
            ...prev,
            providerName: row.provider_name || prev.providerName,
            phone: row.contact_phone || prev.phone,
            email: row.contact_email || prev.email,
            selectedCategory: row.primary_category || prev.selectedCategory,
            skillsInput: Array.isArray(row.skills) ? row.skills.join(', ') : prev.skillsInput,
            description: row.description || prev.description,
            locationsInput: Array.isArray(row.service_localities)
              ? row.service_localities.join(', ')
              : prev.locationsInput,
            city: row.city || prev.city,
            state: row.state === 'Andhra Pradesh' ? 'Andhra Pradesh' : 'Andhra Pradesh',
            pincode: row.pincode || prev.pincode,
            workingHours: row.working_hours || prev.workingHours,
            profileImage: row.profile_image_url || prev.profileImage,
            kycDocUrl: row.kyc_document_path && uid && String(row.kyc_document_path).startsWith(uid + '/')
              ? row.kyc_document_path
              : prev.kycDocUrl,
          }));
          saveAutofillDetails({
            phone: row.contact_phone || undefined,
            email: row.contact_email || undefined,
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
      // Ignore storage error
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
              locationsInput: hit.locality || hit.formattedAddress || prev.locationsInput,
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
        setLocNotice('Could not read device GPS. City & localities below remain ready to save.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setResult(null);

    const skills = form.skillsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const serviceLocations = form.locationsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    let lat = form.latitude;
    let lng = form.longitude;
    if (lat == null || lng == null) {
      try {
        const q = encodeURIComponent(`${form.city}, ${form.state} ${form.pincode}`);
        const gRes = await fetch(`/api/maps/geocode?address=${q}`, { cache: 'no-store' });
        const gJson = await gRes.json();
        const hit = gJson.results?.[0];
        if (hit) {
          lat = hit.latitude ?? null;
          lng = hit.longitude ?? null;
        }
      } catch {
        // Handled server-side via city lookup
      }
    }

    try {
      const res = await fetch('/api/partners/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'service',
          providerName: form.providerName,
          contactPerson: form.contactPerson,
          phone: form.phone,
          email: form.email,
          serviceCategories: (() => {
            const base = form.selectedCategories.filter((c) => c !== 'Other');
            const custom = form.selectedCategories.includes('Other') ? form.otherCategory.trim() : '';
            const combined = custom ? [...base, custom] : base;
            return combined.length > 0 ? combined : [form.selectedCategory];
          })(),
          skills:
            skills.length > 0
              ? skills
              : form.selectedCategories.includes('Other') && form.otherCategory.trim()
                ? [form.otherCategory.trim()]
                : form.selectedCategories.length > 0
                  ? form.selectedCategories.filter((c) => c !== 'Other')
                  : [form.selectedCategory],
          description: form.description,
          serviceLocations: serviceLocations.length > 0 ? serviceLocations : [form.city],
          city: form.city,
          state: form.state,
          pincode: form.pincode,
          workingHours: form.workingHours,
          latitude: lat,
          longitude: lng,
          profileImage: form.profileImage,
          serviceImage: form.serviceImage,
          kycDocUrl: form.kycDocUrl,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setResult({ type: 'error', text: json.error || 'Submission failed.' });
      } else {
        saveAutofillDetails({
          name: form.contactPerson,
          phone: form.phone,
          email: form.email,
          locality: form.locationsInput.split(',')[0]?.trim() || undefined,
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
      setResult({ type: 'error', text: 'Network error submitting service application.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="premium-site min-h-screen flex flex-col bg-[#faf9f5] text-[#182b2a]">
      <Header />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 text-xs font-semibold">
            <button
              type="button"
              onClick={() => navigateBackSafely(router, '/profile/become-merchant')}
              className="inline-flex items-center gap-1.5 text-[#584632] hover:text-[#C8792C] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
            <span className="text-[#6E5A47]/50" aria-hidden="true">·</span>
            <Link href="/" className="text-[#6E5A47] hover:text-[#584632] transition-colors">
              Home
            </Link>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF3E3] text-[#584632] text-xs font-bold">
            <Wrench className="w-3.5 h-3.5 text-[#C8792C]" /> Technician / Service Onboarding
          </span>
        </div>

        <div className="bg-white rounded-2xl border border-[#e5e7df] p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#e5e7df]">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#edf0e8] text-[#584632] flex items-center justify-center shrink-0">
                <Wrench className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-[#182b2a]">Become a Service Partner</h1>
                <p className="text-xs text-[#687761] mt-0.5">
                  Admin reviews your skills and KYC separately from Retailer Partner verification before unlocking your Service Partner Dashboard.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#f5f4ec] border border-[#dce1d2] px-3 py-1 text-[11px] font-bold uppercase text-[#584632]">
                Status: {existingStatus || 'Drafted'}
              </span>
              {existingStatus && (
                <Link
                  href="/merchant/pending-kyc"
                  className="rounded-full bg-[#584632] px-3 py-1 text-[11px] font-bold text-white hover:bg-[#C8792C] transition-colors"
                >
                  Track Application &rarr;
                </Link>
              )}
            </div>
          </div>

          {existingStatus && (
            <ApplicationStatusTimeline status={existingStatus} />
          )}

          {/* Clear 3-step guide so next steps & multi-service setup are obvious */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl bg-[#FAF6EE] border border-[#584632]/12 p-4 text-xs">
            <div className="flex items-start gap-2.5">
              <span className="w-6 h-6 rounded-full bg-[#584632] text-white text-[11px] font-bold flex items-center justify-center shrink-0">1</span>
              <div>
                <p className="font-bold text-[#2D2116]">Select all your services</p>
                <p className="text-[#6E5A47] mt-0.5">Use one email for multiple services — they all appear in one dashboard.</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="w-6 h-6 rounded-full bg-[#C8792C] text-white text-[11px] font-bold flex items-center justify-center shrink-0">2</span>
              <div>
                <p className="font-bold text-[#2D2116]">Admin reviews KYC</p>
                <p className="text-[#6E5A47] mt-0.5">You’ll see a Pending Approval screen while we verify your profile.</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="w-6 h-6 rounded-full bg-[#584632]/15 text-[#584632] text-[11px] font-bold flex items-center justify-center shrink-0">3</span>
              <div>
                <p className="font-bold text-[#2D2116]">Manage everything in 1 place</p>
                <p className="text-[#6E5A47] mt-0.5">Add unlimited services, bookings &amp; reels after approval. Same email works for Retailer too.</p>
              </div>
            </div>
          </div>

          {!loadingSession && !session ? (
            <div className="p-6 rounded-xl bg-[#f5f4ec] border border-[#e5e7df] text-center space-y-3">
              <p className="text-sm font-semibold text-[#182b2a]">
                Please sign in with your Needora account first.
              </p>
              <Link href="/login?next=/partner/service" className="premium-button">
                Sign In to Continue
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5 text-xs">
              {result && (
                <div
                  className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 font-semibold ${
                    result.type === 'success'
                      ? 'bg-[#e9efe1] border-[#d8e6c9] text-[#496d3b]'
                      : 'bg-[#f8e8e2] border-[#efd6cc] text-[#a24a35]'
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
                        className="rounded-lg border border-[#584632]/25 bg-white px-3 py-1.5 text-[11px] font-bold text-[#584632] hover:bg-[#FAF3E3]"
                      >
                        Track Application &rarr;
                      </Link>
                      <Link
                        href="/service-partner"
                        className="rounded-lg bg-[#584632] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#433425]"
                      >
                        Open Service Dashboard &rarr;
                      </Link>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-[#182b2a] mb-1">
                    Practice / Technician Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.providerName}
                    onChange={(e) => setForm({ ...form, providerName: e.target.value })}
                    placeholder="e.g. Ramesh Electricals & AC Care"
                    className="w-full px-3 py-2.5 rounded-lg border border-[#dde1d4] bg-[#fffefb]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#182b2a] mb-1">Contact Person *</label>
                  <input
                    type="text"
                    required
                    value={form.contactPerson}
                    onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#dde1d4] bg-[#fffefb]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#182b2a] mb-1">Mobile Number *</label>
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
                    className="w-full px-3 py-2.5 rounded-lg border border-[#dde1d4] bg-[#fffefb]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#182b2a] mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#dde1d4] bg-[#fffefb]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[#182b2a] mb-1">
                    Service Categories * <span className="font-normal text-[#687761]">(select one or more — all managed in the same dashboard)</span>
                  </label>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {[...SERVICE_CATEGORIES, { id: 'other-custom', name: 'Other' }].map((sc) => {
                      const active = form.selectedCategories.includes(sc.name);
                      return (
                        <button
                          key={sc.id}
                          type="button"
                          onClick={() => {
                            setForm((prev) => {
                              const exists = prev.selectedCategories.includes(sc.name);
                              const next = exists
                                ? prev.selectedCategories.filter((c) => c !== sc.name)
                                : [...prev.selectedCategories, sc.name];
                              const safeNext = next.length > 0 ? next : [sc.name];
                              return {
                                ...prev,
                                selectedCategories: safeNext,
                                selectedCategory: safeNext[0],
                              };
                            });
                          }}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                            active
                              ? 'bg-[#584632] text-white border-[#584632] shadow-xs'
                              : 'bg-[#fffefb] text-[#584632] border-[#dde1d4] hover:border-[#C8792C]'
                          }`}
                        >
                          {active ? '✓ ' : '+ '}
                          {sc.name === 'Other' ? 'Other (specify)' : sc.name}
                        </button>
                      );
                    })}
                  </div>
                  {form.selectedCategories.includes('Other') && (
                    <input
                      type="text"
                      required
                      value={form.otherCategory}
                      onChange={(e) => setForm({ ...form, otherCategory: e.target.value })}
                      placeholder="Specify your service category (e.g. Solar Installation, CCTV Repair)"
                      className="mt-2.5 w-full px-3 py-2.5 rounded-lg border border-[#C8792C]/45 bg-[#fffefb] text-xs"
                    />
                  )}
                </div>
                <div>
                  <label className="block font-semibold text-[#182b2a] mb-1">Working Hours *</label>
                  <input
                    type="text"
                    required
                    value={form.workingHours}
                    onChange={(e) => setForm({ ...form, workingHours: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#dde1d4] bg-[#fffefb]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#182b2a] mb-1">
                    Skills &amp; Expertise (comma-separated) *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.skillsInput}
                    onChange={(e) => setForm({ ...form, skillsInput: e.target.value })}
                    placeholder="Inverter Setup, MCB Repair, EV Charger"
                    className="w-full px-3 py-2.5 rounded-lg border border-[#dde1d4] bg-[#fffefb]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#182b2a] mb-1">
                    Service Localities (comma-separated) *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.locationsInput}
                    onChange={(e) => setForm({ ...form, locationsInput: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#dde1d4] bg-[#fffefb]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#182b2a] mb-1">
                  Service Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe your certifications, experience, and typical turnaround time..."
                  className="w-full px-3 py-2.5 rounded-lg border border-[#dde1d4] bg-[#fffefb]"
                />
              </div>

              <div className="p-4 rounded-xl bg-[#f5f4ec] border border-[#e5e7df] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold text-[#182b2a] flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#ed6c37]" /> Base Service Area &amp; Automatic Location
                  </div>
                  <button
                    type="button"
                    onClick={handleAutoDetect}
                    disabled={detectingLoc}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce1d2] bg-white px-3 py-1.5 text-xs font-semibold text-[#584632] hover:bg-[#edf0e8] cursor-pointer disabled:opacity-50"
                  >
                    {detectingLoc ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Compass className="w-3.5 h-3.5 text-[#ed6c37]" />
                    )}
                    <span>{detectingLoc ? 'Detecting location…' : 'Auto-Detect Location'}</span>
                  </button>
                </div>

                {locNotice && (
                  <p className="rounded-lg bg-[#e9efe1] border border-[#d8e6c9] px-3 py-2 text-[11px] font-semibold text-[#496d3b]">
                    {locNotice}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="City *"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="px-3 py-2.5 rounded-lg border border-[#dde1d4] bg-white"
                  />
                  <select
                    value={form.state}
                    onChange={(e) =>
                      setForm({ ...form, state: e.target.value as 'Andhra Pradesh' })
                    }
                    className="px-3 py-2.5 rounded-lg border border-[#dde1d4] bg-white"
                  >
                    <option value="Andhra Pradesh">Andhra Pradesh (Nidamanuru · Vijayawada · Ramavarapadu)</option>
                  </select>
                  <input
                    type="text"
                    required
                    inputMode="numeric"
                    pattern="[1-9][0-9]{5}"
                    maxLength={6}
                    placeholder="6-Digit Pincode *"
                    value={form.pincode}
                    onChange={(e) =>
                      setForm({ ...form, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })
                    }
                    className="px-3 py-2.5 rounded-lg border border-[#dde1d4] bg-white"
                  />
                </div>

                <GoogleMapsView
                  mode="picker"
                  heightClass="h-56"
                  selectedLocation={{
                    address: form.locationsInput,
                    city: form.city,
                    latitude: form.latitude,
                    longitude: form.longitude,
                  }}
                  onLocationChange={(loc) => {
                    setForm((prev) => ({
                      ...prev,
                      locationsInput: loc.locality || loc.address || prev.locationsInput,
                      city: loc.city || prev.city,
                      state: String(loc.state || '').includes('Telangana') ? 'Andhra Pradesh' : 'Andhra Pradesh',
                      pincode: loc.postalCode && /^[1-9][0-9]{5}$/.test(loc.postalCode) ? loc.postalCode : prev.pincode,
                      latitude: loc.latitude,
                      longitude: loc.longitude,
                    }));
                    setLocNotice(`Service hub pinned: ${loc.city || loc.locality || 'Coordinates attached'}`);
                  }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                <div>
                  <label className="block font-semibold text-[#182b2a] mb-1">
                    Technician / Practice Photo (Optional)
                  </label>
                  <MediaUpload
                    purpose="image"
                    label="Upload Technician / Work Photo"
                    onUploaded={({ url }) => setForm((prev) => ({ ...prev, profileImage: url }))}
                    onCleared={() => setForm((prev) => ({ ...prev, profileImage: '' }))}
                  />
                  {form.profileImage && (
                    <div className="mt-2 flex items-center gap-3 rounded-lg border border-[#e5e7df] bg-[#f5f4ec] p-2">
                      <img
                        src={form.profileImage}
                        alt="Uploaded profile"
                        className="h-11 w-11 rounded-md object-cover border border-[#e5e7df]"
                      />
                      <span className="text-[11px] font-medium text-[#496d3b] flex-1 truncate">
                        Photo uploaded
                      </span>
                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, profileImage: '' }))}
                        className="text-[11px] font-semibold text-[#a24a35] hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <MediaUpload
                    purpose="kyc"
                    label="Private Identity / Business KYC Document *"
                    onUploaded={({ storageKey }) =>
                      setForm((prev) => ({ ...prev, kycDocUrl: storageKey }))
                    }
                    onCleared={() => setForm((prev) => ({ ...prev, kycDocUrl: '' }))}
                  />
                  {form.kycDocUrl ? (
                    <p className="mt-1 text-xs font-semibold text-[#496d3b]">
                      KYC document attached for admin review.
                    </p>
                  ) : (
                    <p className="mt-1 text-[11px] text-[#a24a35]">
                      Required: Upload Aadhaar, PAN, or trade certificate.
                    </p>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || !form.kycDocUrl}
                className="premium-button w-full cursor-pointer disabled:opacity-50"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Submit Service Partner Application</span>
              </button>
            </form>
          )}
        </div>
      </main>
      <PartnerApplicationPopup
        open={popupOpen}
        onClose={() => setPopupOpen(false)}
        partnerKind="service"
        businessName={form.providerName}
        status={existingStatus || 'pending'}
        message={result?.text || 'Your service partner application & KYC document are queued for admin verification.'}
      />
      <Footer />
    </div>
  );
}
