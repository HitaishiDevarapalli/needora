'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import GoogleMapsView from '@/components/maps/GoogleMapsView';
import { Store, ShieldCheck, CheckCircle2, AlertCircle, Loader2, ArrowLeft } from 'lucide-react';
import { SHOP_CATEGORIES } from '@/data/futuristicCatalog';
import type { UnifiedUserSession } from '@/lib/rbac';

export default function BecomeRetailerPartnerPage() {
  const [session, setSession] = useState<UnifiedUserSession | null>(null);
  const [loadingSession, setLoadingSession] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [form, setForm] = useState({
    businessName: '',
    ownerName: '',
    phone: '',
    email: '',
    categoryName: SHOP_CATEGORIES[0].name,
    description: '',
    address: '',
    locality: '',
    city: 'Vijayawada',
    pincode: '520001',
    latitude: 16.5062,
    longitude: 80.648,
    imageUrl: '',
    kycDocType: 'Shop & Establishment License / GSTIN',
    kycDocUrl: '',
    gstin: '',
  });

  useEffect(() => {
    fetch('/api/auth/session', { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => {
        if (json.authenticated && json.session) {
          setSession(json.session);
          setForm((prev) => ({
            ...prev,
            ownerName: prev.ownerName || json.session.name || '',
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
    try {
      const res = await fetch('/api/partners/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'retailer', ...form }),
      });
      const json = await res.json();
      if (!res.ok) {
        setResult({ type: 'error', text: json.error || 'Failed to submit application.' });
      } else {
        setResult({ type: 'success', text: json.message });
        window.dispatchEvent(new Event('needora_storage_update'));
      }
    } catch {
      setResult({ type: 'error', text: 'Network error submitting retailer application.' });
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
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-bold">
            <ShieldCheck className="w-3.5 h-3.5" /> Retailer KYC Verification
          </span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex items-start gap-3 pb-4 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-navy-900">
                Become a Retailer Partner
              </h1>
              <p className="text-xs text-slate-600 mt-1">
                Uses your existing Customer account &amp; mobile number &mdash; no duplicate account created. Admin verifies KYC before publishing your shop &amp; unlocking the Retailer Dashboard.
              </p>
            </div>
          </div>

          {loadingSession ? (
            <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading customer account...
            </div>
          ) : !session ? (
            <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-3">
              <div className="text-sm font-bold text-navy-900">Sign in as a Customer first</div>
              <p className="text-xs text-slate-600">
                Every Needora partner links directly to their verified Customer identity.
              </p>
              <Link
                href="/login"
                className="inline-block px-5 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold"
              >
                Sign In / Create Customer Account
              </Link>
            </div>
          ) : session.retailerStatus === 'approved' ? (
            <div className="p-6 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-sm font-bold text-emerald-900">
                  Retailer Partner Approved
                </div>
                <p className="text-xs text-emerald-700 mt-0.5">
                  Your shop KYC is verified and your Retailer Partner Dashboard is active.
                </p>
              </div>
              <Link
                href="/retailer"
                className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold text-center"
              >
                Open Retailer Dashboard &rarr;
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
                    Business / Shop Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.businessName}
                    onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                    placeholder="e.g. Sri Sai Digital Electronics"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-navy-900 mb-1">Owner Name *</label>
                  <input
                    type="text"
                    required
                    value={form.ownerName}
                    onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-brand-500"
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
                    placeholder="9876543210"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-brand-500"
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
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-navy-900 mb-1">
                    Business Category *
                  </label>
                  <select
                    value={form.categoryName}
                    onChange={(e) => setForm({ ...form, categoryName: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-brand-500"
                  >
                    {SHOP_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-navy-900 mb-1">
                    Shop Image URL (Storefront Photo)
                  </label>
                  <input
                    type="url"
                    value={form.imageUrl}
                    onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-brand-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-navy-900 mb-1">
                  Business Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe your products, brands stocked, and customer service highlights..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-brand-500"
                />
              </div>

              {/* Shop Address + Google Maps Pin Selection */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="font-bold text-navy-900">Shop Address &amp; Google Maps Pin</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Shop Address *"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-200 bg-white"
                  />
                  <input
                    type="text"
                    required
                    placeholder="City *"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-slate-200 bg-white"
                  />
                </div>
                <GoogleMapsView
                  mode="picker"
                  heightClass="h-56"
                  selectedLocation={{
                    address: form.address,
                    city: form.city,
                    latitude: form.latitude,
                    longitude: form.longitude,
                  }}
                  onLocationChange={(loc) =>
                    setForm((prev) => ({
                      ...prev,
                      address: loc.address || prev.address,
                      latitude: loc.latitude,
                      longitude: loc.longitude,
                    }))
                  }
                />
              </div>

              {/* Separate Retailer KYC Section */}
              <div className="p-4 rounded-xl bg-brand-50/40 border border-brand-200 space-y-3">
                <div className="font-bold text-navy-900">KYC Verification Documents</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <select
                    value={form.kycDocType}
                    onChange={(e) => setForm({ ...form, kycDocType: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-slate-200 bg-white"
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
                    onChange={(e) => setForm({ ...form, gstin: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-slate-200 bg-white"
                  />
                  <input
                    type="text"
                    required
                    placeholder="KYC Document Reference / Link *"
                    value={form.kycDocUrl}
                    onChange={(e) => setForm({ ...form, kycDocUrl: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-slate-200 bg-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-navy-900 hover:bg-brand-600 text-white font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Submit Retailer Partner Application &amp; KYC</span>
              </button>
            </form>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
