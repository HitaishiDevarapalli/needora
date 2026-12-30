"use client";
import { portalOf } from '@/lib/auth/portal';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import MediaUpload from './MediaUpload';
import GoogleMapsView, { type PickedLocationPayload } from './maps/GoogleMapsView';
import { CATEGORIES, SERVICE_CATEGORIES } from '@/lib/catalog/taxonomy';

const EXTRA_SERVICE_NAMES = [
  'Appliance Repair',
  'Carpentry & Woodwork',
  'Painters & Waterproofing',
  'Pest Control',
  'Solar & Inverter Services',
  'CCTV & Security Systems',
  'Car & Bike Mechanics',
];

const initial = {
  name: '',
  description: '',
  phone: '',
  email: '',
  category: '',
  city: 'Nidamanuru',
  state: 'Andhra Pradesh',
  address: '',
  locality: '',
  pincode: '520010',
  latitude: 16.5062,
  longitude: 80.648,
  skills: '',
  areas: '',
  workingHours: '',
  radius: '10',
  image: '',
  document: '',
};

export type ProfilePart = 'all' | 'details' | 'contact' | 'location' | 'documents';
type Field = keyof typeof initial;

/** What each page shows and saves. A detail belongs to one page only. */
const PARTS: Record<Exclude<ProfilePart, 'all'>, { title: string; fields: Field[] }> = {
  details: { title: 'Service details', fields: ['name', 'phone', 'email', 'category', 'description', 'skills', 'areas', 'workingHours', 'radius', 'image'] },
  contact: { title: 'Contact and category', fields: ['phone', 'email', 'category'] },
  location: { title: 'Location', fields: ['address', 'locality', 'city', 'state', 'pincode', 'latitude', 'longitude'] },
  documents: { title: 'Documents', fields: ['document'] },
};
const LABELS: Partial<Record<Field, string>> = {
  name: 'Business name', phone: 'Phone', email: 'Email', category: 'Category', address: 'Address', city: 'City', state: 'State', pincode: 'Pincode',
};
const STATUS: Record<string, string> = {
  approved: 'Approved', active: 'Approved', pending: 'Waiting for our team', under_review: 'Waiting for our team', rejected: 'Needs a change', requires_reupload: 'Needs a new document', suspended: 'Suspended',
};
const box = 'mt-1.5 block min-h-12 w-full rounded-xl border border-[#CFDDD8] bg-white px-3.5 py-2.5 text-[15px] font-normal text-[#0C2422] outline-none focus:border-[#0B7268]';

export default function OwnerProfile({ kind, part = 'all', heading, shared }: {
  kind: 'retailer' | 'provider';
  part?: ProfilePart;
  /** Shown before the title when a business has both products and services. */
  heading?: string;
  /** One address for products and services together. */
  shared?: boolean;
}) {
  const [form, setForm] = useState(initial);
  const [categories, setCategories] = useState<Array<{ id: string; name: string; category_type?: string; categoryType?: string }>>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const mine: Field[] = part === 'all'
    ? [...new Set([...PARTS.details.fields, ...PARTS.location.fields, ...PARTS.documents.fields])].filter((key) => kind === 'provider' || !['skills', 'areas', 'workingHours', 'radius'].includes(key))
    : PARTS[part].fields;
  const has = (key: Field) => mine.includes(key);

  useEffect(() => {
    Promise.all([
      fetch('/api/partners/profile?kind=' + kind, { cache: 'no-store' }),
      fetch('/api/categories', { cache: 'no-store' }),
    ])
      .then(async ([response, taxonomy]) => {
        const [data, cats] = await Promise.all([response.json(), taxonomy.json()]);
        if (!response.ok) throw new Error(data.error);
        const row = data.profile;
        setStatus(row.kyc_status || row.approval_status || '');
        setCategories(cats.categories || []);
        setForm({
          name: row.business_name || row.provider_name || '',
          description: row.description || '',
          phone: row.contact_phone || '',
          email: row.contact_email || '',
          category: row.primary_category || '',
          city: row.city || 'Nidamanuru',
          state: row.state || 'Andhra Pradesh',
          address: row.address_line || row.workshop_address || '',
          locality: row.locality || '',
          pincode: row.pincode || '520010',
          latitude: Number(row.latitude ?? 16.5062),
          longitude: Number(row.longitude ?? 80.648),
          skills: (row.skills || []).join(', '),
          areas: (row.service_localities || []).join(', '),
          workingHours: row.working_hours || '',
          radius: String(row.operating_radius_km || 10),
          image: row.logo_url || row.profile_image_url || '',
          document: row.kyc_document_path || '',
        });
        if ((part === 'all' || part === 'documents') && (row.kyc_rejection_reason || row.review_notes)) {
          setNotice(row.kyc_rejection_reason || row.review_notes);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load profile.'))
      .finally(() => setLoading(false));
  }, [kind, part]);

  const mergeLocationFields = (prev: typeof form, loc: PickedLocationPayload) => ({
    ...prev,
    address: loc.address || prev.address,
    locality: loc.locality || prev.locality,
    city: loc.city || prev.city,
    state: 'Andhra Pradesh',
    pincode: loc.postalCode && /^[1-9][0-9]{5}$/.test(loc.postalCode) ? loc.postalCode : prev.pincode,
    latitude: loc.latitude,
    longitude: loc.longitude,
  });

  const handleMapPick = (loc: PickedLocationPayload) => {
    setForm((prev) => mergeLocationFields(prev, loc));
  };

  const save = async (event?: React.FormEvent, nextOverride?: Partial<typeof form>) => {
    event?.preventDefault();
    const payload = nextOverride ? { ...form, ...nextOverride } : form;
    const whole = {
      ...payload,
      latitude: Number(payload.latitude),
      longitude: Number(payload.longitude),
      skills: payload.skills.split(',').map((x) => x.trim()).filter(Boolean),
      areas: payload.areas.split(',').map((x) => x.trim()).filter(Boolean),
      radius: Number(payload.radius),
    };
    setBusy(true);
    setNotice('');
    setError('');
    try {
      const response = await fetch('/api/partners/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...Object.fromEntries(Object.entries(whole).filter(([key]) => mine.includes(key as Field))), kind }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setNotice(data.message);
      setError('');
      if (mine.includes('document') && data.message !== 'Saved.') setStatus('pending');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setBusy(false);
    }
  };

  const title = part === 'all' ? 'Your details' : PARTS[part].title;
  return (
    <section className="space-y-5 rounded-2xl border border-[#DAE5E1] bg-white p-5 sm:p-6">
      <div>
        <h2 className="text-xl font-bold">{heading ? `${heading}: ${title.toLowerCase()}` : title}</h2>
        {part === 'location' && (
          <p className="mt-1 text-[15px] text-[#546C68]">Customers use this address and pin to find you.{shared && ' It is the same for your products and services.'}</p>
        )}
        {(part === 'documents' || part === 'all') && !loading && (
          <p className="mt-1 text-[15px] text-[#546C68]">Status: <strong className="text-[#095A54]">{STATUS[status] || 'Waiting for our team'}</strong></p>
        )}
      </div>

      {loading ? (
        <p role="status">Loading…</p>
      ) : (
        <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
          {(['name', 'phone', 'email', 'category', 'address', 'city', 'state', 'pincode'] as const).filter(has).map((key) => (
            <label key={key} className="text-sm font-semibold text-[#2C4643]">
              {LABELS[key]}
              {key === 'category' ? (
                <select
                  required
                  value={form.category}
                  onChange={(event) => setForm((previous) => ({ ...previous, category: event.target.value }))}
                  className={box}
                >
                  {(() => {
                    const filteredDb = categories.filter((row) => {
                      const t = row.category_type ?? row.categoryType ?? '';
                      return t === (kind === 'provider' ? 'service' : 'shop') || (kind === 'retailer' && t === 'product');
                    });
                    const names =
                      kind === 'provider'
                        ? Array.from(
                            new Set([
                              ...SERVICE_CATEGORIES.map((s) => s.name),
                              ...EXTRA_SERVICE_NAMES,
                              ...CATEGORIES.map((c) => c.name),
                              ...filteredDb.map((row) => row.name),
                            ])
                          )
                        : filteredDb.map((row) => row.name);
                    const finalNames = form.category && !names.includes(form.category) ? [form.category, ...names] : names;
                    return finalNames.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ));
                  })()}
                </select>
              ) : key === 'state' ? (
                <select value={form.state} onChange={(event) => setForm((previous) => ({ ...previous, state: event.target.value }))} className={box}>
                  <option>Andhra Pradesh</option>
                </select>
              ) : (
                <input
                  required
                  type={key === 'email' ? 'email' : key === 'phone' ? 'tel' : 'text'}
                  inputMode={key === 'phone' ? 'tel' : key === 'pincode' ? 'numeric' : undefined}
                  minLength={key === 'phone' ? 10 : key === 'pincode' ? 6 : undefined}
                  maxLength={key === 'phone' ? 16 : key === 'pincode' ? 6 : undefined}
                  pattern={key === 'phone' ? '[\\+\\d\\s\\-()]{10,16}' : key === 'pincode' ? '[1-9][0-9]{5}' : undefined}
                  value={form[key]}
                  onChange={(event) => {
                    const raw = event.target.value;
                    const nextVal =
                      key === 'phone'
                        ? raw.replace(/[^\d+\s\-()]/g, '')
                        : key === 'pincode'
                          ? raw.replace(/\D/g, '').slice(0, 6)
                          : raw;
                    setForm((previous) => ({ ...previous, [key]: nextVal }));
                  }}
                  className={box}
                />
              )}
            </label>
          ))}

          {has('latitude') && (
            <div className="space-y-2 sm:col-span-2">
              <p className="text-sm font-semibold text-[#2C4643]">Move the pin to your door</p>
              <GoogleMapsView
                mode="picker"
                heightClass="h-72"
                selectedLocation={{ address: form.address, city: form.city, latitude: form.latitude, longitude: form.longitude }}
                onLocationChange={handleMapPick}
                onConfirmSave={async (loc) => {
                  const updated = mergeLocationFields(form, loc);
                  setForm(updated);
                  await save(undefined, updated);
                }}
                savingLocation={busy}
              />
            </div>
          )}

          {has('description') && (
            <label className="text-sm font-semibold text-[#2C4643] sm:col-span-2">
              About your business
              <textarea rows={3} value={form.description} onChange={(event) => setForm((previous) => ({ ...previous, description: event.target.value }))} className={box} />
            </label>
          )}

          {(['skills', 'areas', 'workingHours', 'radius'] as const).filter(has).map((key) => (
            <label key={key} className="text-sm font-semibold text-[#2C4643]">
              {key === 'skills' ? 'Skills, separated by commas' : key === 'areas' ? 'Areas you serve, separated by commas' : key === 'workingHours' ? 'Working hours shown to customers' : 'How far you travel (1–50 km)'}
              <input
                value={form[key]}
                type={key === 'radius' ? 'number' : 'text'}
                min={key === 'radius' ? 1 : undefined}
                max={key === 'radius' ? 50 : undefined}
                onChange={(event) => setForm((previous) => ({ ...previous, [key]: event.target.value }))}
                className={box}
              />
            </label>
          ))}

          {has('image') && (
            <div className="sm:col-span-2">
              <MediaUpload onUploaded={(value) => setForm((previous) => ({ ...previous, image: value.url }))} label="Business picture" />
            </div>
          )}
          {has('document') && (
            <div className="space-y-3 sm:col-span-2">
              <MediaUpload purpose="kyc" onUploaded={(value) => setForm((previous) => ({ ...previous, document: value.storageKey }))} />
              {form.document && !form.document.includes('://') && (
                <a
                  className="inline-flex min-h-11 items-center font-semibold text-[#0B7268] underline"
                  target="_blank"
                  rel="noreferrer"
                  href={'/api/media/document?portal=' + portalOf(window.location.pathname) + '&path=' + encodeURIComponent(form.document)}
                >
                  Open your private document
                </a>
              )}
              <p className="text-sm text-[#546C68]">A new document goes to our team. Until they approve it, customers can’t see this part of your business.</p>
            </div>
          )}
          {error && <p role="alert" className="font-semibold text-[#B42318] sm:col-span-2">{error}</p>}
          {notice && <p role="status" className="font-semibold text-[#095A54] sm:col-span-2">{notice}</p>}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 sm:col-span-2">
            <button disabled={busy} className="min-h-12 rounded-xl bg-[#0B7268] px-6 font-bold text-white hover:bg-[#095A54] disabled:opacity-50">
              {busy ? 'Saving…' : part === 'documents' ? 'Send document' : 'Save'}
            </button>
            {has('document') && <Link href="/auth/mfa-setup" className="font-semibold text-[#0B7268] underline">Sign-in security</Link>}
          </div>
        </form>
      )}
    </section>
  );
}
