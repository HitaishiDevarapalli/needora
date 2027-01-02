'use client';

import { TOP_PRICE } from '@/lib/topPrice';
import { portalOf } from '@/lib/auth/portal';
import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Briefcase, Building2, CheckCircle2, Clock, FileText, Hash, Loader2, MapPin, Store, Wrench } from 'lucide-react';
import MediaUpload from '@/components/MediaUpload';
import { ApplicationStatusTimeline } from '@/components/PartnerApplicationPopup';
import { navigateBackSafely } from '@/lib/navigation';
import { sameCategory } from '@/lib/catalog/subcategories';
import { SERVICE_CATEGORIES, SHOP_CATEGORIES } from '@/lib/catalog/taxonomy';
import { getClientAuthSession } from '@/lib/auth/clientSessionCache';
import { getStoredAutofill, saveAutofillDetails } from '@/lib/autofill';
import { mobileDigits } from '@/lib/phone';
import { openBusinessFromAddress } from '@/lib/chooseBusiness';
import { getStoredCity } from '@/lib/preferences';
import AccountStep, { type AccountErrors } from './AccountStep';
import MapCard, { type PickedPlace } from './MapCard';
import { AreaField, ChoiceCards, ConfirmBox, Label, Note, PhoneField, Problem, RegisterShell, SelectField, StepActions, StepTitle, TextField } from './RegisterKit';

type Kind = 'retailer' | 'service';
type BusinessType = 'sole' | 'partnership' | 'llp' | 'company' | 'other';

const TYPES: { id: BusinessType; title: string; about: string; documents: string[] }[] = [
  { id: 'sole', title: 'Sole proprietorship', about: 'One owner. You’ll need: PAN, Udyam or a shop licence.', documents: ['Owner PAN card', 'Udyam registration', 'Shop & Establishment licence', 'Trade licence', 'GST certificate'] },
  { id: 'partnership', title: 'Partnership', about: 'Two or more partners. You’ll need: the firm’s PAN or GST certificate.', documents: ['Firm PAN card', 'GST certificate', 'Partnership deed'] },
  { id: 'llp', title: 'LLP', about: 'Limited Liability Partnership. You’ll need: LLP PAN or GST certificate.', documents: ['LLP PAN card', 'GST certificate', 'LLP incorporation certificate'] },
  { id: 'company', title: 'Private or public limited company', about: 'Incorporated company. You’ll need: the certificate with your CIN.', documents: ['Certificate of incorporation (CIN)', 'Company PAN card', 'GST certificate'] },
  { id: 'other', title: 'Other', about: 'Trust, society, HUF or similar. You’ll need: its PAN or GST certificate.', documents: ['Entity PAN card', 'GST certificate', 'Registration certificate'] },
];
const CITIES = ['Nidamanuru', 'Vijayawada', 'Ramavarapadu', 'Poranki', 'Amaravati', 'Anantapur', 'Eluru', 'Guntur', 'Kadapa', 'Kakinada', 'Kurnool', 'Machilipatnam', 'Mangalagiri', 'Nellore', 'Ongole', 'Rajahmundry', 'Srikakulam', 'Tenali', 'Tirupati', 'Visakhapatnam', 'Vizianagaram'];
const HOURS = '08:00 AM - 08:00 PM';

const EMPTY = {
  ownerName: '', email: '', phone: '',
  businessName: '', businessType: '' as BusinessType | '', categories: [] as string[], otherCategory: '', description: '',
  address: '', locality: '', city: '', pincode: '', latitude: null as number | null, longitude: null as number | null,
  skills: '', areas: '', hours: HOURS,
  image: '', documentType: '', document: '', gstin: '',
};
type Form = typeof EMPTY;
type Errors = Partial<Record<keyof Form, string>>;

/** Names the server uses for the same answers. */
const SERVER_NAMES: Record<string, keyof Form> = {
  providerName: 'businessName', contactPerson: 'ownerName', categoryName: 'categories', serviceCategories: 'categories', kycDocUrl: 'document',
  kycDocType: 'documentType', workingHours: 'hours', serviceLocations: 'areas', imageUrl: 'image', profileImage: 'image',
};

/** What a business offers decides which form it gets, so this is asked first. */
const OFFERS = [
  { id: 'products', title: 'Products', about: 'I sell items. Customers order them.', path: '/partner/retailer' },
  { id: 'services', title: 'Services', about: 'I do work for people. Customers book me.', path: '/partner/service' },
  { id: 'both', title: 'Products and services', about: 'The same business sells items and also takes bookings. One form, one dashboard.', path: '/partner/retailer?also=services' },
] as const;
const OTHER = 'Other (not in this list)';

const list = (value: string) => value.split(',').map((item) => item.trim()).filter(Boolean);
/** The unfinished form stays in this tab only, per account, so a refresh does not lose it. */
const draftKey = (kind: string, userId: string) => `needora_register_draft_v2:${kind}:${userId}`;
/** Retailers' business type is saved with the document: "Partnership: Firm PAN card". */
const readDocument = (saved: string) => {
  const type = TYPES.find((item) => saved.startsWith(`${item.title}: `));
  return type ? { businessType: type.id, documentType: saved.slice(type.title.length + 2) } : { businessType: '' as const, documentType: '' };
};

export default function PartnerRegistration({ kind }: { kind: Kind }) {
  const shop = kind === 'retailer';
  // Someone who offers both fills in the shop form, plus the one thing it doesn't ask.
  const search = useSearchParams();
  const both = search.get('also') === 'services' && shop;
  // An owner adding one more business starts with an empty form instead of the one they already have.
  const another = search.get('new') === '1';
  const base = shop ? '/partner/retailer' : '/partner/service';
  const query = [both && 'also=services', another && 'new=1'].filter(Boolean).join('&');
  const path = base + (query ? '?' + query : '');
  const dashboard = '/business';
  const categories = shop ? SHOP_CATEGORIES : SERVICE_CATEGORIES;
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const draft = another ? `${kind}-new` : kind;
  const [edited, setEdited] = useState(false);
  const addressFromMap = useRef(false);
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState('');
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [status, setStatus] = useState('');
  const [reviewNote, setReviewNote] = useState('');
  const [form, setForm] = useState<Form>(EMPTY);
  const [otherCity, setOtherCity] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [problem, setProblem] = useState<React.ReactNode>('');
  const [sending, setSending] = useState(false);
  const [service, setService] = useState('');
  const [otherService, setOtherService] = useState('');
  const [firstService, setFirstService] = useState({ name: '', price: '' });

  const change = (values: Partial<Form>) => {
    setEdited(true);
    setForm((prev) => ({ ...prev, ...values }));
    setErrors((prev) => {
      const next = { ...prev };
      (Object.keys(values) as (keyof Form)[]).forEach((key) => delete next[key]);
      return next;
    });
  };
  const bind = (key: 'businessName' | 'otherCategory' | 'description' | 'address' | 'locality' | 'city' | 'pincode' | 'skills' | 'areas' | 'hours' | 'gstin') => ({
    name: key,
    value: form[key],
    error: errors[key],
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => change({ [key]: event.target.value }),
  });
  const go = (next: 1 | 2 | 3) => {
    setStep(next);
    window.scrollTo({ top: 0 });
  };

  useEffect(() => {
    let live = true;
    Promise.all([
      getClientAuthSession(),
      another ? null : openBusinessFromAddress().then(() => fetch(`/api/partners/profile?kind=${shop ? 'retailer' : 'provider'}`, { cache: 'no-store' })).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ])
      .then(([auth, saved]) => {
        if (!live) return;
        const area = getStoredCity().split(',').map((part) => part.trim()).find((part) => CITIES.includes(part));
        if (!auth.authenticated || !auth.session) {
          setForm((prev) => ({ ...prev, city: area || '' }));
          return;
        }
        const { session } = auth;
        const known = getStoredAutofill();
        const row = saved?.profile;
        // "Beauty & Salon" from before is our "Beauty Parlour" now.
        const ours = row && categories.find((category) => sameCategory(category.name, row.primary_category || ''))?.name;
        const file = shop || row ? row?.kyc_document_path : '';
        const stored: Partial<Form> = row
          ? {
              ownerName: row.legal_name || session.name || '',
              email: row.contact_email || '',
              phone: mobileDigits(row.contact_phone || ''),
              businessName: row.business_name || row.provider_name || '',
              categories: [ours || 'Other'],
              otherCategory: ours ? '' : row.primary_category || '',
              description: row.description || '',
              address: row.address_line || '',
              locality: row.locality || '',
              city: row.city || '',
              pincode: row.pincode || '',
              latitude: row.latitude ?? null,
              longitude: row.longitude ?? null,
              skills: (row.skills || []).join(', '),
              areas: (row.service_localities || []).join(', '),
              hours: typeof row.working_hours === 'string' ? row.working_hours : HOURS,
              image: row.logo_url || row.profile_image_url || '',
              ...(shop ? readDocument(row.trade_license_number || '') : {}),
              document: file?.startsWith(session.userId + '/') ? file : '',
              gstin: row.gstin || '',
            }
          : {
              ownerName: session.name || known.name || '',
              email: session.email || known.email || '',
              phone: mobileDigits(session.phone || known.phone || ''),
              address: known.address || '',
              locality: known.locality || '',
              city: known.city || area || '',
              pincode: known.pincode || '',
            };
        let unfinished: Partial<Form> = {};
        try {
          unfinished = JSON.parse(sessionStorage.getItem(draftKey(draft, session.userId)) || '{}');
        } catch {
          // An unreadable draft is ignored.
        }
        const next = { ...EMPTY, ...stored, ...unfinished };
        setForm(next);
        setOtherCity(Boolean(next.city) && !CITIES.includes(next.city));
        setUserId(session.userId);
        if (row) {
          const current = (shop ? row.kyc_status : row.approval_status) || 'pending';
          setStatus(current);
          setReviewNote((shop ? row.kyc_rejection_reason : row.review_notes) || '');
          setStep(['rejected', 'requires_reupload'].includes(current) || (current === 'under_review' && row.review_notes) ? 2 : 3);
        }
      })
      .catch(() => undefined)
      .finally(() => live && setReady(true));
    return () => {
      live = false;
    };
  }, [draft, another, shop, categories]);

  useEffect(() => {
    if (!userId || !edited) return;
    try {
      sessionStorage.setItem(draftKey(draft, userId), JSON.stringify(form));
    } catch {
      // The form still works when the browser blocks storage.
    }
  }, [form, userId, draft, edited]);

  const fail = (text: React.ReactNode, fields: Errors = {}) => {
    setProblem(text);
    setErrors(fields);
    if (fields.ownerName || fields.email || fields.phone) {
      go(1);
      return;
    }
    const first = Object.keys(fields)[0];
    requestAnimationFrame(() => {
      const target = first && formRef.current?.querySelector<HTMLElement>(`[name="${first}"],[data-field="${first}"]`);
      if (!target) return;
      target.scrollIntoView({ block: 'center' });
      target.focus({ preventScroll: true });
    });
  };

  const pick = (place: PickedPlace) => {
    // What the owner typed wins over the map's guess.
    const useAddress = Boolean(shop && place.pincode && place.address && (!form.address.trim() || addressFromMap.current));
    if (useAddress) addressFromMap.current = true;
    if (place.pincode && place.city) setOtherCity(!CITIES.includes(place.city));
    change({
      latitude: place.latitude,
      longitude: place.longitude,
      ...(useAddress ? { address: place.address } : {}),
      ...(place.pincode ? { pincode: place.pincode, city: place.city || form.city, locality: place.locality || form.locality } : {}),
    });
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (sending) return;
    setProblem('');
    setErrors({});
    if (!form.categories.length) return fail('Choose what you do.', { categories: 'Choose at least one.' });
    if (!form.document) return fail('Add a document so we can verify the business.', { document: 'Upload a clear photo or PDF.' });
    setSending(true);
    try {
      let { latitude, longitude } = form;
      if (latitude == null || longitude == null) {
        const query = encodeURIComponent(`${shop ? form.address + ', ' : ''}${form.city}, Andhra Pradesh ${form.pincode}`);
        const found = await fetch(`/api/maps/geocode?address=${query}`, { cache: 'no-store' }).then((r) => r.json()).catch(() => null);
        latitude = found?.results?.[0]?.latitude ?? null;
        longitude = found?.results?.[0]?.longitude ?? null;
      }
      const chosen = form.categories.map((name) => (name === 'Other' ? form.otherCategory.trim() : name)).filter(Boolean);
      const common = {
        phone: form.phone, email: form.email.trim(), description: form.description, city: form.city, state: 'Andhra Pradesh',
        pincode: form.pincode, latitude, longitude, kycDocUrl: form.document, newBusiness: another,
      };
      const type = TYPES.find((item) => item.id === form.businessType);
      const response = await fetch('/api/partners/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          shop
            ? {
                ...common, type: 'retailer', businessName: form.businessName, ownerName: form.ownerName, categoryName: chosen[0], address: form.address,
                locality: form.locality, imageUrl: form.image, kycDocType: `${type?.title}: ${form.documentType}`, gstin: form.gstin.replace(/\s/g, ''),
              }
            : {
                ...common, type: 'service', providerName: form.businessName, contactPerson: form.ownerName, serviceCategories: chosen,
                skills: list(form.skills).length ? list(form.skills) : chosen, serviceLocations: list(form.areas).length ? list(form.areas) : [form.city],
                workingHours: form.hours, profileImage: form.image,
              }
        ),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        if (body?.checkRequired) {
          window.location.assign('/security-check?next=' + encodeURIComponent(path));
          return;
        }
        if (response.status === 401) return fail(<>Your session has ended. <Link href={`/login?next=${encodeURIComponent(path)}`} className="underline">Sign in again</Link>; what you typed is kept in this tab.</>);
        const fields: Errors = {};
        for (const issue of (body?.issues || []) as { path?: string[]; message: string }[]) {
          const name = issue.path?.[0] || '';
          const key = SERVER_NAMES[name] || (name in EMPTY ? (name as keyof Form) : undefined);
          if (key) fields[key] ??= issue.message;
        }
        return fail(body?.error || 'The application could not be sent. Please try again.', fields);
      }
      // The shop is saved by now. If this part fails it can be turned on later, in the dashboard.
      if (both && service) {
        await fetch('/api/business/offer', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'services', on: true, category: service === 'Other' ? otherService.trim() : service, items: [{ name: firstService.name, price: Number(firstService.price) }] }) }).catch(() => null);
      }
      saveAutofillDetails({
        name: form.ownerName, phone: form.phone, email: form.email, address: form.address, locality: form.locality,
        city: form.city, pincode: form.pincode, latitude, longitude,
      });
      setEdited(false);
      sessionStorage.removeItem(draftKey(draft, userId));
      // It exists now, so a refresh shows this business and not another empty form.
      if (another) window.history.replaceState(null, '', base);
      setStatus('pending');
      setReviewNote('');
      setConfirmed(false);
      go(3);
      window.dispatchEvent(new Event('needora_auth_update'));
    } catch {
      fail('We couldn’t reach Needora. Check your connection and try again.');
    } finally {
      setSending(false);
    }
  };

  const switchOffer = (id: (typeof OFFERS)[number]['id']) => {
    const next = OFFERS.find((item) => item.id === id)!.path;
    // What is typed so far goes along to the other form.
    if (userId) try { sessionStorage.setItem(draftKey((id === 'services' ? 'service' : 'retailer') + (another ? '-new' : ''), userId), JSON.stringify(form)); } catch { /* They can type it again. */ }
    router.replace(another ? next + (next.includes('?') ? '&' : '?') + 'new=1' : next);
  };
  const offer = both ? 'both' : shop ? 'products' : 'services';

  const back = () => (step === 2 ? go(1) : navigateBackSafely(router, '/sell'));
  const approved = status === 'approved' || status === 'active';
  const waiting = status === 'pending' || status === 'under_review';
  const documents = TYPES.find((item) => item.id === form.businessType)?.documents || [];
  const accountErrors: AccountErrors = { name: errors.ownerName, email: errors.email, phone: errors.phone };

  return (
    <RegisterShell step={step} onBack={back} signedIn={!ready || Boolean(userId)} signInHref={`/login?next=${encodeURIComponent(path)}`}>
      {!ready ? (
        <p role="status" className="flex items-center justify-center gap-2 py-20 text-[15px] text-[#546C68]"><Loader2 className="h-5 w-5 animate-spin" /> Getting your details…</p>
      ) : step === 1 ? (
        <>
        {!status && <div className="mb-8"><ChoiceCards label="What does your business offer?" name="offer" options={[...OFFERS]} value={offer} onChange={switchOffer} /></div>}
        <AccountStep
          signedIn={Boolean(userId)}
          values={{ name: form.ownerName, email: form.email, phone: form.phone }}
          errors={accountErrors}
          problem={typeof problem === 'string' ? problem : ''}
          returnTo={path}
          board={shop ? 'retailer' : 'service'}
          onChange={({ name, ...rest }) => { setProblem(''); change({ ...rest, ...(name === undefined ? {} : { ownerName: name }) }); }}
          onSession={(session) => setUserId(session.userId)}
          onDone={() => { setProblem(''); go(2); }}
        />
        </>
      ) : step === 2 ? (
        <form ref={formRef} onSubmit={submit} className="space-y-6">
          <StepTitle title="Business details" about="Help customers find and contact your business." />
          {reviewNote && !waiting && <div className="rounded-xl bg-[#FFF4DC] px-4 py-3 text-[14px] text-[#5C3D00]"><strong>Our reviewer asked for a change:</strong> {reviewNote}</div>}

          {shop && (
            <ChoiceCards label="Business type" name="businessType" options={TYPES} value={form.businessType} error={errors.businessType}
              onChange={(businessType) => change({ businessType, documentType: TYPES.find((item) => item.id === businessType)!.documents[0] })} />
          )}
          <TextField label={shop ? 'Shop name' : 'Business name'} icon={shop ? Store : Wrench} required minLength={2} maxLength={150} autoComplete="organization" placeholder={shop ? 'Name on your board' : 'For example, Ramesh AC Care'} hint="This is what customers see on Needora." {...bind('businessName')} />

          {shop ? (
            <SelectField label={both ? 'What do you sell?' : 'Category'} icon={Briefcase} name="categories" required value={form.categories[0] || ''} onChange={(event) => change({ categories: [event.target.value] })} error={errors.categories}>
              <option value="" disabled>Select category</option>
              {categories.map((category) => <option key={category.id}>{category.name}</option>)}
              <option value="Other">{OTHER}</option>
            </SelectField>
          ) : (
            <fieldset data-field="categories" tabIndex={-1} className="outline-none">
              <legend className="mb-2 text-[14px] font-semibold">What do you do? Choose all that fit</legend>
              <div className="flex flex-wrap gap-2">
                {[...categories.map((category) => category.name), 'Other'].map((name) => {
                  const on = form.categories.includes(name);
                  return (
                    <label key={name} className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-[14px] font-semibold transition has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-[#0B7268]/20 ${on ? 'border-[#0B7268] bg-[#F1F8F5] text-[#0B7268]' : 'border-[#CFDDD8] hover:border-[#8FB0A8]'}`}>
                      <input type="checkbox" className="sr-only" checked={on} onChange={() => change({ categories: on ? form.categories.filter((item) => item !== name) : [...form.categories, name] })} />
                      {on && <CheckCircle2 className="h-4 w-4" />}{name === 'Other' ? OTHER : name}
                    </label>
                  );
                })}
              </div>
              <Note error={errors.categories} />
            </fieldset>
          )}
          {form.categories.includes('Other') && <TextField label={shop ? 'Write what you sell' : 'Write the service you offer'} icon={Briefcase} required minLength={2} maxLength={100} placeholder={shop ? 'For example, pet supplies' : 'For example, CCTV repair'} {...bind('otherCategory')} />}
          {both && (
            <SelectField label="Main service you offer" icon={Wrench} name="service" required value={service} onChange={(event) => setService(event.target.value)} hint="You can add all your services later.">
              <option value="" disabled>Select service</option>
              {SERVICE_CATEGORIES.map((item) => <option key={item.id}>{item.name}</option>)}
              <option value="Other">{OTHER}</option>
            </SelectField>
          )}
          {both && service === 'Other' && <TextField label="Write the service you offer" icon={Wrench} name="otherService" required minLength={2} maxLength={100} placeholder="For example, CCTV repair" value={otherService} onChange={(event) => setOtherService(event.target.value)} />}
          {both && (
            <div className="grid gap-6 sm:grid-cols-2 sm:gap-4">
              <TextField label="Your first service" icon={Wrench} name="firstService" required minLength={2} maxLength={150} placeholder="For example, Haircut" value={firstService.name} onChange={(event) => setFirstService({ ...firstService, name: event.target.value })} />
              <TextField label="Starting price (₹)" icon={Hash} name="firstPrice" type="number" inputMode="decimal" min={1} max={TOP_PRICE} step="any" required value={firstService.price} onChange={(event) => setFirstService({ ...firstService, price: event.target.value })} />
            </div>
          )}
          <AreaField label={shop ? 'About the shop' : 'About your work'} required minLength={5} maxLength={5000} placeholder={shop ? 'What you sell and what customers come to you for' : 'Your experience and the jobs you take on'} {...bind('description')} />
          {!shop && (
            <>
              <TextField label="Skills" icon={Wrench} maxLength={500} placeholder="Inverter setup, MCB repair" hint="Separate them with commas. You can leave this blank." {...bind('skills')} />
              <TextField label="Working hours" icon={Clock} required minLength={2} maxLength={200} {...bind('hours')} />
              <TextField label="Areas you serve" icon={MapPin} maxLength={500} placeholder="Benz Circle, Patamata" hint="Separate them with commas. Leave blank for your whole city." {...bind('areas')} />
            </>
          )}

          {shop && (
            <>
              <TextField label="Address line 1" icon={MapPin} required minLength={4} maxLength={2000} autoComplete="street-address" placeholder="Building, street" {...bind('address')} onChange={(event) => { addressFromMap.current = false; change({ address: event.target.value }); }} />
              <TextField label="Area or landmark" icon={MapPin} maxLength={200} placeholder="Optional" {...bind('locality')} />
            </>
          )}
          <div className="grid gap-6 sm:grid-cols-2 sm:gap-4">
            <SelectField label="State" icon={MapPin} name="state" value="Andhra Pradesh" onChange={() => undefined} hint="We serve Andhra Pradesh for now.">
              <option>Andhra Pradesh</option>
            </SelectField>
            <SelectField
              label="City" icon={Building2} name="cityChoice" required autoComplete="address-level2" value={otherCity ? 'Other' : form.city} error={otherCity ? undefined : errors.city}
              onChange={(event) => { const other = event.target.value === 'Other'; setOtherCity(other); change({ city: other ? '' : event.target.value }); }}
            >
              <option value="" disabled>Select city</option>
              {CITIES.map((city) => <option key={city}>{city}</option>)}
              <option value="Other">Another town or village</option>
            </SelectField>
            {otherCity && <TextField label="Town or village" icon={Building2} required minLength={2} maxLength={100} {...bind('city')} />}
            <TextField label="Pincode" icon={Hash} required inputMode="numeric" maxLength={6} pattern="[1-9][0-9]{5}" title="Enter a 6-digit pincode" autoComplete="postal-code" placeholder="6 digits" {...bind('pincode')} onChange={(event) => change({ pincode: event.target.value.replace(/\D/g, '') })} />
          </div>
          <MapCard latitude={form.latitude} longitude={form.longitude} city={form.city} onPick={pick} />
          <PhoneField label="Display phone number" name="displayPhone" value={form.phone} locked hint="Customers will see the mobile number from the previous step." />

          <section className="space-y-4 rounded-2xl border border-[#CFDDD8] p-4 sm:p-5" data-field="document" tabIndex={-1} aria-label="Business proof">
            <div>
              <h2 className="flex items-center gap-2 text-[15px] font-bold"><FileText className="h-[18px] w-[18px] text-[#0B7268]" /> Private ID or business document</h2>
              <p className="mt-1.5 text-[13px] text-[#546C68]">Only you and Needora’s reviewers can open it. Customers never see it.</p>
            </div>
            {shop && documents.length > 0 && (
              <div className="grid gap-4 sm:grid-cols-2">
                <SelectField label="Document" icon={FileText} name="documentType" required value={form.documentType} onChange={(event) => change({ documentType: event.target.value })} error={errors.documentType}>
                  {documents.map((name) => <option key={name}>{name}</option>)}
                </SelectField>
                <TextField label="GSTIN" icon={Hash} maxLength={18} autoCapitalize="characters" placeholder="Optional" {...bind('gstin')} />
              </div>
            )}
            <MediaUpload purpose="kyc" label={form.document ? 'Replace the document' : shop ? 'Upload the document' : 'Upload Aadhaar, PAN or a trade certificate'} onUploaded={({ storageKey }) => { setProblem(''); change({ document: storageKey }); }} />
            <Note error={errors.document} />
            {form.document && (
              <a href={`/api/media/document?portal=${portalOf(window.location.pathname)}&path=${encodeURIComponent(form.document)}`} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-2 text-[14px] font-semibold text-[#0B7268] underline">
                <CheckCircle2 className="h-4 w-4" /> Check the document you added
              </a>
            )}
          </section>
          <div>
            <Label>{shop ? 'Shop photo for customers' : 'Photo of your work for customers'} <span className="font-normal text-[#546C68]">(optional)</span></Label>
            <p className="mb-3 rounded-xl bg-[#FEF3F2] px-4 py-3 text-[14px] text-[#8A1C12]"><strong>Everyone can see this photo.</strong> Add your shop, your work or your logo. Never add Aadhaar, PAN or any other ID here.</p>
            {form.image ? (
              <div className="flex flex-wrap items-center gap-4">
                <img src={form.image} alt="The photo customers will see" className="h-32 w-48 rounded-xl border border-[#CFDDD8] object-cover" />
                <button type="button" onClick={() => change({ image: '' })} className="min-h-11 text-[14px] font-semibold text-[#0B7268] underline">Remove photo</button>
              </div>
            ) : <MediaUpload purpose="image" label="Upload a photo of your business" onUploaded={({ url }) => change({ image: url })} />}
          </div>

          <ConfirmBox checked={confirmed} onChange={setConfirmed}>
            I confirm that these business details are true and complete. I understand that Needora may suspend or remove the listing if any of them is found to be false or misleading.
          </ConfirmBox>
          <Problem>{problem}</Problem>
          <StepActions onBack={() => go(1)} busy={sending} busyLabel="Sending…">{status ? 'Send again' : 'Submit listing'}</StepActions>
        </form>
      ) : (
        <section className="text-center">
          <span className={`mx-auto grid h-20 w-20 place-items-center rounded-full ${approved || waiting ? 'bg-[#E3F1EC] text-[#0E8A6B]' : 'bg-[#FFF4DC] text-[#8A5A00]'}`}>
            {approved || waiting ? <CheckCircle2 className="h-10 w-10" /> : <Clock className="h-10 w-10" />}
          </span>
          <h1 className="mt-6 text-[26px] font-bold leading-tight">{approved ? 'You’re approved' : waiting ? 'Your listing is with our team' : 'This listing is suspended'}</h1>
          <p className="mx-auto mt-2 max-w-md text-[15px] leading-relaxed text-[#546C68]">
            {approved
              ? 'Your dashboard is open. Add what you offer and start answering customers.'
              : waiting
                ? <><strong className="text-[#0C2422]">{form.businessName}</strong> goes live once we’ve checked your document. We’ll send you a notification.</>
                : 'Contact Needora support to reopen it.'}
          </p>
          {(approved || waiting) && <div className="mt-8 text-left"><ApplicationStatusTimeline status={status} /></div>}
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <Link href={approved ? dashboard : waiting ? '/merchant/pending-kyc' : '/contact'} className="inline-flex min-h-[52px] items-center justify-center rounded-xl bg-[#062B2A] px-6 text-[16px] font-bold text-white hover:bg-[#0B7268]">
              {approved ? 'Open your dashboard' : waiting ? 'Track application' : 'Contact support'}
            </Link>
            {waiting
              ? <button type="button" onClick={() => go(2)} className="min-h-[52px] rounded-xl border border-[#CFDDD8] px-6 text-[16px] font-semibold hover:bg-[#F5F8F6]">Correct the details</button>
              : approved
                ? <Link href="/sell?new=1" className="inline-flex min-h-[52px] items-center justify-center rounded-xl border border-[#CFDDD8] px-6 text-[16px] font-semibold hover:bg-[#F5F8F6]">Add another business</Link>
                : <Link href="/" className="inline-flex min-h-[52px] items-center justify-center rounded-xl border border-[#CFDDD8] px-6 text-[16px] font-semibold hover:bg-[#F5F8F6]">Go to Needora</Link>}
          </div>
        </section>
      )}
    </RegisterShell>
  );
}
