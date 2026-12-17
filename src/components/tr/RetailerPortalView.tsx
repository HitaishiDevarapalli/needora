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
import Dashboard3DBanner from '@/components/ui/Dashboard3DBanner';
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
    { id: 'BR-1', name: 'Vijay Digitals - Benz Circle', city: 'Nidamanuru, AP', pincode: '520010', active: true },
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

  return (
    <div className="premium-site min-h-screen bg-[#FFFFFF] text-[#2D2116] flex flex-col lg:flex-row">
      {/* Royal Heritage Prussian Blue Retailer Sidebar */}
      <aside className="nd-3d-sidebar w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-[#F4D9A0]/20 p-5 flex flex-col justify-between text-[#FFFFFF]">
        <div>
          <div className="flex items-center justify-between pb-5 border-b border-[#F4D9A0]/20">
            <Link href="/" className="font-serif font-bold text-lg tracking-tight text-[#FFFFFF]">
              Needora <span className="text-[#f2d58a]">Retail</span>
            </Link>
          </div>

          <div className="mt-4 rounded-xl border border-[#F4D9A0]/28 bg-[#FFFFFF]/8 p-3 text-xs">
            <p className="font-bold text-[#FFFFFF]">{liveProfile?.business_name || 'Vijay Digitals - Benz Circle'}</p>
            <p className="text-[#f2d58a] font-semibold mt-0.5">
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
                  className={`w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-bold transition cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-[#F4D9A0] to-[#C8792C] text-[#1b130e] shadow-md'
                      : 'text-[#e5dccb] hover:bg-[#FFFFFF]/10'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-6 pt-4 border-t border-[#F4D9A0]/20 text-xs space-y-2">
          <Link href="/auth/mfa-verify" className="flex items-center gap-1.5 text-[#f2d58a] hover:underline">
            <ShieldCheck className="h-4 w-4" /> TOTP AAL2 Active
          </Link>
          <Link href="/locations" className="block text-[#d8ccb8] hover:text-white">
            Store Coverage Map →
          </Link>
          <Link href="/" className="block text-[#d8ccb8] hover:text-white">
            ← Back to Public Marketplace
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 md:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <NeedoraLogo variant="light" />
          <span className="rounded-full bg-[#faf4e6] border border-[#C8792C]/45 px-3.5 py-1.5 text-xs font-bold text-[#8c6419]">
            0% Consumer Commission · B2B Subscription Active
          </span>
        </div>

        <Dashboard3DBanner
          eyebrow="RETAILER PORTAL"
          title={NAV_TABS.find((t) => t.key === tab)?.label || 'Retailer Workspace'}
          subtitle="Manage your branches, live inventory, 9:16 merchant reels, POS referral flows, and zero-commission leads."
          badgeText={`${activePlan.toUpperCase()} Plan`}
          icon={<Store className="h-5 w-5" />}
        />

        {syncState.banner && (
          <div className="rounded-xl border border-[#C8792C]/35 bg-[#faf4e6] px-4 py-2.5 text-xs font-semibold text-[#584632] flex items-center justify-between gap-3">
            <span>{syncState.banner}</span>
            {syncState.authRequired && (
              <Link href="/login" className="shrink-0 rounded-lg bg-[#584632] px-3 py-1 text-[#FFFFFF] font-bold">
                Sign In &rarr;
              </Link>
            )}
          </div>
        )}

        {tab === 'dashboard' && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="nd-3d-card rounded-2xl p-5">
              <p className="text-xs font-bold uppercase text-[#6E5A47]">Published Products</p>
              <p className="mt-2 font-serif text-3xl font-semibold text-[#584632] tabular-nums">{products.length}</p>
            </div>
            <div className="nd-3d-card rounded-2xl p-5">
              <p className="text-xs font-bold uppercase text-[#6E5A47]">Active Store Branches</p>
              <p className="mt-2 font-serif text-3xl font-semibold text-[#584632] tabular-nums">{branches.length}</p>
            </div>
            <div className="nd-3d-card rounded-2xl p-5">
              <p className="text-xs font-bold uppercase text-[#6E5A47]">POS Consents Granted</p>
              <p className="mt-2 font-serif text-3xl font-semibold text-[#8c6419] tabular-nums">
                {posRows.filter((r) => r.consent === 'granted').length}
              </p>
            </div>
            <div className="nd-3d-card rounded-2xl p-5">
              <p className="text-xs font-bold uppercase text-[#6E5A47]">Subscription Tier</p>
              <p className="mt-2 font-serif text-3xl font-semibold text-[#584632] capitalize">{activePlan}</p>
            </div>
          </div>
        )}

        {tab === 'referrals' && (
          <section className="space-y-6">
            <div className="rounded-2xl border border-[#C8792C]/35 bg-[#FAF3E3] p-5 text-xs text-[#2D2116]">
              <p className="font-serif font-semibold text-base text-[#584632]">
                Offline Purchase Ingestion &amp; Referral Engine (The Vijay Digitals Workflow)
              </p>
              <p className="mt-1 text-[#6E5A47]">
                1. Ingest offline POS invoice (`pos_sales_imports`) → 2. Customer receives WhatsApp interactive Accept/Reject button (`customer_consents`) → 3. Dispatch technician referral ONLY when consent = granted (`service_referrals`).
              </p>
            </div>

            <form onSubmit={ingestOfflineSale} className="nd-3d-card rounded-2xl p-5 grid gap-3 sm:grid-cols-4">
              <input
                value={newCustomer}
                onChange={(e) => setNewCustomer(e.target.value)}
                placeholder="Buyer Full Name"
                className="rounded-xl border border-[#584632]/20 bg-white text-[#2D2116] placeholder-[#7c6658] px-3 py-2 text-xs"
              />
              <input
                value={newItem}
                onChange={(e) => setNewItem(e.target.value)}
                placeholder="Product (e.g. Split AC)"
                className="rounded-xl border border-[#584632]/20 bg-white text-[#2D2116] placeholder-[#7c6658] px-3 py-2 text-xs"
              />
              <input
                value={newInvoice}
                onChange={(e) => setNewInvoice(e.target.value)}
                placeholder="Tax Invoice #"
                className="rounded-xl border border-[#584632]/20 bg-white text-[#2D2116] placeholder-[#7c6658] px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#584632] px-4 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-[#1a3666] cursor-pointer"
              >
                <Plus className="h-4 w-4" /> Ingest Offline Sale
              </button>
            </form>

            <div className="space-y-3">
              {posRows.map((row) => (
                <div key={row.id} className="nd-3d-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-mono text-[#7a6250]">
                      {row.id} · Invoice {row.invoice} · {row.mobileMasked}
                    </p>
                    <p className="font-bold text-[#584632]">
                      {row.customerName} — {row.item}
                    </p>
                    <p className="text-xs mt-1 text-[#6E5A47]">
                      WhatsApp Consent:{' '}
                      <span
                        className={`font-bold uppercase ${
                          row.consent === 'granted' ? 'text-emerald-700' : 'text-[#8c6419]'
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
                        className="nd-3d-gold-btn rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer"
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
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#584632] px-3.5 py-2 text-xs font-bold text-[#FFFFFF] cursor-pointer"
                      >
                        <Send className="h-3.5 w-3.5" /> Dispatch Installer Referral
                      </button>
                    )}
                    {row.referralDispatched && (
                      <span className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800">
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
                className={`nd-3d-card rounded-2xl p-5 flex flex-col justify-between ${
                  activePlan === p.code ? 'ring-2 ring-[#C8792C]' : ''
                }`}
              >
                <div>
                  <h3 className="font-serif font-semibold text-lg text-[#584632]">{p.name}</h3>
                  <p className="mt-2 text-2xl font-extrabold text-[#8c6419] tabular-nums">{p.price}</p>
                  <p className="mt-2 text-xs text-[#6E5A47]">{p.perks}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActivePlan(p.code)}
                  className={`mt-5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
                    activePlan === p.code
                      ? 'nd-3d-gold-btn'
                      : 'bg-[#584632] text-[#FFFFFF] hover:bg-[#1a3666]'
                  }`}
                >
                  {activePlan === p.code ? 'Active Plan' : 'Activate via Razorpay B2B'}
                </button>
              </div>
            ))}
          </div>
        )}

        {tab === 'branches' && (
          <div className="space-y-3">
            {branches.map((b) => (
              <div key={b.id} className="nd-3d-card rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <p className="font-bold text-[#584632]">{b.name}</p>
                  <p className="text-xs text-[#6E5A47]">{b.city} · Pincode {b.pincode}</p>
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
                  className={`rounded-full px-3 py-1 text-xs font-bold cursor-pointer ${
                    b.active
                      ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                      : 'bg-[#FAF3E3] text-[#6E5A47]'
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
            <form onSubmit={handleCreateProduct} className="nd-3d-card rounded-2xl p-4 grid gap-3 sm:grid-cols-6">
              <input
                value={newProdName}
                onChange={(e) => setNewProdName(e.target.value)}
                placeholder="Product Name (e.g. LG 1.5T AC)"
                className="sm:col-span-2 rounded-xl border border-[#584632]/20 bg-white text-[#2D2116] placeholder-[#7c6658] px-3 py-2 text-xs"
              />
              <input
                value={newProdBrand}
                onChange={(e) => setNewProdBrand(e.target.value)}
                placeholder="Brand"
                className="rounded-xl border border-[#584632]/20 bg-white text-[#2D2116] placeholder-[#7c6658] px-3 py-2 text-xs"
              />
              <select
                value={newProdCategory}
                onChange={(e) => setNewProdCategory(e.target.value)}
                className="rounded-xl border border-[#584632]/20 bg-white text-[#2D2116] px-3 py-2 text-xs"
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
                className="rounded-xl border border-[#584632]/20 bg-white text-[#2D2116] placeholder-[#7c6658] px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#584632] px-3 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-[#1a3666] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Add Product
              </button>
            </form>

            {products.map((p: any) => (
              <div key={p.id} className="nd-3d-card rounded-2xl p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase text-[#8c6419]">
                    {p.brand} {p.moderationStatus ? `· Status: ${p.moderationStatus}` : ''}
                  </p>
                  <p className="font-bold text-[#584632]">{p.name}</p>
                  <p className="text-xs font-semibold text-[#6E5A47] tabular-nums">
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
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                    p.available
                      ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border border-rose-200 text-rose-700'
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
            <form onSubmit={handleUploadReel} className="nd-3d-card rounded-2xl p-5 grid gap-3 sm:grid-cols-3">
              <input
                value={newReelCaption}
                onChange={(e) => setNewReelCaption(e.target.value)}
                placeholder="Reel Caption (e.g. Summer AC Deal)"
                className="rounded-xl border border-[#584632]/20 bg-white text-[#2D2116] placeholder-[#7c6658] px-3 py-2 text-xs"
              />
              <input
                value={newReelUrl}
                onChange={(e) => setNewReelUrl(e.target.value)}
                placeholder="Video URL / Storage Path"
                className="rounded-xl border border-[#584632]/20 bg-white text-[#2D2116] placeholder-[#7c6658] px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#584632] px-4 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-[#1a3666] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Submit Reel for Approval
              </button>
            </form>
            <div className="nd-3d-card rounded-2xl p-5 text-xs text-[#6E5A47]">
              Submitted ~10s 9:16 reels go into Admin Moderation (<code className="font-mono text-[#584632]">moderation_status = &apos;pending&apos;</code>) and appear on Customer Reels automatically once approved.
            </div>
          </div>
        )}

        {(tab === 'leads' || tab === 'settings') && (
          <div className="nd-3d-card rounded-2xl p-6 space-y-3">
            <h2 className="font-serif text-lg font-semibold text-[#584632] capitalize">{tab} Workspace Ready</h2>
            <p className="text-xs text-[#6E5A47]">
              {tab === 'leads' && 'Incoming WhatsApp and Needora product reservation enquiries directed to your physical store.'}
              {tab === 'settings' && 'Manage Google Authenticator AAL2 credentials, GSTIN display, and business pause status (/merchant/deactivate).'}
            </p>
            <Link
              href={tab === 'settings' ? '/merchant/deactivate' : '/auth/mfa-setup'}
              className="inline-block rounded-xl bg-[#584632] px-4 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-[#1a3666]"
            >
              {tab === 'settings' ? 'Manage Business Visibility' : 'Configure 2FA Authenticator'}
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
