'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import OwnerReels from '@/components/OwnerReels';
import OwnerProfile from '@/components/OwnerProfile';
import OwnerCatalog from '@/components/OwnerCatalog';
import OwnerEnquiries from '@/components/OwnerEnquiries';
import OfflineCustomerRecords from '@/components/OfflineCustomerRecords';
import NeedoraLogo from '@/components/NeedoraLogo';
import PartnerAccessGate from '@/components/PartnerAccessGate';
import GoogleMapsView from '@/components/maps/GoogleMapsView';
import MediaUpload from '@/components/MediaUpload';
import Dashboard3DBanner from '@/components/ui/Dashboard3DBanner';
import AiStorefrontThreeSteps from '@/components/AiStorefrontThreeSteps';
import { STOREFRONT_TEMPLATES, type PublishedAiStorefront } from '@/lib/storefrontTemplates';
import {
  KpiStatCard,
  StatusBadge,
  ConfirmActionDialog,
} from '@/components/admin/AdminUiPrimitives';
import {
  LayoutDashboard,
  ShoppingBag,
  Store,
  MapPin,
  Package,
  Plus,
  Clapperboard,
  MessageSquare,
  Bell,
  ShieldCheck,
  ArrowRightLeft,
  Loader2,
  Trash2,
  CheckCircle2,
  XCircle,
  Eye,
  Heart,
  Users,
  LogOut,
  Sparkles,
} from 'lucide-react';
import { performClientSignOut } from '@/lib/auth/clientSignOut';
import { PRODUCT_CATEGORIES } from '@/lib/catalog/taxonomy';

type RetailerTab =
  | 'overview'
  | 'storefront-builder'
  | 'orders'
  | 'offline-customers'
  | 'shop-profile'
  | 'shop-location'
  | 'products'
  | 'reels'
  | 'enquiries'
  | 'kyc';

const BUSINESS_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

type BusinessHours = Record<string, { open: string; close: string; isClosed: boolean }>;
const DEFAULT_BUSINESS_HOURS: BusinessHours = Object.fromEntries(
  BUSINESS_DAYS.map((day, index) => [String(index), { open: '09:00', close: '21:00', isClosed: index === 0 }])
);

export default function RetailerPartnerDashboard() {
  const [tab, setTab] = useState<RetailerTab>('overview');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [savingStorefront, setSavingStorefront] = useState(false);
  const [showPendingKyc, setShowPendingKyc] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    await performClientSignOut('/login');
  };

  const [shopForm, setShopForm] = useState({
    name: '',
    description: '',
    logo: '',
    coverImage: '',
    websiteUrl: '',
    templateId: STOREFRONT_TEMPLATES[0].id,
  });
  const [locForm, setLocForm] = useState({ address: '', locality: '', city: 'Nidamanuru', latitude: 16.4326, longitude: 80.6542 });
  const [productForm, setProductForm] = useState({
    name: '',
    brand: '',
    modelName: '',
    categorySlug: PRODUCT_CATEGORIES[0].name,
    description: '',
    sellingPrice: '',
    originalPrice: '',
    stockQuantity: '15',
  });
  const [reelForm, setReelForm] = useState({ caption: '', reelType: 'product', videoUrl: '' });
  const [businessHours, setBusinessHours] = useState<BusinessHours>(DEFAULT_BUSINESS_HOURS);
  const [temporarilyClosed, setTemporarilyClosed] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/retailer/dashboard', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) {
        setAuthError(json.error || 'Retailer access restricted.');
      } else {
        setData(json);
        if (json.shop) {
          const published = await fetch('/api/storefronts/published', { cache: 'no-store' })
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null);
          const mine = (published?.storefronts as PublishedAiStorefront[] | undefined)?.find((row) => row.retailerId === json.shop.id);
          setShopForm({
            name: json.shop.name || '',
            description: json.shop.description || '',
            logo: json.shop.logo || '',
            coverImage: json.shop.coverImage || '',
            websiteUrl: json.shop.websiteUrl || mine?.websiteUrl || '',
            templateId: mine?.templateId || STOREFRONT_TEMPLATES[0].id,
          });
          if (json.shop.branch) {
            setLocForm({
              address: json.shop.branch.address || '',
              locality: json.shop.branch.locality || '',
              city: json.shop.branch.city || 'Nidamanuru',
              latitude: json.shop.branch.latitude ?? 16.4326,
              longitude: json.shop.branch.longitude ?? 80.6542,
            });
          }
          const savedHours = json.shop.businessHours;
          if (savedHours && typeof savedHours === 'object') {
            setBusinessHours({ ...DEFAULT_BUSINESS_HOURS, ...savedHours });
          }
          setTemporarilyClosed(Boolean(json.shop.temporarilyClosed));
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const runAction = async (action: string, targetId: string | undefined, payload: Record<string, unknown>) => {
    const res = await fetch('/api/retailer/dashboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, targetId, payload }),
    });
    const json = await res.json();
    showToast(json.message || json.error || 'Updated');
    if (res.ok) loadData();
  };

  const publishStorefront = async (payload: {
    shopName: string;
    logoUrl: string | null;
    description: string;
    websiteUrl: string;
    templateId: string;
    addedProducts: { name: string; price: string; image?: string }[];
  }): Promise<string | null> => {
    const priced = payload.addedProducts.map((prod) => ({ ...prod, amount: Number(String(prod.price).replace(/[^0-9.]/g, '')) }));
    const unpriced = priced.find((prod) => !(prod.amount > 0));
    if (unpriced) return `Add a price for “${unpriced.name}” first.`;
    setSavingStorefront(true);
    try {
      const updatedProfile = {
        ...shopForm,
        name: payload.shopName?.trim() || shopForm.name || data?.shop?.name || '',
        logo: payload.logoUrl ?? shopForm.logo,
        description: payload.description.trim() || shopForm.description,
        websiteUrl: payload.websiteUrl ?? shopForm.websiteUrl,
        templateId: payload.templateId || shopForm.templateId || STOREFRONT_TEMPLATES[0].id,
      };
      const res = await fetch('/api/retailer/dashboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_shop_profile',
          targetId: data?.shop?.id,
          payload: updatedProfile,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        return json.error || 'Unable to save storefront.';
      }
      const failed: string[] = [];
      for (const prod of priced) {
        const numericPrice = prod.amount;
        const safeImagePath = prod.image && !prod.image.startsWith('data:') ? [prod.image] : [];
        const created = await fetch('/api/retailer/dashboard', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'create_product',
            targetId: data?.shop?.id,
            payload: {
              name: prod.name,
              categorySlug: data?.shop?.category || PRODUCT_CATEGORIES[0].name,
              description: updatedProfile.description || prod.name,
              sellingPrice: numericPrice,
              originalPrice: numericPrice,
              stockQuantity: 15,
              image_paths: safeImagePath,
            },
          }),
        }).catch(() => null);
        if (!created?.ok) failed.push(prod.name);
      }

      const publishedPayload = {
        id: data?.shop?.id || `retailer-${updatedProfile.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        shopName: updatedProfile.name,
        description: updatedProfile.description,
        websiteUrl: updatedProfile.websiteUrl || '',
        logoUrl: updatedProfile.logo || null,
        templateId: updatedProfile.templateId,
        city: data?.shop?.branch?.city || 'Nidamanuru',
        category: data?.shop?.category || 'Local Store',
        products: [
          ...payload.addedProducts,
          ...(data?.products || []).slice(0, 3).map((p: any) => ({
            name: p.name || p.product_name || 'Product',
            price: `₹${Number(p.sellingPrice ?? p.base_price ?? 0).toLocaleString('en-IN')}`,
            image: p.imageUrl || p.image_url || undefined,
          })),
        ].slice(0, 6),
        publishedAt: new Date().toISOString(),
      };

      const pubRes = await fetch('/api/storefronts/published', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(publishedPayload),
      }).catch(() => null);

      setShopForm(updatedProfile);
      await loadData();
      if (!pubRes?.ok) {
        const problem = await pubRes?.json().catch(() => null);
        return `Your shop details were saved, but the storefront wasn’t published. ${problem?.error || 'Please try again.'}`;
      }
      if (failed.length) return `Published, but these products weren’t saved: ${failed.join(', ')}.`;
      showToast('Storefront saved and published.');
      return null;
    } catch {
      return 'Unable to reach Needora. Check your connection and try again.';
    } finally {
      setSavingStorefront(false);
    }
  };

  const updateOrderStatus = async (orderId: string, status: string) => {
    const res = await fetch('/api/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, status }),
    });
    const json = await res.json();
    showToast(json.message || json.error || 'Order updated');
    if (res.ok) loadData();
  };

  if (loading) {
    return (
      <div className="premium-site min-h-screen bg-white flex items-center justify-center text-xs text-[#062B2A] font-semibold gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-[#062B2A]" /> Loading Retailer Partner Dashboard...
      </div>
    );
  }

  if (authError || !data?.shop) {
    return (
      <PartnerAccessGate
        kind="retailer"
        message={authError}
        signingOut={signingOut}
        onSignOut={() => void handleSignOut()}
      />
    );
  }

  if (!data.shop.verified) {
    if (showPendingKyc) {
      return (
        <div className="min-h-[100dvh] bg-[#F5F8F6] text-[#062B2A]">
          <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#062B2A]/12">
            <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <NeedoraLogo variant="horizontal" size="sm" />
                <span className="hidden sm:inline-block px-2 py-0.5 rounded-md bg-[#F5F8F6] text-[#095A54] text-[10px] font-bold uppercase tracking-wider">
                  Retailer Partner KYC
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowPendingKyc(false)}
                  className="px-3 py-1.5 rounded-xl border border-[#062B2A]/20 bg-white text-xs font-semibold text-[#062B2A] hover:bg-[#F5F8F6] cursor-pointer transition"
                >
                  Back to Status
                </button>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  disabled={signingOut}
                  className="px-3 py-1.5 rounded-xl border border-blue-200 bg-blue-50 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-60 cursor-pointer transition"
                >
                  Sign out
                </button>
              </div>
            </div>
          </header>
          <main className="max-w-5xl mx-auto px-4 py-6">
            <OwnerProfile kind="retailer" />
          </main>
        </div>
      );
    }

    return (
      <PartnerAccessGate
        kind="retailer"
        mode="pending"
        status={data.shop.kycStatus || data.shop.status}
        partnerName={data.shop.name}
        signingOut={signingOut}
        onSignOut={() => void handleSignOut()}
        onOpenKyc={() => setShowPendingKyc(true)}
        onRefresh={() => void loadData()}
      />
    );
  }

  const stats = data?.stats || {};
  const countsMap: Partial<Record<RetailerTab, number>> = {
    orders: stats.ordersCount || 0,
    enquiries: stats.customerEnquiries || 0,
  };
  const sidebarItems: { id: RetailerTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'storefront-builder', label: '3-Step Storefront', icon: Sparkles },
    { id: 'orders', label: 'Orders', icon: ShoppingBag },
    { id: 'offline-customers', label: 'Offline Customer Info', icon: Users },
    { id: 'shop-profile', label: 'Shop Profile & Hours', icon: Store },
    { id: 'shop-location', label: 'Shop Location (Maps)', icon: MapPin },
    { id: 'products', label: 'Product Management', icon: Package },
    { id: 'reels', label: 'Shop & Product Reels', icon: Clapperboard },
    { id: 'enquiries', label: 'Customer Enquiries', icon: MessageSquare },
    { id: 'kyc', label: 'Verification & Agreement', icon: ShieldCheck },
  ];

  return (
    <div className="premium-site min-h-screen bg-white text-[#062B2A] flex flex-col lg:flex-row">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-[#062B2A] text-white text-xs font-semibold shadow-2xl">
          {toast}
        </div>
      )}

      {/* Retailer Left Sidebar — horizontal scrollable bar on mobile/tablet, fixed sidebar on laptop/desktop */}
      <aside className="nd-3d-sidebar w-full lg:w-64 lg:min-h-screen lg:sticky lg:top-0 flex flex-col justify-between shrink-0 text-[#062B2A] border-b lg:border-b-0">
        <div>
          <div className="h-14 lg:h-16 px-4 border-b border-[rgba(6,43,42,0.16)] flex items-center justify-between gap-2">
            <Link href="/">
              <NeedoraLogo variant="horizontal" size="sm" />
            </Link>
            <span className="px-2 py-0.5 rounded-md bg-[#F5F8F6] text-[#062B2A] text-[10px] font-bold tracking-wider shrink-0">
              RETAILER
            </span>
          </div>
          <nav className="nd-partner-nav p-2.5 lg:p-3 flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-x-visible">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  aria-pressed={active}
                  className={`shrink-0 lg:shrink lg:w-full flex items-center justify-between gap-2 px-3 py-2 lg:py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer transition-all ${
                    active
                      ? 'bg-[#062B2A] text-white shadow-sm'
                      : 'text-[#062B2A] hover:bg-[#F5F8F6] hover:text-[#062B2A]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-[#062B2A]'}`} />
                    <span>{item.label}</span>
                  </span>
                  {Number(countsMap[item.id] || 0) > 0 && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                        active ? 'bg-white/20 text-white' : 'bg-[#F5F8F6] text-[#062B2A]'
                      }`}
                    >
                      {countsMap[item.id]}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-2.5 lg:p-3 border-t border-[rgba(6,43,42,0.16)] flex flex-wrap lg:flex-col gap-2">
          <Link
            href="/"
            className="flex-1 lg:flex-none lg:w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#062B2A]/25 bg-[#F5F8F6] text-xs font-semibold text-[#062B2A] hover:bg-[#062B2A] hover:text-white transition whitespace-nowrap"
          >
            <span>Back to Storefront</span>
          </Link>
          <Link
            href="/profile"
            className="flex-1 lg:flex-none lg:w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#062B2A] bg-white text-xs font-semibold text-[#062B2A] hover:bg-[#062B2A] hover:text-white transition whitespace-nowrap"
          >
            <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" />
            <span>Switch to Customer</span>
          </Link>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            disabled={signingOut}
            className="flex-1 lg:flex-none lg:w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-blue-200 bg-blue-50 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-60 cursor-pointer transition whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>{signingOut ? 'Signing out...' : 'Sign out'}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="nd-perspective flex-1 min-w-0 p-4 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
        <Dashboard3DBanner
          eyebrow={data?.shop?.verified ? 'APPROVED STORE WORKSPACE' : 'REGISTERED STORE WORKSPACE'}
          title={data?.shop?.name || 'Retailer Partner Portal'}
          subtitle="Manage incoming orders, offline walk-in POS records, catalog products, 9:16 reels, and customer enquiries."
          badgeText={data?.shop?.kycStatus || 'pending'}
          accent="mint"
          icon={<Store className="w-6 h-6" />}
          rightSlot={
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={data?.shop?.status || 'active'} />
              <StatusBadge status={data?.shop?.kycStatus || 'pending'} />
            </div>
          }
        />

        {!data?.shop?.verified && (
          <div className="nd-3d-surface rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="text-[#546C68]">
              <strong className="text-[#062B2A]">KYC Status: {data?.shop?.kycStatus || 'pending'}.</strong>{' '}
              Admin verification is required before your store &amp; products publish publicly to customers. You can review or update your application &amp; KYC anytime.
            </div>
            <button
              type="button"
              onClick={() => setTab('kyc')}
              className="nd-3d-gold-btn rounded-xl px-3.5 py-2 font-bold cursor-pointer"
            >
              View / Update KYC
            </button>
          </div>
        )}

        {tab === 'overview' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiStatCard label="Total Shop Views" value={stats.shopViews || 0} icon={Eye} tone="navy" />
            <KpiStatCard label="Product Listings" value={stats.productListings || 0} icon={Package} tone="orange" onClick={() => setTab('products')} />
            <KpiStatCard label="Orders Received" value={stats.ordersCount || 0} icon={ShoppingBag} tone="emerald" onClick={() => setTab('orders')} />
            <KpiStatCard label="Customer Enquiries" value={stats.customerEnquiries || 0} icon={MessageSquare} tone="sky" onClick={() => setTab('enquiries')} />
            <KpiStatCard label="Total Product Views" value={stats.productViews || 0} icon={Eye} tone="navy" />
            <KpiStatCard label="Total Reel Views" value={stats.reelViews || 0} icon={Clapperboard} tone="orange" onClick={() => setTab('reels')} />
            <KpiStatCard label="Saved / Favourited" value={stats.savedCount || 0} icon={Heart} tone="sky" />
            <KpiStatCard label="Notifications" value={(data?.notifications || []).length} icon={Bell} tone="emerald" />
          </div>
        )}

        {tab === 'storefront-builder' && (
          <AiStorefrontThreeSteps
            embedded
            partnerStore={{
              shopName: shopForm.name || data?.shop?.name || 'Your Store',
              logoUrl: shopForm.logo || data?.shop?.logo || '',
              description: shopForm.description || data?.shop?.description || '',
              websiteUrl: shopForm.websiteUrl || data?.shop?.websiteUrl || '',
              templateId: shopForm.templateId || STOREFRONT_TEMPLATES[0].id,
              products: (data?.products || []).slice(0, 3).map((p: any) => ({
                name: p.name || p.product_name || 'Product',
                price: `₹${Number(p.sellingPrice ?? p.base_price ?? 0).toLocaleString('en-IN')}`,
                image: p.imageUrl || p.image_url || undefined,
              })),
              saving: savingStorefront,
              onPublishStorefront: publishStorefront,
            }}
          />
        )}

        {tab === 'orders' && (
          <div className="nd-3d-surface rounded-2xl p-6 space-y-4">
            <h2 className="font-serif text-lg font-semibold text-[#062B2A]">
              Incoming Shop Orders
            </h2>
            {(data?.orders || []).length === 0 ? (
              <div className="py-8 text-center text-xs text-[#546C68]">No orders placed for your shop yet.</div>
            ) : (
              <div className="space-y-3">
                {data.orders.map((o: any) => (
                  <div key={o.id} className="rounded-xl border border-[#062B2A]/15 bg-[#FFFFFF] p-4 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-[#062B2A]">Order #{o.orderNumber}</span>
                        <span className="text-[#546C68] ml-2">
                          {o.customerName} ({o.customerPhone}) &bull; {o.deliveryAddress}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={o.status} />
                        <span className="font-bold text-[#062B2A] tabular-nums">
                          ₹{Number(o.totalAmount).toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                    <div className="text-[#2C4643]">
                      {(o.items || []).map((it: any) => `${it.productName} × ${it.quantity}`).join(', ')}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => updateOrderStatus(o.id, 'accepted')} className="px-3 py-1.5 rounded-lg bg-[#062B2A] text-[#FFFFFF] font-semibold cursor-pointer">Accept</button>
                      <button type="button" onClick={() => updateOrderStatus(o.id, 'packed')} className="px-3 py-1.5 rounded-lg bg-[#F5F8F6] border border-[#062B2A]/20 text-[#062B2A] font-semibold cursor-pointer">Packed</button>
                      <button type="button" onClick={() => updateOrderStatus(o.id, 'out_for_delivery')} className="px-3 py-1.5 rounded-lg bg-[#F5F8F6] text-[#095A54] border border-[#0B7268]/45 font-semibold cursor-pointer">Out for Delivery</button>
                      <button type="button" onClick={() => updateOrderStatus(o.id, 'delivered')} className="px-3 py-1.5 rounded-lg bg-blue-700 text-white font-bold cursor-pointer">Delivered</button>
                      <button type="button" onClick={() => updateOrderStatus(o.id, 'rejected')} className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 font-semibold cursor-pointer">Reject</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'shop-profile' && (
          <div className="nd-3d-surface rounded-2xl p-6 space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-lg font-semibold text-[#062B2A]">Shop Profile &amp; Business Images</h2>
              <button
                type="button"
                onClick={() => setTab('storefront-builder')}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#062B2A] px-3.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#0B7268] transition cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Open 3-Step Storefront Builder</span>
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input type="text" placeholder="Shop Name" value={shopForm.name} onChange={(e) => setShopForm({ ...shopForm, name: e.target.value })} className="sm:col-span-2 px-3 py-2.5 rounded-xl border border-[#062B2A]/20 bg-white text-[#2C4643]" />
              <input type="url" placeholder="Store Website URL (optional, e.g. https://yourstore.com)" value={shopForm.websiteUrl} onChange={(e) => setShopForm({ ...shopForm, websiteUrl: e.target.value })} className="sm:col-span-2 px-3 py-2.5 rounded-xl border border-[#062B2A]/20 bg-white text-[#2C4643]" />
              <div className="space-y-2 rounded-xl border border-[#062B2A]/15 bg-[#FFFFFF] p-3">
                <MediaUpload
                  purpose="image"
                  label="Upload Shop Logo"
                  onUploaded={({ url }) => setShopForm((prev) => ({ ...prev, logo: url }))}
                />
                {shopForm.logo && (
                  <img src={shopForm.logo} alt="Shop logo" className="h-14 w-14 rounded-lg object-cover border border-[#062B2A]/20" />
                )}
              </div>
              <div className="space-y-2 rounded-xl border border-[#062B2A]/15 bg-[#FFFFFF] p-3">
                <MediaUpload
                  purpose="image"
                  label="Upload Storefront Cover Image"
                  onUploaded={({ url }) => setShopForm((prev) => ({ ...prev, coverImage: url }))}
                />
                {shopForm.coverImage && (
                  <img src={shopForm.coverImage} alt="Shop cover" className="h-14 w-28 rounded-lg object-cover border border-[#062B2A]/20" />
                )}
              </div>
              <textarea rows={3} placeholder="Shop Description" value={shopForm.description} onChange={(e) => setShopForm({ ...shopForm, description: e.target.value })} className="sm:col-span-2 px-3 py-2.5 rounded-xl border border-[#062B2A]/20 bg-white text-[#2C4643]" />
            </div>
            <div className="rounded-xl border border-[#BFD0CB] bg-white p-4">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-[#2C4643]">Business Hours</h3>
                  <p className="mt-1 text-[11px] text-[#546C68]">Times use your shop&apos;s local timezone.</p>
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold text-[#062B2A]">
                  <input
                    type="checkbox"
                    checked={temporarilyClosed}
                    onChange={(event) => setTemporarilyClosed(event.target.checked)}
                    className="h-4 w-4 accent-[#062B2A]"
                  />
                  Temporarily closed
                </label>
              </div>
              <div className="grid gap-2">
                {BUSINESS_DAYS.map((day, index) => {
                  const key = String(index);
                  const hours = businessHours[key] || DEFAULT_BUSINESS_HOURS[key];
                  return (
                    <div key={day} className="grid grid-cols-[92px_1fr_1fr] items-center gap-2 rounded-lg border border-[#BFD0CB] px-3 py-2 sm:grid-cols-[120px_120px_120px_1fr]">
                      <span className="text-xs font-semibold text-[#2C4643]">{day}</span>
                      <input
                        type="time"
                        value={hours.open}
                        disabled={hours.isClosed || temporarilyClosed}
                        onChange={(event) => setBusinessHours((current) => ({
                          ...current,
                          [key]: { ...hours, open: event.target.value },
                        }))}
                        className="rounded-lg border border-[#BFD0CB] px-2 py-1.5 text-xs disabled:bg-[#F5F8F6]"
                      />
                      <input
                        type="time"
                        value={hours.close}
                        disabled={hours.isClosed || temporarilyClosed}
                        onChange={(event) => setBusinessHours((current) => ({
                          ...current,
                          [key]: { ...hours, close: event.target.value },
                        }))}
                        className="rounded-lg border border-[#BFD0CB] px-2 py-1.5 text-xs disabled:bg-[#F5F8F6]"
                      />
                      <label className="flex items-center gap-2 text-[11px] font-semibold text-[#546C68]">
                        <input
                          type="checkbox"
                          checked={hours.isClosed}
                          onChange={(event) => setBusinessHours((current) => ({
                            ...current,
                            [key]: { ...hours, isClosed: event.target.checked },
                          }))}
                          className="h-4 w-4 accent-[#062B2A]"
                        />
                        Closed
                      </label>
                    </div>
                  );
                })}
              </div>
            </div>
            <button type="button" onClick={() => runAction('update_shop_profile', data?.shop?.id, { ...shopForm, businessHours, temporarilyClosed })} className="nd-3d-gold-btn px-5 py-2.5 rounded-xl font-bold cursor-pointer">
              Save Shop Profile
            </button>
          </div>
        )}

        {tab === 'shop-location' && (
          <div className="nd-3d-surface rounded-2xl p-6 space-y-4 text-xs">
            <h2 className="font-serif text-lg font-semibold text-[#062B2A]">Shop OpenStreetMap Location</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input type="text" placeholder="Address" value={locForm.address} onChange={(e) => setLocForm({ ...locForm, address: e.target.value })} className="sm:col-span-2 px-3 py-2.5 rounded-xl border border-[#062B2A]/20 bg-white text-[#2C4643]" />
              <input type="text" placeholder="City" value={locForm.city} onChange={(e) => setLocForm({ ...locForm, city: e.target.value })} className="px-3 py-2.5 rounded-xl border border-[#062B2A]/20 bg-white text-[#2C4643]" />
            </div>
            <GoogleMapsView
              mode="picker"
              heightClass="h-72"
              selectedLocation={locForm}
              onLocationChange={(loc) => setLocForm((prev) => ({ ...prev, ...loc }))}
              onConfirmSave={(loc) => {
                const updated = { ...locForm, ...loc };
                setLocForm(updated);
                return runAction('update_shop_location', data?.shop?.id, updated);
              }}
            />
            <button type="button" onClick={() => runAction('update_shop_location', data?.shop?.id, locForm)} className="nd-3d-gold-btn px-5 py-2.5 rounded-xl font-bold cursor-pointer">
              Save Coordinates to Storefront Map
            </button>
          </div>
        )}

        {tab === 'offline-customers' && <OfflineCustomerRecords />}

        {tab === 'products' && <OwnerCatalog kind="product"/>}

        {tab === 'reels' && <OwnerReels kind="retailer"/>}

        {tab === 'enquiries' && data?.shop?.id && <OwnerEnquiries merchantId={data.shop.id}/>}

        {tab === 'kyc' && <OwnerProfile kind="retailer"/>}
      </main>

      <ConfirmActionDialog
        open={Boolean(confirmDeleteId)}
        title="Archive Product?"
        description="This will remove the product from customer storefront listings immediately."
        onCancel={() => setConfirmDeleteId(null)}
        onConfirm={() => {
          if (confirmDeleteId) runAction('delete_product', confirmDeleteId, {});
          setConfirmDeleteId(null);
        }}
      />
    </div>
  );
}
