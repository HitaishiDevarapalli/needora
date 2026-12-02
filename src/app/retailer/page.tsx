'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import NeedoraLogo from '@/components/NeedoraLogo';
import GoogleMapsView from '@/components/maps/GoogleMapsView';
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
} from 'lucide-react';
import { PRODUCT_CATEGORIES } from '@/data/futuristicCatalog';

type RetailerTab =
  | 'overview'
  | 'orders'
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

  const [shopForm, setShopForm] = useState({ name: '', description: '', logo: '', coverImage: '' });
  const [locForm, setLocForm] = useState({ address: '', locality: '', city: 'Vijayawada', latitude: 16.5062, longitude: 80.648 });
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
              city: json.shop.branch.city || 'Vijayawada',
              latitude: json.shop.branch.latitude ?? 16.5062,
              longitude: json.shop.branch.longitude ?? 80.648,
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
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-xs text-navy-900 font-semibold gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-brand-500" /> Loading Retailer Partner Dashboard...
      </div>
    );
  }

  if (authError) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-7 text-center space-y-4">
          <NeedoraLogo variant="light" size="md" className="mx-auto" />
          <h1 className="font-display text-lg font-bold text-navy-900">Retailer Partner Access</h1>
          <p className="text-xs text-slate-600">{authError}</p>
          <div className="flex flex-col gap-2 pt-2">
            <Link href="/partner/retailer" className="py-2.5 rounded-xl bg-navy-900 text-white text-xs font-semibold">
              Apply to Become a Retailer Partner
            </Link>
            <Link href="/profile" className="py-2 rounded-xl border border-slate-200 text-xs font-semibold text-navy-900">
              Switch to Customer Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const stats = data?.stats || {};
  const sidebarItems: { id: RetailerTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'orders', label: 'Orders', icon: ShoppingBag },
    { id: 'shop-profile', label: 'Shop Profile & Hours', icon: Store },
    { id: 'shop-location', label: 'Shop Location (Maps)', icon: MapPin },
    { id: 'products', label: 'Product Management', icon: Package },
    { id: 'reels', label: 'Shop & Product Reels', icon: Clapperboard },
    { id: 'enquiries', label: 'Customer Enquiries', icon: MessageSquare },
    { id: 'kyc', label: 'Verification & Agreement', icon: ShieldCheck },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-navy-900 text-white text-xs font-semibold shadow-xl">
          {toast}
        </div>
      )}

      {/* Retailer Left Sidebar */}
      <aside className="lg:w-64 bg-white border-r border-slate-200 flex flex-col justify-between shrink-0">
        <div>
          <div className="h-16 px-4 border-b border-slate-100 flex items-center justify-between">
            <Link href="/">
              <NeedoraLogo variant="light" size="sm" />
            </Link>
            <span className="px-2 py-0.5 rounded bg-brand-50 text-brand-700 text-[10px] font-bold">
              RETAILER
            </span>
          </div>
          <nav className="p-3 space-y-1">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                    active ? 'bg-navy-900 text-white' : 'text-navy-800 hover:bg-slate-100'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-brand-400' : 'text-slate-500'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-3 border-t border-slate-100 space-y-2">
          <Link
            href="/profile"
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-navy-900 hover:bg-slate-50"
          >
            <ArrowRightLeft className="w-3.5 h-3.5 text-brand-500" />
            <span>Switch to Customer</span>
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white rounded-2xl border border-slate-200 p-5">
          <div>
            <div className="text-xs text-slate-500">Approved Store Workspace</div>
            <h1 className="font-display text-xl font-bold text-navy-900">
              {data?.shop?.name || 'Retailer Partner Portal'}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={data?.shop?.status || 'active'} />
            <StatusBadge status={data?.shop?.kycStatus || 'verified'} />
          </div>
        </div>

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
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-navy-900">
              Incoming Shop Orders
            </h2>
            {(data?.orders || []).length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">No orders placed for your shop yet.</div>
            ) : (
              <div className="space-y-3">
                {data.orders.map((o: any) => (
                  <div key={o.id} className="rounded-xl border border-slate-200 p-4 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-navy-900">Order #{o.orderNumber}</span>
                        <span className="text-slate-500 ml-2">
                          {o.customerName} ({o.customerPhone}) &bull; {o.deliveryAddress}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={o.status} />
                        <span className="font-bold text-navy-900">
                          ₹{Number(o.totalAmount).toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                    <div className="text-slate-600">
                      {(o.items || []).map((it: any) => `${it.productName} × ${it.quantity}`).join(', ')}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => updateOrderStatus(o.id, 'accepted')} className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 font-semibold cursor-pointer">Accept</button>
                      <button type="button" onClick={() => updateOrderStatus(o.id, 'packed')} className="px-3 py-1.5 rounded-lg bg-navy-50 text-navy-900 font-semibold cursor-pointer">Packed</button>
                      <button type="button" onClick={() => updateOrderStatus(o.id, 'out_for_delivery')} className="px-3 py-1.5 rounded-lg bg-brand-50 text-brand-700 font-semibold cursor-pointer">Out for Delivery</button>
                      <button type="button" onClick={() => updateOrderStatus(o.id, 'delivered')} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer">Delivered</button>
                      <button type="button" onClick={() => updateOrderStatus(o.id, 'rejected')} className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 font-semibold cursor-pointer">Reject</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'shop-profile' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 text-xs">
            <h2 className="font-display text-base font-bold text-navy-900">Shop Profile &amp; Business Images</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input type="text" placeholder="Shop Name" value={shopForm.name} onChange={(e) => setShopForm({ ...shopForm, name: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-200" />
              <input type="text" placeholder="Logo URL" value={shopForm.logo} onChange={(e) => setShopForm({ ...shopForm, logo: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-200" />
              <input type="text" placeholder="Cover Image URL" value={shopForm.coverImage} onChange={(e) => setShopForm({ ...shopForm, coverImage: e.target.value })} className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-200" />
              <textarea rows={3} placeholder="Shop Description" value={shopForm.description} onChange={(e) => setShopForm({ ...shopForm, description: e.target.value })} className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-200" />
            </div>
            <button type="button" onClick={() => runAction('update_shop_profile', data?.shop?.id, shopForm)} className="px-5 py-2.5 rounded-xl bg-navy-900 text-white font-semibold cursor-pointer">
              Save Shop Profile
            </button>
          </div>
        )}

        {tab === 'shop-location' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 text-xs">
            <h2 className="font-display text-base font-bold text-navy-900">Shop Google Maps Location</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input type="text" placeholder="Address" value={locForm.address} onChange={(e) => setLocForm({ ...locForm, address: e.target.value })} className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-200" />
              <input type="text" placeholder="City" value={locForm.city} onChange={(e) => setLocForm({ ...locForm, city: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-200" />
            </div>
            <GoogleMapsView
              mode="picker"
              heightClass="h-64"
              selectedLocation={locForm}
              onLocationChange={(loc) => setLocForm((prev) => ({ ...prev, ...loc }))}
            />
            <button type="button" onClick={() => runAction('update_shop_location', data?.shop?.id, locForm)} className="px-5 py-2.5 rounded-xl bg-navy-900 text-white font-semibold cursor-pointer">
              Save Coordinates to Storefront Map
            </button>
          </div>
        )}

        {tab === 'products' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 text-xs">
              <h2 className="font-display text-base font-bold text-navy-900">Add Product to Store Catalog</h2>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <input type="text" placeholder="Product Name *" value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-200" />
                <input type="text" placeholder="Brand" value={productForm.brand} onChange={(e) => setProductForm({ ...productForm, brand: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-200" />
                <input type="text" placeholder="Model" value={productForm.modelName} onChange={(e) => setProductForm({ ...productForm, modelName: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-200" />
                <select value={productForm.categorySlug} onChange={(e) => setProductForm({ ...productForm, categorySlug: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-200 bg-white">
                  {PRODUCT_CATEGORIES.map((pc) => (
                    <option key={pc.id}>{pc.name}</option>
                  ))}
                </select>
                <input type="number" placeholder="Selling Price ₹ *" value={productForm.sellingPrice} onChange={(e) => setProductForm({ ...productForm, sellingPrice: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-200" />
                <input type="number" placeholder="Original Price ₹" value={productForm.originalPrice} onChange={(e) => setProductForm({ ...productForm, originalPrice: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-200" />
                <input type="number" placeholder="Stock Qty *" value={productForm.stockQuantity} onChange={(e) => setProductForm({ ...productForm, stockQuantity: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-200" />
                <button
                  type="button"
                  onClick={() => {
                    runAction('create_product', undefined, productForm);
                    setProductForm({ ...productForm, name: '', sellingPrice: '', originalPrice: '' });
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-brand-500 hover:bg-brand-600 text-white font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Product
                </button>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3 text-xs">
              <h3 className="font-display text-base font-bold text-navy-900">Your Products</h3>
              {(data?.products || []).length === 0 ? (
                <div className="py-8 text-center text-slate-500">No products added yet.</div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {data.products.map((p: any) => (
                    <div key={p.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="font-bold text-navy-900">{p.name}</div>
                        <div className="text-slate-500">
                          ₹{p.indicativePrice || 0} &bull; Stock: {p.stockQuantity} &bull; {p.categorySlug}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={p.listingStatus} />
                        <StatusBadge status={p.availabilityStatus} />
                        <button
                          type="button"
                          onClick={() =>
                            runAction('update_product', p.id, {
                              availabilityStatus: p.availabilityStatus === 'available' ? 'out_of_stock' : 'available',
                              stockQuantity: p.availabilityStatus === 'available' ? 0 : 15,
                            })
                          }
                          className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 font-semibold cursor-pointer"
                        >
                          Toggle Stock
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(p.id)}
                          className="p-1.5 rounded bg-rose-50 text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'reels' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 text-xs">
            <h2 className="font-display text-base font-bold text-navy-900">Upload Shop or Product Reel</h2>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input type="text" placeholder="Reel Caption *" value={reelForm.caption} onChange={(e) => setReelForm({ ...reelForm, caption: e.target.value })} className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-200" />
              <select value={reelForm.reelType} onChange={(e) => setReelForm({ ...reelForm, reelType: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-200 bg-white">
                <option value="shop">Shop Reel</option>
                <option value="product">Product Reel</option>
              </select>
              <input type="url" placeholder="Video URL *" value={reelForm.videoUrl} onChange={(e) => setReelForm({ ...reelForm, videoUrl: e.target.value })} className="sm:col-span-3 px-3 py-2 rounded-lg border border-slate-200" />
              <button type="button" onClick={() => runAction('upload_reel', undefined, reelForm)} className="px-4 py-2 rounded-lg bg-navy-900 text-white font-semibold cursor-pointer">
                Upload Reel
              </button>
            </div>
            <div className="divide-y divide-slate-100 pt-2">
              {(data?.reels || []).map((r: any) => (
                <div key={r.id} className="py-2.5 flex items-center justify-between">
                  <span className="font-semibold text-navy-900">{r.caption} ({r.reelType})</span>
                  <StatusBadge status={r.publicationStatus} />
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'enquiries' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3 text-xs">
            <h2 className="font-display text-base font-bold text-navy-900">Customer Enquiries</h2>
            {(data?.enquiries || []).length === 0 ? (
              <div className="py-8 text-center text-slate-500">No enquiries received yet.</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {data.enquiries.map((e: any) => (
                  <div key={e.id} className="py-3 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-navy-900">{e.requirement}</div>
                      <div className="text-slate-500">Ref: {e.enquiryRef}</div>
                    </div>
                    <StatusBadge status={e.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'kyc' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3 text-xs">
            <h2 className="font-display text-base font-bold text-navy-900">Verification &amp; Partner Agreement</h2>
            <p className="text-slate-600">
              Admin-controlled verification flags cannot be edited by partner accounts. Keep GSTIN and shop licenses updated.
            </p>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <div><strong>KYC Status:</strong> {data?.shop?.kycStatus}</div>
              <div><strong>GSTIN:</strong> {data?.shop?.gstin || 'Not Provided'}</div>
              <div><strong>Storefront URL:</strong> /businesses/{data?.shop?.id}</div>
            </div>
          </div>
        )}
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
