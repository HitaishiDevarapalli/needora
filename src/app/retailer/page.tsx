'use client';

import OwnerJobs from '@/components/jobs/OwnerJobs';
import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import ShopOrders from '@/components/orders/ShopOrders';
import OwnerReels from '@/components/OwnerReels';
import OwnerProfile from '@/components/OwnerProfile';
import OwnerCatalog from '@/components/OwnerCatalog';
import OwnerEnquiries from '@/components/OwnerEnquiries';
import OfflineCustomerRecords from '@/components/OfflineCustomerRecords';
import StatRow from '@/components/app/StatRow';
import PartnerShell, { type PartnerSection } from '@/components/app/PartnerShell';
import PartnerAccessGate from '@/components/PartnerAccessGate';
import { usePartnerNavigation } from '@/hooks/usePartnerNavigation';
import type { RetailerTab } from '@/lib/partner-navigation';
import GoogleMapsView from '@/components/maps/GoogleMapsView';
import MediaUpload from '@/components/MediaUpload';
import DashboardBanner from '@/components/ui/DashboardBanner';
import AiStorefrontThreeSteps from '@/components/AiStorefrontThreeSteps';
import { STOREFRONT_THEME, type PublishedAiStorefront } from '@/lib/storefrontTemplates';
import {
  StatusBadge,
  ConfirmActionDialog,
} from '@/components/admin/AdminUiPrimitives';
import { LayoutDashboard, Briefcase, ShoppingBag, Store, MapPin, Package, Clapperboard, MessageSquare, ShieldCheck, Loader2, Users, Sparkles } from 'lucide-react';
import { performClientSignOut } from '@/lib/auth/clientSignOut';
import { PRODUCT_CATEGORIES } from '@/lib/catalog/taxonomy';


const BUSINESS_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

type BusinessHours = Record<string, { open: string; close: string; isClosed: boolean }>;
const DEFAULT_BUSINESS_HOURS: BusinessHours = Object.fromEntries(
  BUSINESS_DAYS.map((day, index) => [String(index), { open: '09:00', close: '21:00', isClosed: index === 0 }])
);

export default function Page() {
  return (
    <Suspense>
      <RetailerPartnerDashboard />
    </Suspense>
  );
}

function RetailerPartnerDashboard() {
  const router = useRouter();
  // Each section has its own address, so links, refresh and Back open the right one.
  const { tab, setTab } = usePartnerNavigation('retailer');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [savingStorefront, setSavingStorefront] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    await performClientSignOut('/login?next=/retailer');
  };

  const [shopForm, setShopForm] = useState({
    name: '',
    description: '',
    logo: '',
    coverImage: '',
    websiteUrl: '',
    templateId: STOREFRONT_THEME.id,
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

  // A quiet reload keeps the page, and what is open on it, in place.
  const loadData = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/retailer/dashboard', { cache: 'no-store' });
      const json = await res.json();
      if (res.status === 401) {
        window.location.assign('/login?next=' + encodeURIComponent(window.location.pathname + window.location.search));
        return;
      }
      if (!res.ok) {
        setAuthError(json.error || 'Retailer access restricted.');
      } else {
        // Signed in, but no shop yet: the application is the next step.
        if (!json.shop) {
          router.replace('/partner/retailer');
          return;
        }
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
            templateId: mine?.templateId || STOREFRONT_THEME.id,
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
    } catch {
      setAuthError('We couldn’t load your dashboard. Check your connection and try again.');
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
        templateId: payload.templateId || shopForm.templateId || STOREFRONT_THEME.id,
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

  if (loading || (!authError && !data?.shop)) {
    return (
      <div className="premium-site min-h-screen bg-white flex items-center justify-center text-xs text-[#062B2A] font-semibold gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-[#062B2A]" /> Loading your dashboard…
      </div>
    );
  }

  if (authError) {
    return (
      <PartnerAccessGate
        kind="retailer"
        message={authError}
        signingOut={signingOut}
        onSignOut={() => void handleSignOut()}
        onRefresh={() => void loadData()}
      />
    );
  }

  if (!data?.shop) return null;
  if (!data.shop.verified) {
    return (
      <PartnerAccessGate
        kind="retailer"
        mode="pending"
        status={data.shop.kycStatus || data.shop.status}
        partnerName={data.shop.name}
        signingOut={signingOut}
        onSignOut={() => void handleSignOut()}
        message={data.shop.reviewNote ? `Our reviewer said: ${data.shop.reviewNote}` : null}
        onOpenKyc={() => router.push('/partner/retailer')}
        onRefresh={() => void loadData()}
      />
    );
  }

  const stats = data?.stats || {};
  const sections: PartnerSection<RetailerTab>[] = [
    { id: 'overview', label: 'Dashboard', short: 'Home', icon: LayoutDashboard },
    { id: 'orders', label: 'Orders', short: 'Orders', icon: ShoppingBag, count: stats.ordersCount || 0 },
    { id: 'products', label: 'Products', short: 'Products', icon: Package },
    { id: 'enquiries', label: 'Enquiries', short: 'Enquiries', icon: MessageSquare, count: stats.customerEnquiries || 0 },
    { id: 'jobs', label: 'Jobs', icon: Briefcase },
    { id: 'offline-customers', label: 'Walk-in customers', icon: Users },
    { id: 'shop-profile', label: 'Shop details and hours', icon: Store },
    { id: 'shop-location', label: 'Shop location', icon: MapPin },
    { id: 'storefront-builder', label: 'Storefront page', icon: Sparkles },
    { id: 'reels', label: 'Reels', icon: Clapperboard },
    { id: 'kyc', label: 'Documents and agreement', icon: ShieldCheck },
  ];

  return (
    <PartnerShell
      kind="Shop"
      name={data.shop.name || 'Your shop'}
      sections={sections}
      current={tab}
      onChoose={setTab}
      signingOut={signingOut}
      onSignOut={() => void handleSignOut()}
      toast={toast}
    >
        <DashboardBanner
          eyebrow={data?.shop?.verified ? 'Approved shop' : 'Registered shop'}
          gold={Boolean(data?.shop?.goldBadge)}
          title={data?.shop?.name || 'Retailer Partner Portal'}
          subtitle="Your orders, products and customer enquiries in one place."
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
          <StatRow stats={[
            { label: 'Orders', value: stats.ordersCount || 0, onOpen: () => setTab('orders') },
            { label: 'Enquiries', value: stats.customerEnquiries || 0, onOpen: () => setTab('enquiries') },
            { label: 'Products', value: stats.productListings || 0, onOpen: () => setTab('products') },
            { label: 'Notifications', value: (data?.notifications || []).length },
            { label: 'Shop page views', value: stats.shopViews || 0 },
            { label: 'Product views', value: stats.productViews || 0 },
            { label: 'Reel views', value: stats.reelViews || 0, onOpen: () => setTab('reels') },
            { label: 'Times saved', value: stats.savedCount || 0 },
          ]} />
        )}

        {tab === 'storefront-builder' && (
          <AiStorefrontThreeSteps
            embedded
            partnerStore={{
              shopName: shopForm.name || data?.shop?.name || 'Your Store',
              logoUrl: shopForm.logo || data?.shop?.logo || '',
              description: shopForm.description || data?.shop?.description || '',
              websiteUrl: shopForm.websiteUrl || data?.shop?.websiteUrl || '',
              templateId: shopForm.templateId || STOREFRONT_THEME.id,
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

        {tab === 'orders' && <ShopOrders orders={data?.orders || []} onChanged={() => loadData(true)} />}

        {tab === 'shop-profile' && (
          <div className="overflow-x-auto rounded-2xl border border-[#DAE5E1] bg-white p-5 sm:p-6 space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold">Shop Profile &amp; Business Images</h2>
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
          <div className="overflow-x-auto rounded-2xl border border-[#DAE5E1] bg-white p-5 sm:p-6 space-y-4 text-[15px]">
            <h2 className="text-lg font-bold">Shop OpenStreetMap Location</h2>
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

        {tab === 'jobs' && <OwnerJobs portal="retailer"/>}

        {tab === 'kyc' && <OwnerProfile kind="retailer"/>}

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
    </PartnerShell>
  );
}
