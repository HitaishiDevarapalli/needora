'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, FileText, Loader2, Store } from 'lucide-react';
import MediaUpload from '@/components/MediaUpload';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import GoogleMapsView from '@/components/maps/GoogleMapsView';
import PartnerApplicationPopup, { ApplicationStatusTimeline } from '@/components/PartnerApplicationPopup';
import { navigateBackSafely } from '@/lib/navigation';
import { SHOP_CATEGORIES } from '@/lib/catalog/taxonomy';
import { getClientAuthSession } from '@/lib/auth/clientSessionCache';
import { getStoredAutofill, saveAutofillDetails } from '@/lib/autofill';

const DOCUMENT_TYPES = [
  'Shop & Establishment License / GSTIN',
  'Udyam MSME Registration',
  'Trade License',
  'Owner PAN / Aadhaar Business Proof',
];
const EDITABLE = ['pending', 'rejected', 'requires_reupload'];

const EMPTY = {
  businessName: '',
  ownerName: '',
  phone: '',
  email: '',
  categoryName: SHOP_CATEGORIES[0].name,
  otherCategory: '',
  description: '',
  address: '',
  locality: '',
  city: 'Nidamanuru',
  pincode: '',
  latitude: null as number | null,
  longitude: null as number | null,
  imageUrl: '',
  kycDocType: DOCUMENT_TYPES[0],
  kycDocUrl: '',
  gstin: '',
};
type Form = typeof EMPTY;
type Errors = Partial<Record<keyof Form, string>>;

/** The unfinished form stays in this tab only, per account, so a refresh does not lose it. */
const draftKey = (userId: string) => `needora_retailer_apply_draft:${userId}`;

const INPUT =
  'block w-full rounded-lg border bg-white px-3 py-2.5 text-base text-[#0C2422] sm:text-sm focus:outline-none focus:border-[#0B7268] focus:ring-2 focus:ring-[#0B7268]/20';

function Field({
  label,
  hint,
  error,
  className = '',
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  className?: string;
  children: React.ReactElement<Record<string, unknown>>;
}) {
  const id = useId();
  const note = error || hint;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-[#0A3B39]">
        {label}
      </label>
      {React.cloneElement(children, {
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': note ? `${id}-note` : undefined,
        className: `${INPUT} ${error ? 'border-[#DC2626]' : 'border-[#BFD0CB]'} ${children.props.className || ''}`,
      })}
      {note && (
        <p id={`${id}-note`} className={`mt-1 text-xs ${error ? 'font-semibold text-[#B91C1C]' : 'text-[#546C68]'}`}>
          {note}
        </p>
      )}
    </div>
  );
}

export default function RetailerApplicationPage() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const documentRef = useRef<HTMLDivElement>(null);
  const addressFromMap = useRef(false);
  const [userId, setUserId] = useState('');
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState('');
  const [reviewNote, setReviewNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [popupOpen, setPopupOpen] = useState(false);
  const [form, setForm] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [problem, setProblem] = useState('');
  const [signedOut, setSignedOut] = useState(false);

  const change = (values: Partial<Form>) => {
    setForm((prev) => ({ ...prev, ...values }));
    setErrors((prev) => {
      const next = { ...prev };
      (Object.keys(values) as (keyof Form)[]).forEach((key) => delete next[key]);
      return next;
    });
  };
  const bind = (key: 'businessName' | 'ownerName' | 'phone' | 'email' | 'otherCategory' | 'description' | 'address' | 'locality' | 'city' | 'pincode' | 'gstin') => ({
    name: key,
    value: form[key],
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => change({ [key]: event.target.value }),
  });

  useEffect(() => {
    let live = true;
    Promise.all([
      getClientAuthSession(),
      fetch('/api/partners/profile?kind=retailer', { cache: 'no-store' })
        .then((response) => (response.ok ? response.json() : null))
        .catch(() => null),
    ])
      .then(([auth, saved]) => {
        if (!live || !auth.authenticated || !auth.session) return;
        const { session } = auth;
        const known = getStoredAutofill();
        const row = saved?.profile;
        const listed = !row || SHOP_CATEGORIES.some((category) => category.name === row.primary_category);
        const ownFile = (path?: string | null) => (path && path.startsWith(session.userId + '/') ? path : '');
        const stored: Partial<Form> = row
          ? {
              businessName: row.business_name || '',
              ownerName: row.legal_name || '',
              phone: row.contact_phone || '',
              email: row.contact_email || '',
              categoryName: listed ? row.primary_category : 'Other',
              otherCategory: listed ? '' : row.primary_category,
              description: row.description || '',
              address: row.address_line || '',
              locality: row.locality || '',
              city: row.city || '',
              pincode: row.pincode || '',
              latitude: row.latitude ?? null,
              longitude: row.longitude ?? null,
              imageUrl: row.logo_url || '',
              kycDocType: DOCUMENT_TYPES.includes(row.trade_license_number) ? row.trade_license_number : DOCUMENT_TYPES[0],
              kycDocUrl: ownFile(row.kyc_document_path),
              gstin: row.gstin || '',
            }
          : {
              ownerName: session.name || known.name || '',
              email: session.email || known.email || '',
              phone: session.phone || known.phone || '',
              address: known.address || '',
              locality: known.locality || '',
              city: known.city || EMPTY.city,
              pincode: known.pincode || '',
            };
        let draft: Partial<Form> = {};
        try {
          draft = JSON.parse(sessionStorage.getItem(draftKey(session.userId)) || '{}');
        } catch {
          // An unreadable draft is ignored.
        }
        setForm({ ...EMPTY, ...stored, ...draft });
        setStatus(row ? row.kyc_status || 'pending' : '');
        setReviewNote(row?.kyc_rejection_reason || '');
        setUserId(session.userId);
      })
      .catch(() => undefined)
      .finally(() => live && setReady(true));
    return () => {
      live = false;
    };
  }, []);

  const canEdit = !status || EDITABLE.includes(status);
  const edited = useRef(false);
  useEffect(() => {
    if (!userId || !canEdit || !edited.current) return;
    try {
      sessionStorage.setItem(draftKey(userId), JSON.stringify(form));
    } catch {
      // The form still works when the browser blocks storage.
    }
  }, [form, userId, canEdit]);

  const showProblem = (text: string, fields: Errors = {}) => {
    setProblem(text);
    setErrors(fields);
    const first = Object.keys(fields)[0];
    window.requestAnimationFrame(() => {
      if (first === 'kycDocUrl') {
        documentRef.current?.scrollIntoView({ block: 'center' });
        documentRef.current?.querySelector('input')?.focus({ preventScroll: true });
        return;
      }
      const field = first ? formRef.current?.elements.namedItem(first) : null;
      if (field instanceof HTMLElement) {
        field.focus({ preventScroll: true });
        field.scrollIntoView({ block: 'center' });
      }
    });
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setProblem('');
    setErrors({});
    setSignedOut(false);
    if (!form.kycDocUrl) {
      showProblem('Upload your KYC document to send the application.', { kycDocUrl: 'Upload a licence, GST certificate or owner ID.' });
      return;
    }
    setSubmitting(true);
    try {
      let { latitude, longitude } = form;
      if (latitude == null || longitude == null) {
        const query = encodeURIComponent(`${form.address}, ${form.city}, Andhra Pradesh ${form.pincode}`);
        const found = await fetch(`/api/maps/geocode?address=${query}`, { cache: 'no-store' })
          .then((response) => response.json())
          .catch(() => null);
        latitude = found?.results?.[0]?.latitude ?? null;
        longitude = found?.results?.[0]?.longitude ?? null;
      }
      const { otherCategory, ...details } = form;
      const response = await fetch('/api/partners/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'retailer',
          ...details,
          state: 'Andhra Pradesh',
          gstin: form.gstin.replace(/\s/g, ''),
          categoryName: form.categoryName === 'Other' ? otherCategory.trim() : form.categoryName,
          latitude,
          longitude,
        }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        if (response.status === 401) {
          setSignedOut(true);
          showProblem('Your session has ended. Sign in again; what you typed is kept in this tab.');
          return;
        }
        const fields: Errors = {};
        for (const issue of (body?.issues || []) as { path?: string[]; message: string }[]) {
          const key = issue.path?.[0] as keyof Form | undefined;
          if (!key || !(key in EMPTY)) continue;
          fields[key === 'categoryName' && form.categoryName === 'Other' ? 'otherCategory' : key] ??= issue.message;
        }
        showProblem(body?.error || 'The application could not be sent. Please try again.', fields);
        return;
      }
      saveAutofillDetails({
        name: form.ownerName, phone: form.phone, email: form.email, address: form.address,
        locality: form.locality, city: form.city, pincode: form.pincode, latitude, longitude,
      });
      edited.current = false;
      sessionStorage.removeItem(draftKey(userId));
      setStatus('pending');
      setReviewNote('');
      setPopupOpen(true);
      window.dispatchEvent(new Event('needora_auth_update'));
    } catch {
      showProblem('We couldn’t reach Needora. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const heading =
    status === 'approved'
      ? 'Your shop is approved'
      : status === 'pending'
        ? 'Your application is with our team'
        : status && EDITABLE.includes(status)
          ? 'Your application needs a change'
          : status
            ? 'This shop is suspended'
            : 'Register your shop';
  const intro =
    status === 'approved'
      ? 'Add products, reels and offers, and answer customers from your dashboard.'
      : status === 'pending'
        ? 'We check the KYC document before the shop goes live. You can still correct the details below.'
        : status && EDITABLE.includes(status)
          ? 'Fix the point below and send it again.'
          : status
            ? 'Contact Needora support to reopen it.'
            : 'Tell us about the shop and add one KYC document. After approval, your shop goes live and your dashboard opens.';

  return (
    <div className="premium-site flex min-h-screen flex-col bg-[#F5F8F6] text-[#0A3B39]">
      <Header />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <button
          type="button"
          onClick={() => navigateBackSafely(router, '/profile/become-merchant')}
          className="mb-5 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[#062B2A] hover:text-[#0B7268]"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        <header className="mb-6">
          <h1 className="text-2xl font-bold text-[#0A3B39] sm:text-3xl">{heading}</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#546C68]">{intro}</p>
        </header>

        {(status === 'approved' || EDITABLE.includes(status)) && (
          <div className="mb-6">
            <ApplicationStatusTimeline status={status} reason={reviewNote} />
          </div>
        )}

        {!ready ? (
          <p role="status" className="flex items-center gap-2 py-16 text-sm text-[#546C68]">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading your details…
          </p>
        ) : !userId ? (
          <div className="rounded-2xl border border-[#BFD0CB] bg-white p-6 sm:p-8">
            <p className="text-sm text-[#2C4643]">You need a Needora account first. It takes a minute, and you’ll come straight back here.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/signup?next=/partner/retailer" className="premium-button">Create an account</Link>
              <Link href="/login?next=/partner/retailer" className="nd-button nd-outline">Sign in</Link>
            </div>
          </div>
        ) : !canEdit ? (
          <Link href={status === 'approved' ? '/retailer' : '/contact'} className="premium-button">
            {status === 'approved' ? 'Open your dashboard' : 'Contact support'}
          </Link>
        ) : (
          <form
            ref={formRef}
            onSubmit={submit}
            onInput={() => { edited.current = true; }}
            className="space-y-8 rounded-2xl border border-[#BFD0CB] bg-white p-5 sm:p-8"
          >
            <section className="space-y-4">
              <h2 className="flex items-center gap-2 text-lg font-bold"><Store className="h-5 w-5 text-[#0B7268]" /> Your shop</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Shop name" error={errors.businessName}>
                  <input required minLength={2} maxLength={150} autoComplete="organization" {...bind('businessName')} />
                </Field>
                <Field label="Category" error={errors.categoryName}>
                  <select name="categoryName" value={form.categoryName} onChange={(event) => change({ categoryName: event.target.value })}>
                    {SHOP_CATEGORIES.map((category) => <option key={category.id}>{category.name}</option>)}
                    <option value="Other">Something else</option>
                  </select>
                </Field>
                {form.categoryName === 'Other' && (
                  <Field label="What do you sell?" hint="For example, pet supplies" error={errors.otherCategory} className="sm:col-span-2">
                    <input required minLength={2} maxLength={100} {...bind('otherCategory')} />
                  </Field>
                )}
                <Field label="Owner’s name" hint="As written on the KYC document" error={errors.ownerName}>
                  <input required minLength={2} maxLength={100} autoComplete="name" {...bind('ownerName')} />
                </Field>
                <Field label="Mobile number" hint="Customers call this number" error={errors.phone}>
                  <input type="tel" required minLength={10} maxLength={16} pattern="[+\d\s\(\)\-]{10,16}" title="Enter a 10-digit mobile number" autoComplete="tel" {...bind('phone')} />
                </Field>
                <Field label="Email" error={errors.email} className="sm:col-span-2">
                  <input type="email" required autoComplete="email" {...bind('email')} />
                </Field>
                <Field label="About the shop" hint="What you sell and what customers come to you for" error={errors.description} className="sm:col-span-2">
                  <textarea rows={3} required minLength={5} maxLength={5000} {...bind('description')} />
                </Field>
              </div>
              <MediaUpload
                purpose="image"
                label="Shop photo (optional)"
                onUploaded={({ url }) => { edited.current = true; change({ imageUrl: url }); }}
              />
              {form.imageUrl && (
                <div className="flex items-center gap-3 text-sm">
                  <img src={form.imageUrl} alt="Your shop" className="h-16 w-24 rounded-lg object-cover" />
                  <button type="button" onClick={() => { edited.current = true; change({ imageUrl: '' }); }} className="min-h-11 font-semibold text-[#0B7268] underline">
                    Remove photo
                  </button>
                </div>
              )}
            </section>

            <section className="space-y-4 border-t border-[#DAE5E1] pt-8">
              <h2 className="text-lg font-bold">Where customers find you</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Shop number and street" error={errors.address} className="sm:col-span-2">
                  <input
                    required
                    minLength={4}
                    maxLength={2000}
                    autoComplete="street-address"
                    {...bind('address')}
                    onChange={(event: React.ChangeEvent<HTMLInputElement>) => { addressFromMap.current = false; change({ address: event.target.value }); }}
                  />
                </Field>
                <Field label="Area (optional)" error={errors.locality}>
                  <input maxLength={200} {...bind('locality')} />
                </Field>
                <Field label="Town or city" error={errors.city}>
                  <input required minLength={2} maxLength={100} autoComplete="address-level2" {...bind('city')} />
                </Field>
                <Field label="Pincode" error={errors.pincode}>
                  <input required inputMode="numeric" maxLength={6} pattern="[1-9][0-9]{5}" title="Enter a 6-digit pincode" autoComplete="postal-code" {...bind('pincode')} />
                </Field>
                <Field label="State" hint="Needora serves Andhra Pradesh for now">
                  <input value="Andhra Pradesh" readOnly />
                </Field>
              </div>
              <div>
                <p className="mb-2 text-sm text-[#546C68]">Drag the pin to your shop’s door so directions lead to the right place.</p>
                <GoogleMapsView
                  mode="picker"
                  heightClass="h-64"
                  selectedLocation={{ city: form.city, latitude: form.latitude, longitude: form.longitude }}
                  onLocationChange={(place) => {
                    edited.current = true;
                    const found = /^[1-9][0-9]{5}$/.test(place.postalCode || '');
                    // What the owner typed wins over the map's guess.
                    const useAddress = Boolean(found && place.address && (!form.address.trim() || addressFromMap.current));
                    if (useAddress) addressFromMap.current = true;
                    change({
                      latitude: place.latitude,
                      longitude: place.longitude,
                      ...(useAddress ? { address: place.address } : {}),
                      ...(found ? { pincode: place.postalCode, city: place.city || form.city, locality: place.locality || form.locality } : {}),
                    });
                  }}
                />
              </div>
            </section>

            <section className="space-y-4 border-t border-[#DAE5E1] pt-8">
              <div>
                <h2 className="text-lg font-bold">KYC document</h2>
                <p className="mt-1 text-sm text-[#546C68]">Only you and Needora’s reviewers can open it.</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Document type" error={errors.kycDocType}>
                  <select name="kycDocType" value={form.kycDocType} onChange={(event) => change({ kycDocType: event.target.value })}>
                    {DOCUMENT_TYPES.map((type) => <option key={type}>{type}</option>)}
                  </select>
                </Field>
                <Field label="GSTIN (optional)" hint="15 characters" error={errors.gstin}>
                  <input maxLength={18} autoCapitalize="characters" className="uppercase" {...bind('gstin')} />
                </Field>
              </div>
              <div ref={documentRef}>
                <MediaUpload
                  purpose="kyc"
                  label={form.kycDocUrl ? 'Replace the document' : 'Document'}
                  onUploaded={({ storageKey }) => { edited.current = true; setProblem(''); change({ kycDocUrl: storageKey }); }}
                />
                {errors.kycDocUrl && <p role="alert" className="mt-1.5 text-xs font-semibold text-[#B91C1C]">{errors.kycDocUrl}</p>}
                {form.kycDocUrl && (
                  <a
                    href={`/api/media/document?path=${encodeURIComponent(form.kycDocUrl)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[#0B7268] underline"
                  >
                    <FileText className="h-4 w-4" /> Check the document you attached
                  </a>
                )}
              </div>
            </section>

            <div className="border-t border-[#DAE5E1] pt-6">
              {problem && (
                <div role="alert" className="mb-4 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-sm font-semibold text-[#991B1B]">
                  {problem}
                  {signedOut && <Link href="/login?next=/partner/retailer" className="ml-1 underline">Sign in</Link>}
                </div>
              )}
              <button type="submit" disabled={submitting} className="premium-button w-full disabled:opacity-60 sm:w-auto">
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {submitting ? 'Sending…' : status ? 'Send updated application' : 'Send application'}
              </button>
            </div>
          </form>
        )}
      </main>
      <PartnerApplicationPopup
        open={popupOpen}
        onClose={() => setPopupOpen(false)}
        partnerKind="retailer"
        businessName={form.businessName}
        status="pending"
        message="We’ll send you a notification when our team has checked it."
      />
      <Footer />
    </div>
  );
}
