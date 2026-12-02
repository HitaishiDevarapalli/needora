'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import GoogleMapsView from '@/components/maps/GoogleMapsView';
import { Wrench, CheckCircle2, AlertCircle, Loader2, ArrowLeft } from 'lucide-react';
import { SERVICE_CATEGORIES } from '@/data/futuristicCatalog';
import type { UnifiedUserSession } from '@/lib/rbac';

export default function BecomeServicePartnerPage() {
  const [session, setSession] = useState<UnifiedUserSession | null>(null);
  const [loadingSession, setLoadingSession] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [form, setForm] = useState({
    providerName: '',
    contactPerson: '',
    phone: '',
    email: '',
    selectedCategory: SERVICE_CATEGORIES[0].name,
    skillsInput: '',
    description: '',
    locationsInput: 'Benz Circle, MG Road, Patamata',
    city: 'Vijayawada',
    workingHours: '08:00 AM - 08:00 PM',
    latitude: 16.5062,
    longitude: 80.648,
    profileImage: '',
    serviceImage: '',
  });

  useEffect(() => {
    fetch('/api/auth/session', { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => {
        if (json.authenticated && json.session) {
          setSession(json.session);
          setForm((prev) => ({
            ...prev,
            contactPerson: prev.contactPerson || json.session.name || '',
            email: prev.email || json.session.email || '',
            phone: prev.phone || json.session.phone || '',
          }));
        }
      })
      .finally(() => setLoadingSession(false));
  }, []);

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
          serviceCategories: [form.selectedCategory],
          skills: skills.length > 0 ? skills : [form.selectedCategory],
          description: form.description,
          serviceLocations: serviceLocations.length > 0 ? serviceLocations : [form.city],
          city: form.city,
          workingHours: form.workingHours,
          latitude: form.latitude,
          longitude: form.longitude,
          profileImage: form.profileImage,
          serviceImage: form.serviceImage,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setResult({ type: 'error', text: json.error || 'Submission failed.' });
      } else {
        setResult({ type: 'success', text: json.message });
        window.dispatchEvent(new Event('needora_storage_update'));
      }
    } catch {
      setResult({ type: 'error', text: 'Network error submitting service application.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/40">
      <Header />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/profile"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-navy-900"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Profile
          </Link>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-navy-50 text-navy-900 text-xs font-bold">
            <Wrench className="w-3.5 h-3.5 text-brand-500" /> Service Provider Registration
          </span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex items-start gap-3 pb-4 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-navy-50 text-navy-900 flex items-center justify-center shrink-0">
              <Wrench className="w-5 h-5 text-brand-500" />
            </div>
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-navy-900">
                Become a Service Partner
              </h1>
              <p className="text-xs text-slate-600 mt-1">
                Separate from Retailer KYC &mdash; register your skills, service coverage localities, working hours, and base GPS location under your Customer account.
              </p>
            </div>
          </div>

          {loadingSession ? (
            <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading customer profile...
            </div>
          ) : !session ? (
            <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-3">
              <div className="text-sm font-bold text-navy-900">Sign in as a Customer first</div>
              <Link
                href="/login"
                className="inline-block px-5 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold"
              >
                Sign In / Create Account
              </Link>
            </div>
          ) : session.serviceStatus === 'approved' ? (
            <div className="p-6 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-sm font-bold text-emerald-900">Service Partner Approved</div>
                <p className="text-xs text-emerald-700 mt-0.5">
                  Your service profile is active and receiving matched customer requests.
                </p>
              </div>
              <Link
                href="/service-partner"
                className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold text-center"
              >
                Open Service Partner Dashboard &rarr;
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5 text-xs">
              {result && (
                <div
                  className={`p-3.5 rounded-xl border flex items-center gap-2 font-medium ${
                    result.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-700'
                  }`}
                >
                  {result.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{result.text}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-navy-900 mb-1">
                    Provider / Practice Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.providerName}
                    onChange={(e) => setForm({ ...form, providerName: e.target.value })}
                    placeholder="e.g. Ramesh Electrical & Inverter Care"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-navy-900 mb-1">
                    Contact Person Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.contactPerson}
                    onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-navy-900 mb-1">
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-navy-900 mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-navy-900 mb-1">
                    Primary Service Category *
                  </label>
                  <select
                    value={form.selectedCategory}
                    onChange={(e) => setForm({ ...form, selectedCategory: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
                  >
                    {SERVICE_CATEGORIES.map((sc) => (
                      <option key={sc.id} value={sc.name}>
                        {sc.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-navy-900 mb-1">
                    Working Hours *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.workingHours}
                    onChange={(e) => setForm({ ...form, workingHours: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-navy-900 mb-1">
                    Skills &amp; Expertise (comma-separated) *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.skillsInput}
                    onChange={(e) => setForm({ ...form, skillsInput: e.target.value })}
                    placeholder="Inverter Setup, MCB Repair, EV Charger"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-navy-900 mb-1">
                    Service Localities (comma-separated) *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.locationsInput}
                    onChange={(e) => setForm({ ...form, locationsInput: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-navy-900 mb-1">
                  Service Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe your certifications, experience, and typical turnaround time..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                />
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="font-bold text-navy-900">
                  Base Service Location (Google Maps)
                </div>
                <GoogleMapsView
                  mode="picker"
                  heightClass="h-52"
                  selectedLocation={{
                    address: form.locationsInput,
                    city: form.city,
                    latitude: form.latitude,
                    longitude: form.longitude,
                  }}
                  onLocationChange={(loc) =>
                    setForm((prev) => ({
                      ...prev,
                      latitude: loc.latitude,
                      longitude: loc.longitude,
                    }))
                  }
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-navy-900 hover:bg-brand-600 text-white font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Submit Service Partner Application</span>
              </button>
            </form>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
