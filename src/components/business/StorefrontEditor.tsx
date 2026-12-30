'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BadgeCheck, Camera, Check, Clapperboard, Clock, ExternalLink, Grid3x3, Heart, Images, Loader2, MapPin, MessageCircle, MessageSquare, Navigation, Phone, Plus, ScrollText, Share2, Wrench } from 'lucide-react';
import GoldBadge from '@/components/GoldBadge';
import GoogleMapsView, { type PickedLocationPayload } from '@/components/maps/GoogleMapsView';
import PictureFit, { checkPicture, type UnfitPicture } from '@/components/PictureFit';
import styles from '@/components/Storefront.module.css';
import { SERVICE_CATEGORIES } from '@/lib/catalog/taxonomy';
import { fullAddress } from '@/lib/fullAddress';
import type { BusinessTab } from '@/lib/partner-navigation';
import { sizeText, SHAPES } from '@/lib/pictureShapes';
import { STOREFRONT_THEME, type PublishedAiStorefront } from '@/lib/storefrontTemplates';
import { uploadMedia } from '@/lib/uploadMedia';
import { publicAssetUrl } from '@/lib/supabase/catalog';
import { cleanSlug } from '@/lib/urls';

const EMPTY = { name: '', category: '', description: '', phone: '', address: '', locality: '', city: '', pincode: '', latitude: null as number | null, longitude: null as number | null, areas: '', workingHours: '', image: '', cover: '' };
type Form = typeof EMPTY;
type Picture = 'cover' | 'image';
interface Item { id: string; name: string; price: number; image?: string | null }

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const box = 'mt-1.5 min-h-12 w-full rounded-xl border border-[#CFDDD8] bg-white px-3.5 py-3 text-base font-normal text-[#0C2422] focus:border-[#0B7268] focus:outline-none focus:ring-2 focus:ring-[#0B7268]/25';
const title = 'text-sm font-semibold text-[#2C4643]';
const rupees = (value: number) => '₹' + value.toLocaleString('en-IN');

const toItem = (row: any): Item => ({
  id: row.id, name: row.name || row.product_name || row.service_name || '',
  price: Number(row.sellingPrice ?? row.indicativePrice ?? row.price ?? row.startingPrice ?? row.base_price ?? 0) || 0,
  image: row.images?.[0]?.media?.url || row.image || publicAssetUrl('product-images', row.image_paths?.[0]),
});

/** The customer's page itself, with every part of it editable. */
export default function StorefrontEditor({ kind, shop, products, services, reels, gold, onOpen, onSaved }: {
  kind: 'retailer' | 'provider';
  /** The shop as the dashboard loaded it, for opening hours. */
  shop?: any;
  products?: any[];
  services?: any[];
  reels: any[];
  gold?: boolean;
  onOpen: (tab: BusinessTab) => void;
  onSaved: (message: string) => void;
}) {
  const [form, setForm] = useState(EMPTY);
  const [saved, setSaved] = useState(EMPTY);
  const [slug, setSlug] = useState('');
  const [hasCover, setHasCover] = useState(true);
  const [categories, setCategories] = useState<string[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<Picture | ''>('');
  const [unfit, setUnfit] = useState<{ place: Picture; item: UnfitPicture } | null>(null);
  const [tab, setTab] = useState<'products' | 'services' | 'reels'>(products ? 'products' : 'services');
  const inputs = { cover: useRef<HTMLInputElement>(null), image: useRef<HTMLInputElement>(null) };
  const selling = kind === 'retailer';

  useEffect(() => {
    let live = true;
    void Promise.all([
      fetch('/api/partners/profile?kind=' + kind, { cache: 'no-store' }).then(async (response) => (response.ok ? (await response.json()).profile : null)),
      fetch('/api/categories').then((response) => (response.ok ? response.json() : null)).catch(() => null),
    ]).then(([row, list]) => {
      if (!live) return;
      if (!row) return setState('failed');
      const loaded: Form = {
        name: row.business_name || row.provider_name || '', category: row.primary_category || '', description: row.description || '', phone: row.contact_phone || '',
        address: row.address_line || row.workshop_address || '', locality: row.locality || '', city: row.city || '', pincode: row.pincode || '',
        latitude: row.latitude == null ? null : Number(row.latitude), longitude: row.longitude == null ? null : Number(row.longitude),
        areas: (row.service_localities || []).join(', '), workingHours: row.working_hours || '',
        image: row.logo_url || publicAssetUrl('user-avatars', row.profile_image_url) || '', cover: row.cover_image_url || '',
      };
      setForm(loaded);
      setSaved(loaded);
      setSlug(row.slug || row.id);
      setHasCover('cover_image_url' in row);
      const names = ((list?.categories || []) as any[]).filter((item) => (selling ? ['shop', 'product'] : ['service']).includes(item.category_type ?? item.categoryType)).map((item) => item.name as string);
      setCategories([...new Set([loaded.category, ...(selling ? [] : SERVICE_CATEGORIES.map((item) => item.name)), ...names])].filter(Boolean));
      setState('ready');
    }).catch(() => live && setState('failed'));
    return () => { live = false; };
  }, [kind, selling]);

  const set = (patch: Partial<Form>) => { setForm((now) => ({ ...now, ...patch })); setError(''); };
  const changed = (Object.keys(EMPTY) as (keyof Form)[]).filter((key) => form[key] !== saved[key]);

  const upload = async (place: Picture, file: File) => {
    setUploading(place);
    setError('');
    try {
      set({ [place]: (await uploadMedia(file, 'image')).url });
      setUnfit(null);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Unable to upload the picture.');
    } finally {
      setUploading('');
    }
  };
  const choose = async (place: Picture, file: File) => {
    setUnfit(null);
    const item = await checkPicture(file, place === 'cover' ? 'cover' : 'square');
    if (item) setUnfit({ place, item });
    else await upload(place, file);
  };

  const save = async (): Promise<boolean> => {
    const phone = form.phone.replace(/[\s\-()]/g, '');
    const problem = form.name.trim().length < 2 ? 'Add your business name.'
      : !/^\+?[0-9]{10,15}$/.test(phone) ? 'Add a phone number with at least 10 digits.'
        : selling && form.address.trim().length < 4 ? 'Add your shop address.'
          : selling && form.city.trim().length < 2 ? 'Add your city.'
            : selling && !/^[1-9][0-9]{5}$/.test(form.pincode) ? 'Add a 6-digit pincode.' : '';
    if (problem) { setError(problem); return false; }
    setSaving(true);
    setError('');
    try {
      // Only what was changed is sent, so this page never undoes another.
      const patch: Record<string, unknown> = Object.fromEntries(changed.map((key) => [key, form[key]]));
      if (patch.areas !== undefined) patch.areas = form.areas.split(',').map((area) => area.trim()).filter(Boolean);
      // A pin is one point and one address: both halves of a business move together.
      if (selling && ['address', 'locality', 'city', 'pincode', 'latitude', 'longitude'].some((key) => key in patch)) {
        Object.assign(patch, { address: form.address, locality: form.locality, city: form.city, pincode: form.pincode, latitude: form.latitude ?? undefined, longitude: form.longitude ?? undefined });
      }
      if (Object.keys(patch).length) {
        const response = await fetch('/api/partners/profile', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...patch, kind }) });
        const reply = await response.json().catch(() => null);
        if (!response.ok) { setError(reply?.error || 'Unable to save. Please try again.'); return false; }
        setSaved(form);
      }
      if (selling && shop) {
        const mine = await fetch('/api/storefronts/published', { cache: 'no-store' }).then((response) => response.json())
          .then((reply) => (reply.storefronts as PublishedAiStorefront[] | undefined)?.find((row) => row.retailerId === shop.id)).catch(() => undefined);
        const published = await fetch('/api/storefronts/published', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: shop.id, shopName: form.name.trim(), description: form.description.trim().slice(0, 500), websiteUrl: shop.websiteUrl || mine?.websiteUrl || '', logoUrl: form.image || null,
            templateId: mine?.templateId || STOREFRONT_THEME.id, city: form.city.slice(0, 80), category: form.category.slice(0, 80),
            products: (products || []).map(toItem).slice(0, 6).map((item) => ({ name: item.name.slice(0, 120), price: item.price ? rupees(item.price) : '', image: item.image || undefined })),
          }),
        }).catch(() => null);
        if (!published?.ok) {
          setError(`Your page is saved, but it wasn’t added to the home page. ${(await published?.json().catch(() => null))?.error || 'Please try again.'}`);
          return false;
        }
      }
      onSaved('Your storefront is saved and live.');
      return true;
    } catch {
      setError('Unable to reach Needora. Check your connection and try again.');
      return false;
    } finally {
      setSaving(false);
    }
  };
  /** Nothing typed here is lost when another section is opened. */
  const open = async (section: BusinessTab) => {
    if (changed.length && !(await save())) return;
    onOpen(section);
    window.scrollTo(0, 0);
  };

  if (state === 'loading') return <p role="status">Loading your storefront…</p>;
  if (state === 'failed') return <p role="alert" className="font-semibold text-[#B42318]">We couldn’t load your storefront. Please refresh the page.</p>;

  const address = selling ? fullAddress(form.address, form.city, form.pincode) : form.city;
  const today = DAYS.indexOf(new Date().toLocaleDateString('en-US', { weekday: 'long', timeZone: 'Asia/Kolkata' }));
  const hours = shop?.businessHours?.[String(today)];
  const hoursLine = !selling ? form.workingHours : shop?.temporarilyClosed ? 'Temporarily closed' : hours ? `Today: ${hours.isClosed ? 'Closed' : `${hours.open} – ${hours.close}`}` : '';
  const lists = { products: (products || []).map(toItem), services: (services || []).map(toItem) };
  const tabs = ([
    products && { id: 'products', label: 'Products', icon: Grid3x3, count: lists.products.length },
    services && { id: 'services', label: 'Services', icon: Wrench, count: lists.services.length },
    { id: 'reels', label: 'Reels', icon: Clapperboard, count: reels.length },
  ] as const).filter((item) => Boolean(item)) as { id: 'products' | 'services' | 'reels'; label: string; icon: typeof Wrench; count: number }[];
  const missing = [
    hasCover && !form.cover && 'cover picture', !form.image && 'logo', !form.description.trim() && 'description', selling && !hours && 'opening hours', !selling && !form.workingHours && 'working hours',
    products && !lists.products.length && 'a product', services && !lists.services.length && 'a service', !reels.length && 'a reel',
  ].filter(Boolean) as string[];
  const face = form.image || form.cover;

  const pictureButton = (place: Picture, label: string, className: string, small = false): ReactNode => (
    <button type="button" disabled={Boolean(uploading)} aria-label={label} onClick={() => inputs[place].current?.click()} className={`absolute z-10 inline-flex items-center justify-center gap-2 border border-[#CFDDD8] bg-white font-semibold text-[#0C2422] shadow-sm hover:text-[#0B7268] disabled:opacity-70 ${className}`}>
      {uploading === place ? <Loader2 className="h-[18px] w-[18px] animate-spin" /> : <Camera className="h-[18px] w-[18px]" />}
      {!small && <span>{uploading === place ? 'Uploading…' : label}</span>}
    </button>
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1 basis-64">
          <h2 className="text-xl font-bold">Your storefront</h2>
          <p className="mt-1 text-[15px] text-[#546C68]">
            {missing.length ? <>This is what customers see. Still to add: <strong className="text-[#0C2422]">{missing.join(', ')}</strong>.</> : 'This is what customers see. Everything is filled in.'}
          </p>
        </div>
        <a href={'/shops/' + cleanSlug(slug)} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#CFDDD8] bg-white px-4 font-semibold hover:border-[#0B7268]">
          <ExternalLink className="h-[18px] w-[18px] text-[#0B7268]" /> Open live page
        </a>
      </div>

      {(['cover', 'image'] as const).map((place) => (
        <input key={place} ref={inputs[place]} type="file" hidden aria-label={place === 'cover' ? 'Cover picture file' : 'Logo file'} accept="image/jpeg,image/png,image/webp" onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; if (file) void choose(place, file); }} />
      ))}

      <section aria-label="How your page looks">
        <div className="relative">
          {form.cover || form.image ? <img src={form.cover || form.image} alt="" className={styles.banner} /> : <div className={styles.banner} />}
          {hasCover && pictureButton('cover', form.cover ? 'Change cover' : 'Add cover', 'right-0 top-3 min-h-11 rounded-xl px-4 text-[15px] sm:right-3')}
        </div>
        <div className={`${styles.head} relative`}>
          <div className="relative shrink-0">
            {face ? <img src={face} alt="" className={styles.face} /> : <span className={styles.face}>{(form.name || 'N').slice(0, 1).toUpperCase()}</span>}
            {pictureButton('image', form.image ? 'Change logo' : 'Add logo', '-bottom-2 -right-2 h-11 w-11 sm:bottom-0 sm:right-0 rounded-full', true)}
          </div>
          <div className={styles.who}>
            <h2>{form.name || 'Your business name'} <BadgeCheck className={styles.tick} role="img" aria-label="Verified" /> {gold && <GoldBadge />}</h2>
            {form.category && <p className={styles.kind}>{form.category}</p>}
          </div>
          <ul className={styles.counts}>
            {tabs.map((item) => <li key={item.id}><strong>{item.count}</strong> {item.label.toLowerCase()}</li>)}
          </ul>
        </div>
        <div className={styles.bio}>
          <p className={form.description ? undefined : 'text-[#546C68]'}>{form.description || 'Your description shows here.'}</p>
          <ul className={styles.facts}>
            {address && <li><MapPin aria-hidden="true" />{address}</li>}
            {hoursLine && <li><Clock aria-hidden="true" />{hoursLine}</li>}
          </ul>
        </div>
        <div className={styles.profile} aria-hidden="true">
          <div className={`${styles.actions} pointer-events-none ${selling ? '' : styles.pairs}`}>
            <span className={`${styles.btn} ${styles.primary}`}><MessageSquare /> Send enquiry</span>
            {selling && <span className={styles.btn}>Follow</span>}
            {form.phone && <><span className={styles.btn}><Phone /> Call</span><span className={styles.btn}><MessageCircle /> WhatsApp</span></>}
            {selling && <span className={styles.btn}><Navigation /> Directions</span>}
            <span className={`${styles.btn} ${styles.icon}`}><Heart /></span>
            <span className={`${styles.btn} ${styles.icon}`}><Share2 /></span>
          </div>
        </div>
      </section>

      {unfit && <PictureFit item={unfit.item} shape={unfit.place === 'cover' ? 'cover' : 'square'} busy={Boolean(uploading)} onFitted={(file) => void upload(unfit.place, file)} onCancel={() => { setUnfit(null); inputs[unfit.place].current?.click(); }} />}

      <section className="grid gap-4 border-t border-[#DAE5E1] pt-7 sm:grid-cols-2" aria-label="Page details">
        <p className="text-[15px] text-[#546C68] sm:col-span-2">
          {hasCover && <>Cover: {sizeText(SHAPES.cover)} pixels. </>}Logo: {sizeText(SHAPES.square)} pixels. Another size is fine: we help you fit it.
        </p>
        <label className={title}>Business name<input value={form.name} maxLength={150} onChange={(event) => set({ name: event.target.value })} className={box} /></label>
        <label className={title}>Category<select value={form.category} onChange={(event) => set({ category: event.target.value })} className={box}>{categories.map((name) => <option key={name}>{name}</option>)}</select></label>
        <label className={`${title} sm:col-span-2`}>Description<textarea rows={3} maxLength={500} placeholder="What you sell or do, and what makes you different" value={form.description} onChange={(event) => set({ description: event.target.value })} className={box} /></label>
        <label className={title}>Phone, for Call and WhatsApp<input type="tel" maxLength={16} value={form.phone} onChange={(event) => set({ phone: event.target.value.replace(/[^\d+\s\-()]/g, '') })} className={box} /></label>
        {selling ? (
          <>
            <div className={title}>Opening hours<button type="button" onClick={() => void open('shop-profile')} className={`${box} flex items-center justify-between text-left hover:border-[#0B7268]`}><span>{hoursLine || 'Not added yet'}</span><span className="font-semibold text-[#0B7268]">{hours ? 'Change' : 'Add'}</span></button></div>
            <label className={`${title} sm:col-span-2`}>Address<input value={form.address} maxLength={2000} onChange={(event) => set({ address: event.target.value })} className={box} /></label>
            <label className={title}>City<input value={form.city} maxLength={150} onChange={(event) => set({ city: event.target.value })} className={box} /></label>
            <label className={title}>Pincode<input inputMode="numeric" maxLength={6} value={form.pincode} onChange={(event) => set({ pincode: event.target.value.replace(/\D/g, '') })} className={box} /></label>
            <details className="sm:col-span-2">
              <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-[#0B7268]">Move the map pin, for Directions</summary>
              <GoogleMapsView
                mode="picker"
                heightClass="h-72"
                selectedLocation={{ address: form.address, city: form.city, latitude: form.latitude, longitude: form.longitude }}
                onLocationChange={(spot: PickedLocationPayload) => setForm((now) => ({
                  ...now, address: spot.address || now.address, locality: spot.locality || now.locality, city: spot.city || now.city,
                  pincode: /^[1-9][0-9]{5}$/.test(spot.postalCode || '') ? spot.postalCode! : now.pincode, latitude: spot.latitude, longitude: spot.longitude,
                }))}
              />
            </details>
          </>
        ) : (
          <>
            <label className={title}>Working hours<input value={form.workingHours} maxLength={200} placeholder="09:00 AM - 08:00 PM" onChange={(event) => set({ workingHours: event.target.value })} className={box} /></label>
            <label className={`${title} sm:col-span-2`}>Areas you serve, separated by commas<input value={form.areas} onChange={(event) => set({ areas: event.target.value })} className={box} /></label>
          </>
        )}
      </section>

      <section aria-label="Photos and price card" className="flex flex-wrap gap-3">
        <button type="button" onClick={() => void open('photos')} className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-[#CFDDD8] bg-white px-4 font-semibold hover:border-[#0B7268]"><Images className="h-5 w-5 text-[#0B7268]" aria-hidden="true" /> {selling ? 'Add store photos' : 'Add work photos'}</button>
        <button type="button" onClick={() => void open('price-card')} className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-[#CFDDD8] bg-white px-4 font-semibold hover:border-[#0B7268]"><ScrollText className="h-5 w-5 text-[#0B7268]" aria-hidden="true" /> Menu or rate card</button>
      </section>

      <section aria-label="What your page shows">
        <div className={`${styles.nav} !static`} role="tablist" aria-label="Your page">
          {tabs.map(({ id, label, icon: Icon }) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}><Icon aria-hidden="true" /> {label}</button>)}
        </div>
        <div className={`${styles.products} pt-6`}>
          <button type="button" onClick={() => void open(tab)} className="flex aspect-square w-full flex-col items-center justify-center gap-2 self-start rounded-[10px] border border-dashed border-[#0B7268] bg-[#F5F8F6] font-semibold text-[#0B7268] hover:bg-[#E3F1EC]">
            <Plus className="h-6 w-6" /> Add {tab === 'products' ? 'product' : tab === 'services' ? 'service' : 'reel'}
          </button>
          {(tab === 'reels' ? reels.map((reel) => ({ id: reel.id, name: reel.caption || 'Reel', price: 0, image: reel.media?.[0]?.media?.videoMetadata?.thumbnailUrl })) : lists[tab]).slice(0, 7).map((item: Item) => (
            <div key={item.id} className="min-w-0">
              {item.image ? <img loading="lazy" src={item.image} alt="" /> : <span className={styles.noProduct}><Grid3x3 aria-hidden="true" /></span>}
              <h3>{item.name}</h3>
              {item.price > 0 && <p className={styles.price}>{rupees(item.price)}</p>}
            </div>
          ))}
        </div>
      </section>

      <div className="sticky bottom-[calc(60px+env(safe-area-inset-bottom))] z-20 -mx-4 border-t border-[#DAE5E1] bg-white px-4 py-3 lg:bottom-0 lg:mx-0 lg:px-0">
        {error && <p role="alert" className="mb-2 font-semibold text-[#B42318]">{error}</p>}
        <div className="flex items-center gap-4">
          <button type="button" disabled={saving || Boolean(uploading)} onClick={() => void save()} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#0B7268] px-6 font-bold text-white hover:bg-[#095A54] disabled:opacity-50">
            {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Check className="h-5 w-5" />} {saving ? 'Saving…' : 'Save and publish'}
          </button>
          <span className="text-sm text-[#546C68]">{changed.length ? 'You have changes to save.' : 'All changes saved.'}</span>
        </div>
      </div>
    </div>
  );
}
