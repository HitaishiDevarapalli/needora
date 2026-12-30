'use client';

import React, { useEffect, useState } from 'react';
import ShopOrders from '@/components/orders/ShopOrders';
import OwnerProfile from '@/components/OwnerProfile';
import OwnerCatalog from '@/components/OwnerCatalog';
import OfflineCustomerRecords from '@/components/OfflineCustomerRecords';
import type { BusinessTab } from '@/lib/partner-navigation';
import GoogleMapsView from '@/components/maps/GoogleMapsView';
import MediaUpload from '@/components/MediaUpload';
import AiStorefrontThreeSteps from '@/components/AiStorefrontThreeSteps';
import { STOREFRONT_THEME, type PublishedAiStorefront } from '@/lib/storefrontTemplates';
import { Sparkles } from 'lucide-react';
import { PRODUCT_CATEGORIES } from '@/lib/catalog/taxonomy';


const BUSINESS_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

type BusinessHours = Record<string, { open: string; close: string; isClosed: boolean }>;
const DEFAULT_BUSINESS_HOURS: BusinessHours = Object.fromEntries(
  BUSINESS_DAYS.map((day, index) => [String(index), { open: '09:00', close: '21:00', isClosed: index === 0 }])
);

export interface SectionProps {
  tab: BusinessTab;
  setTab: (tab: BusinessTab) => void;
  /** What the dashboard API returned for this half of the business. */
  data: any;
  /** Fetches it again without closing the open section. */
  reload: () => Promise<void> | void;
  showToast: (message: string) => void;
}

/** The parts of the dashboard for a business that sells products. */
export default function ShopSections({ tab, setTab, data, reload, showToast }: SectionProps) {
  const [savingStorefront, setSavingStorefront] = useState(false);
  const [shopForm, setShopForm] = useState({
    name: '',
    description: '',
    logo: '',
    coverImage: '',
    websiteUrl: '',
    templateId: STOREFRONT_THEME.id,
  });
  const [locForm, setLocForm] = useState({ address: '', locality: '', city: 'Nidamanuru', latitude: 16.4326, longitude: 80.6542 });
  const [businessHours, setBusinessHours] = useState<BusinessHours>(DEFAULT_BUSINESS_HOURS);
  const [temporarilyClosed, setTemporarilyClosed] = useState(false);

  const shop = data.shop;
  useEffect(() => {
    let live = true;
    const fill = (mine?: PublishedAiStorefront) => setShopForm({
      name: shop.name || '',
      description: shop.description || '',
      logo: shop.logo || '',
      coverImage: shop.coverImage || '',
      websiteUrl: shop.websiteUrl || mine?.websiteUrl || '',
      templateId: mine?.templateId || STOREFRONT_THEME.id,
    });
    void fetch('/api/storefronts/published', { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : null))
      .catch(() => null)
      .then((published) => {
        if (!live) return;
        fill((published?.storefronts as PublishedAiStorefront[] | undefined)?.find((row) => row.retailerId === shop.id));
        if (shop.branch) {
          setLocForm({
            address: shop.branch.address || '',
            locality: shop.branch.locality || '',
            city: shop.branch.city || 'Nidamanuru',
            latitude: shop.branch.latitude ?? 16.4326,
            longitude: shop.branch.longitude ?? 80.6542,
          });
        }
        if (shop.businessHours && typeof shop.businessHours === 'object') setBusinessHours({ ...DEFAULT_BUSINESS_HOURS, ...shop.businessHours });
        setTemporarilyClosed(Boolean(shop.temporarilyClosed));
      });
    return () => { live = false; };
  }, [shop]);

  const runAction = async (action: string, targetId: string | undefined, payload: Record<string, unknown>) => {
    const res = await fetch('/api/retailer/dashboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, targetId, payload }),
    });
    const json = await res.json();
    showToast(json.message || json.error || 'Updated');
    if (res.ok) void reload();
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
      await reload();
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

  return (
    <>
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

        {tab === 'orders' && <ShopOrders orders={data?.orders || []} onChanged={() => void reload()} />}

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
                  shape="cover"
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
                        aria-label={`${day} opening time`}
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
                        aria-label={`${day} closing time`}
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


        {tab === 'kyc' && <OwnerProfile kind="retailer"/>}
    </>
  );
}
