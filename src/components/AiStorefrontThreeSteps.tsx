'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Globe,
  Heart,
  Home,
  LayoutTemplate,
  Loader2,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Store,
  Upload,
  User,
  X,
} from 'lucide-react';
import {
  getStorefrontTemplate,
  STOREFRONT_TEMPLATES,
  type BuilderProductItem,
  type PublishedAiStorefront,
} from '@/lib/storefrontTemplates';

export interface PartnerStoreBuilderProps {
  shopName: string;
  logoUrl?: string;
  description?: string;
  websiteUrl?: string;
  templateId?: string;
  products?: BuilderProductItem[];
  saving?: boolean;
  onPublishStorefront?: (payload: {
    shopName: string;
    logoUrl: string | null;
    description: string;
    websiteUrl: string;
    templateId: string;
    addedProducts: BuilderProductItem[];
  }) => Promise<string | null>;
}

interface AiStorefrontThreeStepsProps {
  partnerStore?: PartnerStoreBuilderProps;
  embedded?: boolean;
}

function getMonogram(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
  return (name.trim().slice(0, 2) || 'ND').toUpperCase();
}

/** Partners' files go to Supabase Storage. Visitors only get an on-page preview, which is never saved. */
async function uploadMediaOrDataUrl(file: File, saved: boolean): Promise<string | null> {
  try {
    const body = new FormData();
    body.append('file', file);
    body.append('purpose', 'image');
    const res = await fetch('/api/media/upload', { method: 'POST', body });
    if (res.ok) {
      const data = await res.json();
      if (data?.url) return String(data.url);
    }
  } catch {
    // Handled below.
  }
  if (saved) return null;
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

export default function AiStorefrontThreeSteps({
  partnerStore,
  embedded = false,
}: AiStorefrontThreeStepsProps = {}) {
  const [shopName, setShopName] = useState(partnerStore?.shopName || '');
  const [customLogoUrl, setCustomLogoUrl] = useState<string | null>(partnerStore?.logoUrl || null);
  const [customProducts, setCustomProducts] = useState<BuilderProductItem[]>([]);
  const [itemTitle, setItemTitle] = useState('');
  const [itemPrice, setItemPrice] = useState('');
  const [customDesc, setCustomDesc] = useState(partnerStore?.description || '');
  const [customWebsite, setCustomWebsite] = useState(partnerStore?.websiteUrl || '');
  const [selectedTemplateId, setSelectedTemplateId] = useState(
    partnerStore?.templateId || STOREFRONT_TEMPLATES[0].id
  );
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [publishingLocal, setPublishingLocal] = useState(false);
  const [publishNotice, setPublishNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!partnerStore) return;
    setShopName(partnerStore.shopName || '');
    setCustomLogoUrl(partnerStore.logoUrl || null);
    setCustomDesc(partnerStore.description || '');
    setCustomWebsite(partnerStore.websiteUrl || '');
    if (partnerStore.templateId) {
      setSelectedTemplateId(partnerStore.templateId);
    }
  }, [
    partnerStore?.shopName,
    partnerStore?.logoUrl,
    partnerStore?.description,
    partnerStore?.websiteUrl,
    partnerStore?.templateId,
  ]);

  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const selectedTemplate = getStorefrontTemplate(selectedTemplateId);
  const activeStoreName = shopName.trim() || partnerStore?.shopName || 'Your Brand Store';
  const activeMonogram = getMonogram(activeStoreName);
  const activeHeadline =
    customDesc.trim() || 'Clean storefront tailored to your neighbourhood.';
  const partnerRealProducts = (partnerStore?.products || []).filter((p) =>
    Boolean(p?.name?.trim())
  );
  const displayProducts = [...customProducts, ...partnerRealProducts].slice(0, 3);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    const url = await uploadMediaOrDataUrl(file, Boolean(partnerStore));
    if (url) setCustomLogoUrl(url);
    else setPublishNotice({ type: 'error', text: 'That image couldn’t be uploaded. Use a JPG, PNG or WebP under 10 MB.' });
    setUploadingLogo(false);
    e.target.value = '';
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!(Number(itemPrice.replace(/[^0-9.]/g, '')) > 0)) {
      setPublishNotice({ type: 'error', text: 'Enter the item’s price before adding its photo.' });
      e.target.value = '';
      return;
    }
    setUploadingPhoto(true);
    const url = await uploadMediaOrDataUrl(file, Boolean(partnerStore));
    if (url) {
      const cleanName =
        itemTitle.trim() || file.name.replace(/\.[^/.]+$/, '').slice(0, 24) || 'Store Item';
      const formattedPrice = itemPrice.trim().startsWith('₹') ? itemPrice.trim() : `₹${itemPrice.trim()}`;
      setCustomProducts((prev) => [
        { name: cleanName, price: formattedPrice, image: url },
        ...prev,
      ]);
      setItemTitle('');
      setItemPrice('');
    } else setPublishNotice({ type: 'error', text: 'That photo couldn’t be uploaded. Use a JPG, PNG or WebP under 10 MB.' });
    setUploadingPhoto(false);
    e.target.value = '';
  };

  const handleRemoveProduct = (idx: number) => {
    if (idx < customProducts.length) {
      setCustomProducts((prev) => prev.filter((_, i) => i !== idx));
    }
  };

  const handleLandingPublish = async () => {
    setPublishNotice(null);
    if (partnerStore?.onPublishStorefront) {
      const problem = await partnerStore.onPublishStorefront({
        shopName: activeStoreName,
        logoUrl: customLogoUrl,
        description: customDesc.trim() || activeHeadline,
        websiteUrl: customWebsite.trim(),
        templateId: selectedTemplate.id,
        addedProducts: customProducts,
      });
      if (problem) {
        setPublishNotice({ type: 'error', text: problem });
        return;
      }
      setCustomProducts([]);
      setPublishNotice({
        type: 'success',
        text: `Published "${activeStoreName}" with ${selectedTemplate.name} to your storefront and main landing page.`,
      });
      return;
    }

    const nameToSave = shopName.trim();
    if (nameToSave.length < 2) {
      setPublishNotice({
        type: 'error',
        text: 'Please enter your Store Name in Step 1 before publishing to the main landing page.',
      });
      return;
    }

    const websiteToSave = customWebsite.trim();
    if (websiteToSave && !/^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(websiteToSave)) {
      setPublishNotice({
        type: 'error',
        text: 'Store Website URL must start with http:// or https://',
      });
      return;
    }

    setPublishingLocal(true);
    try {
      const payload: PublishedAiStorefront = {
        id: `storefront-${nameToSave.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        shopName: nameToSave,
        description: customDesc.trim() || activeHeadline,
        websiteUrl: websiteToSave || undefined,
        logoUrl: customLogoUrl,
        templateId: selectedTemplate.id,
        products: displayProducts.map((p) => ({
          name: p.name,
          price: p.price,
          image: p.image,
        })),
        publishedAt: new Date().toISOString(),
      };

      const res = await fetch('/api/storefronts/published', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        window.dispatchEvent(new Event('needora_storefront_published'));
        setPublishNotice({
          type: 'success',
          text: `"${nameToSave}" (${selectedTemplate.name}) is now published live on the Needora main landing page!`,
        });
      } else {
        const problem = await res.json().catch(() => null);
        setPublishNotice({
          type: 'error',
          text: res.status === 401
            ? 'This is a preview. Sign in with your approved retailer account to publish it.'
            : problem?.error || 'Unable to publish storefront right now. Please try again.',
        });
        return;
      }

      if (typeof document !== 'undefined') {
        setTimeout(() => {
          document.getElementById('published-storefronts')?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          });
        }, 120);
      }
    } catch {
      setPublishNotice({
        type: 'error',
        text: 'Unable to publish storefront right now. Please try again.',
      });
    } finally {
      setPublishingLocal(false);
    }
  };

  const isBusy = Boolean(partnerStore?.saving || publishingLocal);

  return (
    <section
      aria-label="Launch Your AI Storefront With Just Three Inputs"
      className={
        embedded
          ? 'relative overflow-hidden rounded-2xl border border-[rgba(6,43,42,0.16)] bg-[#F5F8F6] p-5 sm:p-8'
          : 'relative overflow-hidden border-b border-[rgba(6,43,42,0.16)] bg-gradient-to-b from-[#F5F8F6] via-[#F5F8F6]/70 to-[#F5F8F6] py-16 sm:py-20'
      }
    >
      <div className={embedded ? '' : 'premium-container'}>
        {/* Centered Header */}
        <div className="mx-auto max-w-3xl text-center space-y-3 mb-10 sm:mb-12">
          <span className="inline-block text-[11px] font-bold uppercase tracking-[0.2em] text-[#062B2A]">
            NEEDORA AI STOREFRONT BUILDER
          </span>
          <h2 className="font-serif text-3xl sm:text-[42px] font-semibold leading-[1.12] tracking-tight text-[#062B2A]">
            Launch Your AI Storefront With Just Three Inputs
          </h2>
          <p className="text-sm sm:text-[15.5px] leading-relaxed text-[#546C68] max-w-2xl mx-auto">
            Enter your store details, upload your own photos if needed, pick a clean template below,
            and publish directly onto the Needora main landing page.
          </p>
        </div>

        {/* 3-Step Flow -> Dashed Connectors -> Live Mobile Preview */}
        <div className="relative mx-auto grid max-w-5xl grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-4">
          {/* LEFT: Interactive 3 Input Cards */}
          <div className="lg:col-span-6 space-y-5 relative z-10">
            {/* STEP 1: Store Name & Logo */}
            <div className="rounded-2xl border border-[rgba(6,43,42,0.16)] bg-white p-5 shadow-[0_10px_28px_-22px_rgba(51,65,85,0.12)] transition-all hover:border-[#062B2A]/40">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-start justify-between gap-4">
                <div className="space-y-2 flex-1 min-w-0">
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#062B2A]">
                    STEP 1
                  </span>
                  <h3 className="font-serif text-lg sm:text-xl font-bold text-[#062B2A]">
                    Store Name &amp; Logo
                  </h3>
                  <input
                    type="text"
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    placeholder="Enter your Store Name (e.g. Zilaniii Kitchen)"
                    maxLength={80}
                    className="w-full rounded-xl border border-[rgba(6,43,42,0.25)] bg-white px-3.5 py-2 text-xs font-semibold text-[#062B2A] placeholder:text-[#546C68] focus:border-[#062B2A] focus:outline-none"
                  />
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <span className="text-[11px] text-[#546C68]">
                      PNG, JPG, or SVG — optional custom logo
                    </span>
                    {customLogoUrl && (
                      <button
                        type="button"
                        onClick={() => setCustomLogoUrl(null)}
                        className="rounded-full border border-[rgba(6,43,42,0.2)] bg-[#F5F8F6] px-2.5 py-0.5 text-[10px] font-bold text-[#062B2A] hover:bg-[#062B2A] hover:text-white cursor-pointer"
                      >
                        Remove Logo
                      </button>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  title="Upload your store logo"
                  className="group flex h-20 w-20 shrink-0 flex-col items-center justify-center gap-1 overflow-hidden rounded-2xl border border-[#062B2A]/25 bg-white text-[#062B2A] transition-all hover:border-[#062B2A] hover:bg-[#F5F8F6] cursor-pointer"
                >
                  {uploadingLogo ? (
                    <Loader2 className="h-5 w-5 animate-spin text-[#062B2A]" />
                  ) : customLogoUrl ? (
                    <img
                      src={customLogoUrl}
                      alt="Uploaded brand logo"
                      className="h-full w-full object-contain p-2"
                    />
                  ) : (
                    <>
                      <span
                        style={{
                          backgroundColor: selectedTemplate.accentColor,
                          color: selectedTemplate.accentText,
                        }}
                        className="flex h-9 w-9 items-center justify-center rounded-xl font-serif text-sm font-bold shadow-sm"
                      >
                        {activeMonogram}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[9px] font-bold text-[#062B2A]">
                        <Upload className="h-2.5 w-2.5" /> Upload
                      </span>
                    </>
                  )}
                </button>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                  aria-label="Upload store logo"
                />
              </div>
            </div>

            {/* STEP 2: Upload Your Own Photos (Zero Stock Photos) */}
            <div className="rounded-2xl border border-[rgba(6,43,42,0.16)] bg-white p-5 shadow-[0_10px_28px_-22px_rgba(51,65,85,0.12)] transition-all hover:border-[#062B2A]/40 sm:ml-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-2 flex-1 min-w-0">
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#062B2A]">
                    STEP 2
                  </span>
                  <h3 className="font-serif text-lg sm:text-xl font-bold text-[#062B2A]">
                    Add Your Photos (Optional)
                  </h3>
                  <p className="text-xs text-[#546C68]">
                    No stock images added — upload only your own product photos if needed.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={itemTitle}
                      onChange={(e) => setItemTitle(e.target.value)}
                      placeholder="Item name (optional)"
                      maxLength={40}
                      className="rounded-lg border border-[rgba(6,43,42,0.2)] px-2.5 py-1.5 text-[11px] text-[#062B2A] placeholder:text-[#546C68] focus:border-[#062B2A] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={itemPrice}
                      onChange={(e) => setItemPrice(e.target.value)}
                      placeholder="Price e.g. 299"
                      maxLength={15}
                      className="rounded-lg border border-[rgba(6,43,42,0.2)] px-2.5 py-1.5 text-[11px] text-[#062B2A] placeholder:text-[#546C68] focus:border-[#062B2A] focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    disabled={uploadingPhoto}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#062B2A]/25 bg-[#F5F8F6] px-3 py-1.5 text-[11px] font-bold text-[#062B2A] hover:bg-[#062B2A] hover:text-white transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {uploadingPhoto ? (
                      <>
                        <Loader2 className="h-3 w-3 animate-spin" /> Uploading...
                      </>
                    ) : (
                      <>
                        <Upload className="h-3 w-3" /> Upload from device
                      </>
                    )}
                  </button>
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                    aria-label="Upload product photo"
                  />
                </div>

                <div className="flex flex-wrap sm:grid sm:grid-cols-2 gap-2 shrink-0">
                  {customProducts.slice(0, 3).map((item, idx) => (
                    <div
                      key={`${item.name}-${idx}`}
                      className="relative h-14 w-14 overflow-hidden rounded-xl border border-[rgba(6,43,42,0.2)] bg-white shadow-sm"
                    >
                      {item.image ? (
                        <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center text-[10px] font-bold text-[#062B2A]">
                          {getMonogram(item.name)}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveProduct(idx)}
                        title="Remove photo"
                        aria-label={`Remove ${item.name}`}
                        className="absolute top-0.5 right-0.5 h-4 w-4 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-blue-600 cursor-pointer"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    title="Upload your product photo"
                    aria-label="Add product photo from device"
                    className="flex h-14 w-14 items-center justify-center rounded-xl border-2 border-dashed border-[#062B2A]/40 bg-white text-[#062B2A] transition-colors hover:border-[#062B2A] hover:bg-[#062B2A] hover:text-white cursor-pointer"
                  >
                    <Plus className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>

            {/* STEP 3: Short Description & Website */}
            <div className="rounded-2xl border border-[rgba(6,43,42,0.16)] bg-white p-5 shadow-[0_10px_28px_-22px_rgba(51,65,85,0.12)] transition-all hover:border-[#062B2A]/40">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#062B2A]">
                      STEP 3
                    </span>
                    <h3 className="font-serif text-lg sm:text-xl font-bold text-[#062B2A]">
                      Short Description &amp; Website
                    </h3>
                  </div>
                  <span className="text-[11px] font-semibold text-[#0B7268]">
                    Live Sync
                  </span>
                </div>
                <p className="text-xs text-[#546C68]">
                  A line or two is enough — updates your mobile preview and landing card instantly.
                </p>
                <input
                  type="text"
                  value={customDesc}
                  onChange={(e) => setCustomDesc(e.target.value)}
                  placeholder="Describe your store or specialty (e.g. Fresh homestyle meals & takeaway)"
                  maxLength={90}
                  className="w-full rounded-xl border border-[rgba(6,43,42,0.25)] bg-white px-3.5 py-2.5 text-xs font-medium text-[#062B2A] placeholder:text-[#546C68] focus:border-[#062B2A] focus:outline-none"
                />
                <div className="relative pt-1">
                  <Globe className="pointer-events-none absolute left-3 top-[17px] h-3.5 w-3.5 text-[#546C68]" />
                  <input
                    type="url"
                    value={customWebsite}
                    onChange={(e) => setCustomWebsite(e.target.value)}
                    placeholder="Store Website URL (optional, e.g. https://yourstore.com)"
                    className="w-full rounded-xl border border-[rgba(6,43,42,0.25)] bg-white pl-8 pr-3.5 py-2 text-xs font-medium text-[#062B2A] placeholder:text-[#546C68] focus:border-[#062B2A] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* MIDDLE: Animated Moving Dashed Bezier Connector Arrows (Desktop) */}
          <div className="hidden lg:flex lg:col-span-2 items-center justify-center pointer-events-none select-none">
            <svg
              viewBox="0 0 156 380"
              fill="none"
              className="h-[360px] w-full overflow-visible"
              aria-hidden="true"
            >
              <defs>
                <marker
                  id="needora-amber-arrow"
                  viewBox="0 0 10 10"
                  refX="7"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#0B7268" />
                </marker>
              </defs>
              <path
                d="M 4 58 C 68 58, 86 155, 144 155"
                stroke="#0B7268"
                strokeOpacity="0.68"
                strokeWidth="2"
                strokeDasharray="6 6"
                markerEnd="url(#needora-amber-arrow)"
                className="animate-arrow-flow"
              />
              <path
                d="M 10 190 L 144 190"
                stroke="#062B2A"
                strokeOpacity="0.82"
                strokeWidth="2.2"
                strokeDasharray="6 6"
                markerEnd="url(#needora-amber-arrow)"
                className="animate-arrow-flow"
              />
              <path
                d="M 4 322 C 68 322, 86 225, 144 225"
                stroke="#0B7268"
                strokeOpacity="0.68"
                strokeWidth="2"
                strokeDasharray="6 6"
                markerEnd="url(#needora-amber-arrow)"
                className="animate-arrow-flow"
              />
              <circle cx="4" cy="58" r="4" fill="#E3F1EC" stroke="#062B2A" strokeWidth="1.5" className="animate-amber-pulse" />
              <circle cx="10" cy="190" r="4" fill="#E3F1EC" stroke="#062B2A" strokeWidth="1.5" className="animate-amber-pulse" />
              <circle cx="4" cy="322" r="4" fill="#E3F1EC" stroke="#062B2A" strokeWidth="1.5" className="animate-amber-pulse" />
            </svg>
          </div>

          {/* RIGHT: Live Branded Mobile Storefront Phone Preview (Picture-Free by Default, Template-Styled) */}
          <div className="lg:col-span-4 flex flex-col items-center">
            <div
              style={{
                backgroundColor: selectedTemplate.surfaceBg,
                borderColor: selectedTemplate.accentColor,
              }}
              className="w-full max-w-[310px] rounded-[34px] border-[6px] p-3.5 shadow-[0_26px_60px_-24px_rgba(51,65,85,0.22)] transition-colors duration-300"
            >
              {/* Phone Top Brand Row */}
              <div className="flex items-center justify-between pb-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  {customLogoUrl ? (
                    <img
                      src={customLogoUrl}
                      alt="Store logo"
                      className="h-6 w-6 rounded-md object-contain bg-white"
                    />
                  ) : (
                    <span
                      style={{
                        backgroundColor: selectedTemplate.accentColor,
                        color: selectedTemplate.accentText,
                      }}
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-serif text-[10px] font-bold"
                    >
                      {activeMonogram}
                    </span>
                  )}
                  <span
                    style={{ color: selectedTemplate.textPrimary }}
                    className="truncate font-serif text-sm font-bold"
                  >
                    {activeStoreName}
                  </span>
                </div>
                <span
                  style={{
                    backgroundColor: selectedTemplate.cardBg,
                    color: selectedTemplate.accentColor,
                    borderColor: selectedTemplate.borderColor,
                  }}
                  className="relative inline-flex h-7 w-7 items-center justify-center rounded-full border"
                >
                  <Bell className="h-3.5 w-3.5" />
                </span>
              </div>

              {/* Phone Search Bar */}
              <div
                style={{
                  backgroundColor: selectedTemplate.bannerBg,
                  borderColor: selectedTemplate.borderColor,
                  color: selectedTemplate.textMuted,
                }}
                className="mb-3 flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px]"
              >
                <Search className="h-3 w-3" />
                <span>Search {activeStoreName}...</span>
              </div>

              {/* Phone Clean Typographic Template Hero Card (No Stock Photos) */}
              <div
                style={{
                  backgroundColor: selectedTemplate.bannerBg,
                  borderColor: selectedTemplate.borderColor,
                  color: selectedTemplate.textPrimary,
                }}
                className="relative overflow-hidden rounded-2xl border p-3.5 transition-colors duration-300"
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span
                    style={{
                      backgroundColor: selectedTemplate.badgeBg,
                      color: selectedTemplate.badgeTextColor,
                    }}
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[8px] font-extrabold uppercase tracking-wider"
                  >
                    <Sparkles className="h-2.5 w-2.5" /> {selectedTemplate.badgeText} Theme
                  </span>
                  <span
                    style={{ color: selectedTemplate.textMuted }}
                    className="text-[8.5px] font-semibold"
                  >
                    Verified Local
                  </span>
                </div>

                <p
                  style={{ color: selectedTemplate.textPrimary }}
                  className="font-serif text-[14px] font-bold leading-snug"
                >
                  {activeHeadline}
                </p>

                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <span
                    style={{
                      backgroundColor: selectedTemplate.accentColor,
                      color: selectedTemplate.accentText,
                    }}
                    className="inline-block rounded-full px-3 py-0.5 text-[9px] font-bold"
                  >
                    Explore Store
                  </span>
                  {customWebsite.trim() && (
                    <span
                      style={{
                        backgroundColor: selectedTemplate.cardBg,
                        color: selectedTemplate.textPrimary,
                        borderColor: selectedTemplate.borderColor,
                      }}
                      className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[8.5px] font-semibold max-w-[125px] truncate"
                    >
                      <Globe className="h-2.5 w-2.5 shrink-0" />
                      <span className="truncate">
                        {customWebsite.trim().replace(/^https?:\/\//i, '').replace(/\/$/, '')}
                      </span>
                    </span>
                  )}
                </div>
              </div>

              {/* Phone Featured Items / Clean Template Layout Blocks */}
              <div className="mt-3">
                <div className="flex items-center justify-between mb-1.5">
                  <p style={{ color: selectedTemplate.textPrimary }} className="text-[10px] font-bold">
                    {displayProducts.length > 0 ? 'Store Catalogue' : 'Template Layout Slots'}
                  </p>
                  <span style={{ color: selectedTemplate.textMuted }} className="text-[8.5px] font-semibold">
                    {selectedTemplate.name.split(' ')[0]}
                  </span>
                </div>

                {displayProducts.length > 0 ? (
                  <div
                    className={
                      selectedTemplate.layoutVariant === 'modern-minimal'
                        ? 'grid grid-cols-3 gap-1.5'
                        : selectedTemplate.layoutVariant === 'luxury'
                          ? 'grid grid-cols-3 gap-1.5 [&>*:first-child]:col-span-2 [&>*:first-child]:row-span-2'
                          : selectedTemplate.layoutVariant === 'elegant'
                            ? 'grid grid-cols-2 gap-2'
                            : selectedTemplate.layoutVariant === 'modern-retail'
                              ? 'grid grid-cols-3 gap-1.5'
                              : selectedTemplate.layoutVariant === 'warm-minimal'
                                ? 'grid grid-cols-2 gap-2 [&>*:last-child]:col-span-2'
                                : selectedTemplate.layoutVariant === 'bold-contemporary'
                                  ? 'grid grid-cols-[1.4fr_0.8fr_0.8fr] gap-1'
                                  : selectedTemplate.layoutVariant === 'professional-services'
                                    ? 'grid grid-cols-1 gap-1.5'
                                    : 'grid grid-cols-3 gap-1.5 [&>*:nth-child(2)]:rotate-3 [&>*:nth-child(3)]:-rotate-2'
                    }
                  >
                    {displayProducts.map((prod, idx) => (
                      <div
                        key={`${prod.name}-${idx}`}
                        style={{
                          backgroundColor: selectedTemplate.cardBg,
                          borderColor: selectedTemplate.borderColor,
                        }}
                        className="rounded-xl border p-1.5"
                      >
                        {prod.image ? (
                          <div
                            style={{ backgroundColor: selectedTemplate.pillBg }}
                            className="h-12 w-full overflow-hidden rounded-lg"
                          >
                            <img
                              src={prod.image}
                              alt={prod.name}
                              className="h-full w-full object-cover"
                            />
                          </div>
                        ) : (
                          <div
                            style={{
                              backgroundColor: selectedTemplate.pillBg,
                              color: selectedTemplate.accentColor,
                            }}
                            className="h-10 w-full rounded-lg flex items-center justify-center font-serif text-[10px] font-bold"
                          >
                            {getMonogram(prod.name)}
                          </div>
                        )}
                        <p
                          style={{ color: selectedTemplate.textPrimary }}
                          className="mt-1 truncate text-[8.5px] font-semibold"
                        >
                          {prod.name}
                        </p>
                        <p
                          style={{ color: selectedTemplate.accentColor }}
                          className="text-[9px] font-extrabold"
                        >
                          {prod.price}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div
                    className={
                      selectedTemplate.layoutVariant === 'modern-minimal'
                        ? 'grid grid-cols-3 gap-1.5'
                        : selectedTemplate.layoutVariant === 'luxury'
                          ? 'grid grid-cols-3 gap-1.5 [&>*:first-child]:col-span-2'
                          : selectedTemplate.layoutVariant === 'elegant'
                            ? 'grid grid-cols-2 gap-2'
                            : selectedTemplate.layoutVariant === 'warm-minimal'
                              ? 'grid grid-cols-2 gap-2 [&>*:last-child]:col-span-2'
                              : selectedTemplate.layoutVariant === 'bold-contemporary'
                                ? 'grid grid-cols-[1.4fr_0.8fr_0.8fr] gap-1'
                                : selectedTemplate.layoutVariant === 'professional-services'
                                  ? 'grid grid-cols-1 gap-1.5'
                                  : 'grid grid-cols-3 gap-1.5 [&>*:nth-child(2)]:rotate-3 [&>*:nth-child(3)]:-rotate-2'
                    }
                  >
                    {['Featured', 'Popular', 'Specials'].map((slot, idx) => (
                      <div
                        key={slot}
                        style={{
                          backgroundColor: selectedTemplate.cardBg,
                          borderColor: selectedTemplate.borderColor,
                        }}
                        className="rounded-xl border p-2 text-center space-y-1"
                      >
                        <div
                          style={{
                            backgroundColor: selectedTemplate.pillBg,
                            color: selectedTemplate.accentColor,
                          }}
                          className="h-8 w-full rounded-lg flex items-center justify-center text-[9px] font-bold"
                        >
                          0{idx + 1}
                        </div>
                        <p
                          style={{ color: selectedTemplate.textPrimary }}
                          className="text-[8.5px] font-bold truncate"
                        >
                          {slot}
                        </p>
                        <p style={{ color: selectedTemplate.textMuted }} className="text-[7.5px]">
                          Clean Card
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Phone Bottom Nav Bar */}
              <div
                style={{
                  backgroundColor: selectedTemplate.cardBg,
                  borderColor: selectedTemplate.borderColor,
                  color: selectedTemplate.textMuted,
                }}
                className="mt-3 flex items-center justify-around rounded-2xl border py-2"
              >
                <span
                  style={{
                    backgroundColor: selectedTemplate.accentColor,
                    color: selectedTemplate.accentText,
                  }}
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[9px] font-bold"
                >
                  <Home className="h-3 w-3" /> Home
                </span>
                <ShoppingBag className="h-3.5 w-3.5" />
                <Heart className="h-3.5 w-3.5" />
                <User className="h-3.5 w-3.5" />
              </div>
            </div>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => void handleLandingPublish()}
              style={{
                backgroundColor: selectedTemplate.accentColor,
                color: selectedTemplate.accentText,
              }}
              className="mt-5 inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs sm:text-sm font-bold shadow-[0_12px_26px_-10px_rgba(6,43,42,0.45)] transition-all hover:opacity-90 hover:-translate-y-0.5 disabled:opacity-60 cursor-pointer"
            >
              <span>
                {isBusy
                  ? 'Publishing Storefront...'
                  : partnerStore?.onPublishStorefront
                    ? 'Save & Publish to Landing Page'
                    : 'Publish Storefront to Landing Page'}
              </span>
              {isBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ArrowRight className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Publish Confirmation Banner */}
        {publishNotice && (
          <div
            role="status"
            className={`mx-auto mt-6 max-w-4xl rounded-2xl border px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs font-semibold ${
              publishNotice.type === 'success'
                ? 'border-blue-300 bg-blue-50 text-blue-900'
                : 'border-blue-300 bg-blue-50 text-blue-800'
            }`}
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{publishNotice.text}</span>
            </div>
            {publishNotice.type === 'success' && (
              <Link
                href="/#published-storefronts"
                className="inline-flex items-center gap-1 rounded-full bg-[#062B2A] px-3.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#0B7268] transition-colors"
              >
                <Store className="w-3 h-3" />
                <span>View on Main Landing Page</span>
              </Link>
            )}
          </div>
        )}

        {/* BELOW: Selectable Storefront Templates (Clean UI Cards — Zero Stock Photos) */}
        <div className="mx-auto mt-12 max-w-5xl rounded-3xl border border-[rgba(6,43,42,0.16)] bg-white p-5 sm:p-7 shadow-[0_14px_34px_-24px_rgba(6,43,42,0.16)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5 pb-4 border-b border-[rgba(6,43,42,0.12)]">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#0B7268]">
                <LayoutTemplate className="w-3.5 h-3.5" /> STOREFRONT TEMPLATES
              </span>
              <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#062B2A]">
                Select a Template to Preview &amp; Publish
              </h3>
            </div>
            <span className="text-xs font-semibold text-[#546C68]">
              Active: <strong className="text-[#062B2A]">{selectedTemplate.name}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {STOREFRONT_TEMPLATES.map((tpl) => {
              const isSelected = selectedTemplate.id === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setSelectedTemplateId(tpl.id)}
                  className={`group text-left rounded-2xl border p-3.5 transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#062B2A] ring-2 ring-[#0B7268]/35 bg-[#E3F1EC]/60 shadow-sm'
                      : 'border-[rgba(6,43,42,0.16)] bg-[#F5F8F6] hover:border-[#062B2A]/45'
                  }`}
                >
                  {/* Mini Pure-UI Template Wireframe Preview (No Pictures) */}
                  <div
                    style={{
                      backgroundColor: tpl.surfaceBg,
                      borderColor: tpl.borderColor,
                    }}
                    className="rounded-xl border p-2.5 space-y-2 mb-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          style={{ backgroundColor: tpl.accentColor, color: tpl.accentText }}
                          className="h-4 w-4 rounded-md text-[8px] font-bold flex items-center justify-center shrink-0"
                        >
                          {activeMonogram}
                        </span>
                        <span
                          style={{ color: tpl.textPrimary }}
                          className="text-[10px] font-bold truncate"
                        >
                          {activeStoreName}
                        </span>
                      </div>
                      <span
                        style={{ backgroundColor: tpl.badgeBg, color: tpl.badgeTextColor }}
                        className="rounded-full px-1.5 py-0.5 text-[7.5px] font-bold uppercase"
                      >
                        {tpl.badgeText}
                      </span>
                    </div>

                    <div
                      style={{
                        backgroundColor: tpl.bannerBg,
                        borderColor: tpl.borderColor,
                      }}
                      className="rounded-lg border px-2.5 py-2 flex items-center justify-between gap-2"
                    >
                      <span
                        style={{ color: tpl.textPrimary }}
                        className="text-[9px] font-bold truncate"
                      >
                        {customDesc.trim() || 'Headline Banner'}
                      </span>
                      <span
                        style={{ backgroundColor: tpl.accentColor, color: tpl.accentText }}
                        className="rounded-full px-2 py-0.5 text-[7.5px] font-bold shrink-0"
                      >
                        Explore
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      {[1, 2, 3].map((slot) => (
                        <div
                          key={slot}
                          style={{
                            backgroundColor: tpl.cardBg,
                            borderColor: tpl.borderColor,
                          }}
                          className="rounded-md border p-1.5 flex flex-col gap-1"
                        >
                          <span
                            style={{ backgroundColor: tpl.pillBg }}
                            className="h-2.5 w-full rounded"
                          />
                          <span
                            style={{ backgroundColor: tpl.borderColor }}
                            className="h-1.5 w-3/4 rounded"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Template Label + Active Indicator */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-[#062B2A]">{tpl.name}</p>
                      <p className="text-[11px] text-[#546C68] mt-0.5">{tpl.subtitle}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        isSelected
                          ? 'bg-[#062B2A] text-white'
                          : 'bg-[#F5F8F6] text-[#546C68] group-hover:text-[#062B2A]'
                      }`}
                    >
                      {isSelected ? 'Selected ✓' : 'Select'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
