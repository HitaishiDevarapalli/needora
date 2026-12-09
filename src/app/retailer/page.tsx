'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import OwnerReels from '@/components/OwnerReels';
import OwnerProfile from '@/components/OwnerProfile';
import OwnerCatalog from '@/components/OwnerCatalog';
import OwnerEnquiries from '@/components/OwnerEnquiries';
import OfflineCustomerRecords from '@/components/OfflineCustomerRecords';
import NeedoraLogo from '@/components/NeedoraLogo';
import GoogleMapsView from '@/components/maps/GoogleMapsView';
import MediaUpload from '@/components/MediaUpload';
import Dashboard3DBanner from '@/components/ui/Dashboard3DBanner';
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
} from 'lucide-react';
import { performClientSignOut } from '@/lib/auth/clientSignOut';
import { PRODUCT_CATEGORIES } from '@/data/futuristicCatalog';

type RetailerTab =
  | 'overview'
  | 'orders'
  | 'offline-customers'
  | 'shop-profile'
  | 'shop-location'
  | 'products'
  | 'reels'
  | 'enquiries'
  | 'kyc';

export default function RetailerPartnerDashboard() {
  const [tab, setTab] = useState<RetailerTab>('overview');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    await performClientSignOut('/login');
  };

  const [shopForm, setShopForm] = useState({ name: '', description: '', logo: '', coverImage: '' });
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
          setShopForm({
            name: json.shop.name || '',
            description: json.shop.description || '',
            logo: json.shop.logo || '',
            coverImage: json.shop.coverImage || '',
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
      <div className="premium-site min-h-screen bg-[#faf9f5] flex items-center justify-center text-xs text-[#182b2a] font-semibold gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-[#183f36]" /> Loading Retailer Partner Dashboard...
      </div>
    );
  }

  if (authError || !data?.shop) {
    return (
      <div className="premium-site min-h-screen bg-[#faf9f5] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-[#e5e7df] max-w-md w-full p-7 text-center space-y-4 shadow-xs">
          <NeedoraLogo variant="light" size="md" className="mx-auto" />
          <h1 className="text-lg font-bold text-[#182b2a]">Retailer Partner Dashboard</h1>
          <p className="text-xs text-[#687761]">
            {authError || 'Register your store and upload KYC details to open your Retailer Partner workspace.'}
          </p>
          <div className="flex flex-col gap-2 pt-2">
            <Link href="/partner/retailer" className="premium-button w-full">
              Apply / Manage Retailer Registration
            </Link>
            <Link href="/profile" className="py-2.5 rounded-xl border border-[#dce1d2] text-xs font-semibold text-[#182b2a] hover:bg-[#f5f4ec]">
              Back to Customer Account
            </Link>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              disabled={signingOut}
              className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-[#efd6cc] bg-[#f8e8e2]/60 text-xs font-semibold text-[#a24a35] hover:bg-[#f8e8e2] disabled:opacity-60"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{signingOut ? 'Signing out...' : 'Sign out'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const stats = data?.stats || {};
  const countsMap: Partial<Record<RetailerTab, number>> = {
    orders: stats.ordersCount || 0,
    enquiries: stats.customerEnquiries || 0,
  };
  const sidebarItems: { id: RetailerTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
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
    <div className="min-h-screen bg-[#F3EBDD] text-[#292D29] flex flex-col lg:flex-row">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-[#244B38] border border-[#C49A55]/50 text-[#FFF9F0] text-xs font-semibold shadow-xl">
          {toast}
        </div>
      )}

      {/* Retailer Left Sidebar — Unified 3D Forest Green Rail */}
      <aside className="nd-3d-sidebar lg:w-64 flex flex-col justify-between shrink-0">
        <div>
          <div className="h-16 px-4 border-b border-[#FFF9F0]/10 flex items-center justify-between">
            <Link href="/">
              <NeedoraLogo variant="dark" size="sm" />
            </Link>
            <span className="px-2 py-0.5 rounded-md bg-[#C49A55] text-[#292D29] text-[10px] font-bold tracking-wider">
              RETAILER
            </span>
          </div>
          <nav className="p-3 space-y-1.5">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                    active
                      ? 'bg-[#DDE8DC] text-[#244B38] shadow-[0_4px_0_#b7cab6,inset_0_1px_0_#FFF9F0]'
                      : 'text-[#DDE8DC] hover:bg-[#FFF9F0]/10 hover:text-[#FFF9F0] hover:translate-x-0.5'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 ${active ? 'text-[#244B38]' : 'text-[#C49A55]'}`} />
                    <span>{item.label}</span>
                  </span>
                  {Number(countsMap[item.id] || 0) > 0 && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        active ? 'bg-[#244B38] text-[#FFF9F0]' : 'bg-[#C49A55] text-[#292D29]'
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

        <div className="p-3 border-t border-[#FFF9F0]/10 space-y-2">
          <Link
            href="/profile"
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl border border-[#DDE8DC]/30 bg-[#FFF9F0]/10 text-xs font-semibold text-[#FFF9F0] hover:bg-[#FFF9F0]/20 transition"
          >
            <ArrowRightLeft className="w-3.5 h-3.5 text-[#C49A55]" />
            <span>Switch to Customer</span>
          </Link>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            disabled={signingOut}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl border border-[#C49A55]/45 bg-[#292D29]/35 text-xs font-semibold text-[#FFF9F0] hover:bg-[#292D29]/60 disabled:opacity-60 cursor-pointer transition"
          >
            <LogOut className="w-3.5 h-3.5 text-[#C49A55]" />
            <span>{signingOut ? 'Signing out...' : 'Sign out'}</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="nd-perspective flex-1 p-5 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
        <Dashboard3DBanner
          eyebrow={data?.shop?.verified ? 'APPROVED STORE WORKSPACE' : 'REGISTERED STORE WORKSPACE'}
          title={data?.shop?.name || 'Retailer Partner Portal'}
          subtitle="Manage incoming orders, offline walk-in POS records, catalog products, 9:16 reels, and customer enquiries."
          badgeText={data?.shop?.kycStatus || 'pending'}
          icon={<Store className="w-6 h-6" />}
          rightSlot={
            <div className="flex items-center gap-2">
              <StatusBadge status={data?.shop?.status || 'active'} />
              <StatusBadge status={data?.shop?.kycStatus || 'pending'} />
            </div>
          }
        />

        {!data?.shop?.verified && (
          <div className="rounded-2xl border border-[#dce1d2] bg-[#f5f4ec] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="text-[#182b2a]">
              <strong>KYC Status: {data?.shop?.kycStatus || 'pending'}.</strong>{' '}
              Admin verification is required before your store &amp; products publish publicly to customers. You can review or update your application &amp; KYC anytime.
            </div>
            <Link
              href="/partner/retailer"
              className="rounded-lg bg-[#183f36] px-3.5 py-2 font-semibold text-white hover:bg-[#285747]"
            >
              View / Update KYC
            </Link>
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

        {tab === 'orders' && (
          <div className="bg-white rounded-2xl border border-[#e5e7df] p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#182b2a]">
              Incoming Shop Orders
            </h2>
            {(data?.orders || []).length === 0 ? (
              <div className="py-8 text-center text-xs text-[#687761]">No orders placed for your shop yet.</div>
            ) : (
              <div className="space-y-3">
                {data.orders.map((o: any) => (
                  <div key={o.id} className="rounded-xl border border-[#e5e7df] bg-[#faf9f5] p-4 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-[#182b2a]">Order #{o.orderNumber}</span>
                        <span className="text-[#687761] ml-2">
                          {o.customerName} ({o.customerPhone}) &bull; {o.deliveryAddress}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={o.status} />
                        <span className="font-bold text-[#182b2a]">
                          ₹{Number(o.totalAmount).toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                    <div className="text-[#4f5d55]">
                      {(o.items || []).map((it: any) => `${it.productName} × ${it.quantity}`).join(', ')}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => updateOrderStatus(o.id, 'accepted')} className="px-3 py-1.5 rounded-lg bg-[#e6efe8] text-[#183f36] font-semibold cursor-pointer">Accept</button>
                      <button type="button" onClick={() => updateOrderStatus(o.id, 'packed')} className="px-3 py-1.5 rounded-lg bg-[#f5f4ec] border border-[#dce1d2] text-[#182b2a] font-semibold cursor-pointer">Packed</button>
                      <button type="button" onClick={() => updateOrderStatus(o.id, 'out_for_delivery')} className="px-3 py-1.5 rounded-lg bg-[#faf5e8] text-[#684f24] font-semibold cursor-pointer">Out for Delivery</button>
                      <button type="button" onClick={() => updateOrderStatus(o.id, 'delivered')} className="px-3 py-1.5 rounded-lg bg-[#183f36] text-white font-semibold cursor-pointer">Delivered</button>
                      <button type="button" onClick={() => updateOrderStatus(o.id, 'rejected')} className="px-3 py-1.5 rounded-lg bg-[#f8e8e2] text-[#a24a35] font-semibold cursor-pointer">Reject</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'shop-profile' && (
          <div className="bg-white rounded-2xl border border-[#e5e7df] p-6 space-y-4 text-xs">
            <h2 className="font-display text-base font-bold text-[#182b2a]">Shop Profile &amp; Business Images</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input type="text" placeholder="Shop Name" value={shopForm.name} onChange={(e) => setShopForm({ ...shopForm, name: e.target.value })} className="sm:col-span-2 px-3 py-2.5 rounded-xl border border-[#dce1d2]" />
              <div className="space-y-2 rounded-xl border border-[#e5e7df] bg-[#faf9f5] p-3">
                <MediaUpload
                  purpose="image"
                  label="Upload Shop Logo"
                  onUploaded={({ url }) => setShopForm((prev) => ({ ...prev, logo: url }))}
                />
                {shopForm.logo && (
                  <img src={shopForm.logo} alt="Shop logo" className="h-14 w-14 rounded-lg object-cover border border-[#dce1d2]" />
                )}
              </div>
              <div className="space-y-2 rounded-xl border border-[#e5e7df] bg-[#faf9f5] p-3">
                <MediaUpload
                  purpose="image"
                  label="Upload Storefront Cover Image"
                  onUploaded={({ url }) => setShopForm((prev) => ({ ...prev, coverImage: url }))}
                />
                {shopForm.coverImage && (
                  <img src={shopForm.coverImage} alt="Shop cover" className="h-14 w-28 rounded-lg object-cover border border-[#dce1d2]" />
                )}
              </div>
              <textarea rows={3} placeholder="Shop Description" value={shopForm.description} onChange={(e) => setShopForm({ ...shopForm, description: e.target.value })} className="sm:col-span-2 px-3 py-2.5 rounded-xl border border-[#dce1d2]" />
            </div>
            <button type="button" onClick={() => runAction('update_shop_profile', data?.shop?.id, shopForm)} className="px-5 py-2.5 rounded-xl bg-[#183f36] hover:bg-[#13322b] text-white font-semibold cursor-pointer">
              Save Shop Profile
            </button>
          </div>
        )}

        {tab === 'shop-location' && (
          <div className="bg-white rounded-2xl border border-[#e5e7df] p-6 space-y-4 text-xs">
            <h2 className="font-display text-base font-bold text-[#182b2a]">Shop Google Maps Location</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input type="text" placeholder="Address" value={locForm.address} onChange={(e) => setLocForm({ ...locForm, address: e.target.value })} className="sm:col-span-2 px-3 py-2.5 rounded-xl border border-[#dce1d2]" />
              <input type="text" placeholder="City" value={locForm.city} onChange={(e) => setLocForm({ ...locForm, city: e.target.value })} className="px-3 py-2.5 rounded-xl border border-[#dce1d2]" />
            </div>
            <GoogleMapsView
              mode="picker"
              heightClass="h-64"
              selectedLocation={locForm}
              onLocationChange={(loc) => setLocForm((prev) => ({ ...prev, ...loc }))}
              onConfirmSave={(loc) => {
                const updated = { ...locForm, ...loc };
                setLocForm(updated);
                return runAction('update_shop_location', data?.shop?.id, updated);
              }}
            />
            <button type="button" onClick={() => runAction('update_shop_location', data?.shop?.id, locForm)} className="px-5 py-2.5 rounded-xl bg-[#183f36] hover:bg-[#13322b] text-white font-semibold cursor-pointer">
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
