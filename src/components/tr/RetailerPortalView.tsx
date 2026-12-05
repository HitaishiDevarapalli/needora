'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Store,
  GitBranch,
  Package,
  Film,
  MessageSquare,
  Share2,
  CreditCard,
  Settings,
  CheckCircle2,
  Plus,
  Send,
  ShieldCheck,
} from 'lucide-react';
import NeedoraLogo from '@/components/NeedoraLogo';
import GoogleMapsView, { type PickedLocationPayload } from '@/components/maps/GoogleMapsView';
import { useSupabaseRealtimeSync, broadcastPortalSync } from '@/hooks/useSupabaseRealtimeSync';

export type RetailerTab =
  | 'dashboard'
  | 'branches'
  | 'products'
  | 'reels'
  | 'leads'
  | 'referrals'
  | 'subscription'
  | 'settings';

const NAV_TABS: { key: RetailerTab; label: string; href: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'dashboard', label: 'Overview', href: '/retailer/dashboard', icon: Store },
  { key: 'branches', label: 'Store Branches', href: '/retailer/branches', icon: GitBranch },
  { key: 'products', label: 'Products Catalog', href: '/retailer/products', icon: Package },
  { key: 'reels', label: '9:16 Video Reels', href: '/retailer/reels', icon: Film },
  { key: 'leads', label: 'Product Enquiries', href: '/retailer/leads', icon: MessageSquare },
  { key: 'referrals', label: 'POS & Referrals', href: '/retailer/referrals', icon: Share2 },
  { key: 'subscription', label: 'B2B Plans (Razorpay)', href: '/retailer/subscription', icon: CreditCard },
  { key: 'settings', label: 'Store Settings & 2FA', href: '/retailer/settings', icon: Settings },
];

export default function RetailerPortalView({ initialTab = 'dashboard' }: { initialTab?: RetailerTab }) {
  const [tab, setTab] = useState<RetailerTab>(initialTab);
  const [syncState, setSyncState] = useState<{ dbConnected: boolean | null; authRequired?: boolean; banner?: string }>({
    dbConnected: null,
  });
  const [adminCategories, setAdminCategories] = useState<{ id: string; name: string }[]>([]);
  const [liveProfile, setLiveProfile] = useState<any>(null);
  const [newProdName, setNewProdName] = useState('');
  const [newProdBrand, setNewProdBrand] = useState('');
  const [newProdCategory, setNewProdCategory] = useState('Electronics');
  const [newProdPrice, setNewProdPrice] = useState('1499');
  const [newProdMrp, setNewProdMrp] = useState('1999');
  const [newReelCaption, setNewReelCaption] = useState('');
  const [newReelUrl, setNewReelUrl] = useState('');
  const [savingLocation, setSavingLocation] = useState(false);

  // Vijay Digitals Offline POS Ingestion & Consent State
  const [posRows, setPosRows] = useState([
    {
      id: 'POS-101',
      customerName: 'Ramesh Nair',
      mobileMasked: '+91 98480••221',
      invoice: 'VD-2026-8841',
      item: 'Daikin 1.5T 5-Star Split AC',
      consent: 'granted' as 'pending' | 'granted' | 'rejected',
      referralDispatched: true,
      technician: 'Sai CoolTech AC Services',
    },
    {
      id: 'POS-102',
      customerName: 'Lakshmi Devi',
      mobileMasked: '+91 97015••812',
      invoice: 'VD-2026-8842',
      item: 'LG 43" 4K Smart QNED TV',
      consent: 'pending' as 'pending' | 'granted' | 'rejected',
      referralDispatched: false,
      technician: '',
    },
  ]);

  const [newCustomer, setNewCustomer] = useState('');
  const [newItem, setNewItem] = useState('');
  const [newInvoice, setNewInvoice] = useState('');

  // Branches state
  const [branches, setBranches] = useState([
    { id: 'BR-1', name: 'Vijay Digitals - Benz Circle', city: 'Vijayawada, AP', pincode: '520010', active: true },
    { id: 'BR-2', name: 'Vijay Digitals - Brodipet', city: 'Guntur, AP', pincode: '522002', active: true },
  ]);

  // Products state
  const [products, setProducts] = useState([
    { id: 'PR-1', name: 'Daikin 1.5T 5-Star Inverter Split AC', brand: 'Daikin', price: 39490, mrp: 48000, available: true },
    { id: 'PR-2', name: 'V-Guard Digi 200 Stabilizer', brand: 'V-Guard', price: 3490, mrp: 4200, available: true },
  ]);

  // Subscription state
  const [activePlan, setActivePlan] = useState('gold');

  const loadRetailerSync = useCallback(() => {
    fetch('/api/sync/retailer', { cache: 'no-store' })
      .then(async (r) => {
        if (r.status === 401) {
          setSyncState({
            dbConnected: null,
            authRequired: true,
            banner: 'Sign in with your Retailer Partner account to manage live Supabase inventory & reels.',
          });
          return null;
        }
        return r.json();
      })
      .then((json) => {
        if (!json) return;
        setSyncState({
          dbConnected: Boolean(json.dbConnected),
          authRequired: false,
          banner: json.dbConnected
            ? 'Centralized Supabase Sync Active — Products & Reels require Admin approval before public display.'
            : 'Supabase database not connected yet. Configure .env / Vercel env vars to persist live updates.',
        });
        if (json.dbConnected) {
          if (json.profile) setLiveProfile(json.profile);
          if (Array.isArray(json.categories) && json.categories.length > 0) {
            const cats = json.categories.filter((c: any) => c.category_type === 'product' || c.category_type === 'shop');
            setAdminCategories(cats.map((c: any) => ({ id: c.id, name: c.name })));
          }
          if (Array.isArray(json.products)) {
            setProducts(
              json.products.map((p: any) => ({
                id: p.id,
                name: p.product_name,
                brand: p.brand || 'Local Store',
                price: Number(p.base_price || 0),
                mrp: Number(p.mrp || p.base_price || 0),
                available: Boolean(p.is_available),
                moderationStatus: p.moderation_status || 'pending',
              }))
            );
          }
          if (Array.isArray(json.branches) && json.branches.length > 0) {
            setBranches(
              json.branches.map((b: any) => ({
                id: b.id,
                name: b.branch_name,
                city: `${b.city}, ${b.state || 'AP'}`,
                pincode: b.pincode || '',
                active: Boolean(b.is_active),
              }))
            );
          }
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadRetailerSync();
  }, [loadRetailerSync]);

  useSupabaseRealtimeSync({
    channelName: 'needora-retailer-portal',
    tables: ['retailer_profiles', 'products', 'product_reels', 'retailer_branches', 'categories'],
    onSync: loadRetailerSync,
  });

  const postRetailerAction = async (action: string, payload: Record<string, unknown>) => {
    const res = await fetch('/api/sync/retailer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, payload }),
    });
    const json = await res.json();
    if (!res.ok) {
      setSyncState((s) => ({ ...s, banner: json.error || 'Sync failed.' }));
      return false;
    }
    broadcastPortalSync();
    loadRetailerSync();
    return true;
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProdName.trim()) return;
    if (syncState.dbConnected) {
      const ok = await postRetailerAction('create_product', {
        product_name: newProdName.trim(),
        brand: newProdBrand.trim() || 'Store Brand',
        category: newProdCategory,
        base_price: Number(newProdPrice),
        mrp: Number(newProdMrp),
      });
      if (ok) {
        setNewProdName('');
        setNewProdBrand('');
      }
      return;
    }
    setProducts((prev) => [
      {
        id: `PR-${Date.now()}`,
        name: newProdName.trim(),
        brand: newProdBrand.trim() || 'Store Brand',
        price: Number(newProdPrice),
        mrp: Number(newProdMrp),
        available: true,
      },
      ...prev,
    ]);
    setNewProdName('');
  };

  const handleUploadReel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReelCaption.trim()) return;
    if (syncState.dbConnected) {
      const ok = await postRetailerAction('upload_reel', {
        caption: newReelCaption.trim(),
        video_storage_path: newReelUrl.trim(),
      });
      if (ok) {
        setNewReelCaption('');
        setNewReelUrl('');
      }
    } else {
      setSyncState((s) => ({
        ...s,
        banner: 'Connect Supabase & sign in as Retailer Partner to upload live promo reels to Admin moderation.',
      }));
    }
  };

  const ingestOfflineSale = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomer.trim() || !newItem.trim() || !newInvoice.trim()) return;
    setPosRows((prev) => [
      {
        id: `POS-${Math.floor(200 + Math.random() * 799)}`,
        customerName: newCustomer.trim(),
        mobileMasked: '+91 98660••410',
        invoice: newInvoice.trim().toUpperCase(),
        item: newItem.trim(),
        consent: 'pending',
        referralDispatched: false,
        technician: '',
      },
      ...prev,
    ]);
    setNewCustomer('');
    setNewItem('');
    setNewInvoice('');
  };

  const handleSaveShopLocation = async (loc: PickedLocationPayload) => {
    setSavingLocation(true);
    try {
      await postRetailerAction('update_location', {
        address_line: loc.formattedAddress || loc.streetAddress,
        locality: loc.locality,
        city: loc.city || liveProfile?.city || 'Vijayawada',
        state: loc.state || liveProfile?.state || 'Andhra Pradesh',
        country: loc.country || 'India',
        pincode: loc.postalCode || liveProfile?.pincode || '520010',
        latitude: loc.latitude,
        longitude: loc.longitude,
      });
    } finally {
      setSavingLocation(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Deep Indigo Retailer Sidebar */}
      <aside className="w-full lg:w-64 shrink-0 bg-indigo-950 text-white p-5 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between pb-5 border-b border-white/10">
            <Link href="/" className="font-extrabold text-lg tracking-tight">
              Needora <span className="text-emerald-400">Retail</span>
            </Link>
          </div>

          <div className="mt-4 rounded-xl bg-white/10 p-3 text-xs">
            <p className="font-bold text-white">{liveProfile?.business_name || 'Vijay Digitals - Benz Circle'}</p>
            <p className="text-emerald-300 font-semibold mt-0.5">
              KYC {liveProfile?.kyc_status || 'Approved'} · {activePlan.toUpperCase()} Plan
            </p>
          </div>

          <nav className="mt-5 space-y-1">
            {NAV_TABS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={`w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-bold transition ${
                    active ? 'bg-emerald-500 text-indigo-950' : 'text-indigo-100 hover:bg-white/10'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-6 pt-4 border-t border-white/10 text-xs space-y-2">
          <Link href="/auth/mfa-verify" className="flex items-center gap-1.5 text-emerald-300 hover:underline">
            <ShieldCheck className="h-4 w-4" /> TOTP AAL2 Active
          </Link>
          <Link href="/" className="block text-indigo-200 hover:text-white">
            ← Back to Public Marketplace
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <NeedoraLogo />
            <h1 className="mt-2 text-2xl font-extrabold text-navy-900">
              {NAV_TABS.find((t) => t.key === tab)?.label}
            </h1>
          </div>
          <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3.5 py-1.5 text-xs font-bold text-emerald-800">
            0% Consumer Commission · B2B Subscription Active
          </span>
        </div>

        {syncState.banner && (
          <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-semibold text-indigo-950 flex items-center justify-between gap-3">
            <span>{syncState.banner}</span>
            {syncState.authRequired && (
              <Link href="/login" className="shrink-0 rounded-lg bg-indigo-950 px-3 py-1 text-white font-bold">
                Sign In &rarr;
              </Link>
            )}
          </div>
        )}

        {tab === 'dashboard' && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-bold uppercase text-slate-500">Published Products</p>
              <p className="mt-2 text-3xl font-extrabold text-navy-900">{products.length}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-bold uppercase text-slate-500">Active Store Branches</p>
              <p className="mt-2 text-3xl font-extrabold text-navy-900">{branches.length}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-bold uppercase text-slate-500">POS Consents Granted</p>
              <p className="mt-2 text-3xl font-extrabold text-emerald-600">
                {posRows.filter((r) => r.consent === 'granted').length}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-bold uppercase text-slate-500">Subscription Tier</p>
              <p className="mt-2 text-3xl font-extrabold text-indigo-700 capitalize">{activePlan}</p>
            </div>
          </div>
        )}

        {tab === 'referrals' && (
          <section className="space-y-6">
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-5 text-xs text-indigo-950">
              <p className="font-extrabold text-sm">
                Offline Purchase Ingestion &amp; Referral Engine (The Vijay Digitals Workflow)
              </p>
              <p className="mt-1">
                1. Ingest offline POS invoice (`pos_sales_imports`) → 2. Customer receives WhatsApp interactive Accept/Reject button (`customer_consents`) → 3. Dispatch technician referral ONLY when consent = granted (`service_referrals`).
              </p>
            </div>

            <form onSubmit={ingestOfflineSale} className="rounded-2xl border border-slate-200 bg-white p-5 grid gap-3 sm:grid-cols-4">
              <input
                value={newCustomer}
                onChange={(e) => setNewCustomer(e.target.value)}
                placeholder="Buyer Full Name"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                value={newItem}
                onChange={(e) => setNewItem(e.target.value)}
                placeholder="Product (e.g. Split AC)"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                value={newInvoice}
                onChange={(e) => setNewInvoice(e.target.value)}
                placeholder="Tax Invoice #"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2 text-xs font-bold text-white"
              >
                <Plus className="h-4 w-4" /> Ingest Offline Sale
              </button>
            </form>

            <div className="space-y-3">
              {posRows.map((row) => (
                <div key={row.id} className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-mono text-slate-500">
                      {row.id} · Invoice {row.invoice} · {row.mobileMasked}
                    </p>
                    <p className="font-bold text-navy-900">
                      {row.customerName} — {row.item}
                    </p>
                    <p className="text-xs mt-1">
                      WhatsApp Consent:{' '}
                      <span
                        className={`font-bold uppercase ${
                          row.consent === 'granted' ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {row.consent}
                      </span>
                      {row.referralDispatched && ` · Referred to ${row.technician}`}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {row.consent === 'pending' && (
                      <button
                        type="button"
                        onClick={() =>
                          setPosRows((prev) =>
                            prev.map((x) => (x.id === row.id ? { ...x, consent: 'granted' } : x))
                          )
                        }
                        className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white"
                      >
                        Simulate Customer WhatsApp Accept
                      </button>
                    )}
                    {row.consent === 'granted' && !row.referralDispatched && (
                      <button
                        type="button"
                        onClick={() =>
                          setPosRows((prev) =>
                            prev.map((x) =>
                              x.id === row.id
                                ? { ...x, referralDispatched: true, technician: 'Sai CoolTech AC Services' }
                                : x
                            )
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl bg-brand-500 px-3.5 py-2 text-xs font-bold text-white"
                      >
                        <Send className="h-3.5 w-3.5" /> Dispatch Installer Referral
                      </button>
                    )}
                    {row.referralDispatched && (
                      <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" /> Dispatched
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === 'subscription' && (
          <div className="grid gap-4 md:grid-cols-4">
            {[
              { code: 'basic', name: 'Basic Free', price: '₹0/mo', perks: '15 Products · 2 Reels · Standard Listing' },
              { code: 'silver', name: 'Silver Partner', price: '₹999/mo', perks: '50 Products · 5 Vertical Reels' },
              { code: 'gold', name: 'Gold Partner', price: '₹2,499/mo', perks: '250 Products · POS Ingestion · Multi-Branch' },
              { code: 'platinum', name: 'Platinum Featured', price: '₹4,999/mo', perks: '1,000 Products · Priority TS/AP Ranking' },
            ].map((p) => (
              <div
                key={p.code}
                className={`rounded-2xl border p-5 flex flex-col justify-between ${
                  activePlan === p.code ? 'border-emerald-500 bg-white ring-2 ring-emerald-500/20' : 'border-slate-200 bg-white'
                }`}
              >
                <div>
                  <h3 className="font-extrabold text-navy-900">{p.name}</h3>
                  <p className="mt-2 text-2xl font-extrabold text-indigo-700">{p.price}</p>
                  <p className="mt-2 text-xs text-slate-600">{p.perks}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActivePlan(p.code)}
                  className={`mt-5 rounded-xl px-4 py-2 text-xs font-bold ${
                    activePlan === p.code
                      ? 'bg-emerald-600 text-white'
                      : 'bg-navy-900 text-white hover:bg-navy-800'
                  }`}
                >
                  {activePlan === p.code ? 'Active Plan' : 'Activate via Razorpay B2B'}
                </button>
              </div>
            ))}
          </div>
        )}

        {(tab === 'branches' || tab === 'settings') && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div>
              <h2 className="font-bold text-navy-900">
                Primary Shop Google Maps Location &amp; Storefront Pin
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Search your shop address using Google Places, use your GPS location, or drag the pin to match your physical storefront. Approved shop location updates appear immediately in Customer Discovery.
              </p>
            </div>
            <GoogleMapsView
              mode="picker"
              selectedLocation={{
                address: liveProfile?.address_line || '',
                locality: liveProfile?.locality || '',
                city: liveProfile?.city || 'Vijayawada',
                state: liveProfile?.state || 'Andhra Pradesh',
                country: liveProfile?.country || 'India',
                postalCode: liveProfile?.pincode || '520010',
                latitude: liveProfile?.latitude ?? 16.5062,
                longitude: liveProfile?.longitude ?? 80.648,
              }}
              onConfirmSave={handleSaveShopLocation}
              savingLocation={savingLocation}
              heightClass="h-80"
            />
          </div>
        )}

        {tab === 'branches' && (
          <div className="space-y-3">
            {branches.map((b) => (
              <div key={b.id} className="rounded-2xl border border-slate-200 bg-white p-4 flex items-center justify-between">
                <div>
                  <p className="font-bold text-navy-900">{b.name}</p>
                  <p className="text-xs text-slate-500">{b.city} · Pincode {b.pincode}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (syncState.dbConnected) {
                      void postRetailerAction('toggle_branch', { id: b.id, is_active: !b.active });
                    } else {
                      setBranches((prev) =>
                        prev.map((x) => (x.id === b.id ? { ...x, active: !x.active } : x))
                      );
                    }
                  }}
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    b.active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {b.active ? 'Active Branch' : 'Paused'}
                </button>
              </div>
            ))}
          </div>
        )}

        {tab === 'products' && (
          <div className="space-y-4">
            <form onSubmit={handleCreateProduct} className="rounded-2xl border border-slate-200 bg-white p-4 grid gap-3 sm:grid-cols-6">
              <input
                value={newProdName}
                onChange={(e) => setNewProdName(e.target.value)}
                placeholder="Product Name (e.g. LG 1.5T AC)"
                className="sm:col-span-2 rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                value={newProdBrand}
                onChange={(e) => setNewProdBrand(e.target.value)}
                placeholder="Brand"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <select
                value={newProdCategory}
                onChange={(e) => setNewProdCategory(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
              >
                {(adminCategories.length > 0
                  ? adminCategories
                  : [{ id: '1', name: 'Electronics' }, { id: '2', name: 'Home Appliances' }, { id: '3', name: 'Fashion' }]
                ).map((c) => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>
              <input
                type="number"
                value={newProdPrice}
                onChange={(e) => setNewProdPrice(e.target.value)}
                placeholder="Price ₹"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-navy-900 px-3 py-2 text-xs font-bold text-white"
              >
                <Plus className="h-3.5 w-3.5" /> Add Product
              </button>
            </form>

            {products.map((p: any) => (
              <div key={p.id} className="rounded-2xl border border-slate-200 bg-white p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase text-slate-500">
                    {p.brand} {p.moderationStatus ? `· Status: ${p.moderationStatus}` : ''}
                  </p>
                  <p className="font-bold text-navy-900">{p.name}</p>
                  <p className="text-xs font-semibold text-emerald-700">
                    ₹{p.price.toLocaleString('en-IN')} (MRP ₹{p.mrp.toLocaleString('en-IN')})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (syncState.dbConnected) {
                      void postRetailerAction('update_product', { id: p.id, is_available: !p.available });
                    } else {
                      setProducts((prev) =>
                        prev.map((x) => (x.id === p.id ? { ...x, available: !x.available } : x))
                      );
                    }
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                    p.available ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'
                  }`}
                >
                  {p.available ? 'In Stock' : 'Hidden'}
                </button>
              </div>
            ))}
          </div>
        )}

        {tab === 'reels' && (
          <div className="space-y-4">
            <form onSubmit={handleUploadReel} className="rounded-2xl border border-slate-200 bg-white p-5 grid gap-3 sm:grid-cols-3">
              <input
                value={newReelCaption}
                onChange={(e) => setNewReelCaption(e.target.value)}
                placeholder="Reel Caption (e.g. Summer AC Deal)"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                value={newReelUrl}
                onChange={(e) => setNewReelUrl(e.target.value)}
                placeholder="Video URL / Storage Path"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-brand-500 px-4 py-2 text-xs font-bold text-white"
              >
                <Plus className="h-3.5 w-3.5" /> Submit Reel for Approval
              </button>
            </form>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 text-xs text-slate-600">
              Submitted ~10s 9:16 reels go into Admin Moderation (<code className="font-mono">moderation_status = &apos;pending&apos;</code>) and appear on Customer Reels automatically once approved.
            </div>
          </div>
        )}

        {(tab === 'leads' || tab === 'settings') && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
            <h2 className="font-bold text-navy-900 capitalize">{tab} Workspace Ready</h2>
            <p className="text-xs text-slate-600">
              {tab === 'leads' && 'Incoming WhatsApp and Needora product reservation enquiries directed to your physical store.'}
              {tab === 'settings' && 'Manage Google Authenticator AAL2 credentials, GSTIN display, and business pause status (/merchant/deactivate).'}
            </p>
            <Link
              href={tab === 'settings' ? '/merchant/deactivate' : '/auth/mfa-setup'}
              className="inline-block rounded-xl bg-navy-900 px-4 py-2 text-xs font-bold text-white"
            >
              {tab === 'settings' ? 'Manage Business Visibility' : 'Configure 2FA Authenticator'}
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
