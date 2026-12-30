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

export default function OwnerProfile({ kind }: { kind: 'retailer' | 'provider' }) {
  const [form, setForm] = useState(initial);
  const [categories, setCategories] = useState<Array<{ id: string; name: string; category_type?: string; categoryType?: string }>>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');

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
        if (row.kyc_rejection_reason || row.review_notes) {
          setNotice(row.kyc_rejection_reason || row.review_notes);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load profile.'))
      .finally(() => setLoading(false));
  }, [kind]);

  const mergeLocationFields = (prev: typeof form, loc: PickedLocationPayload) => ({
    ...prev,
    address: loc.address || prev.address,
    locality: loc.locality || prev.locality,
    city: loc.city || prev.city,
    state: loc.state?.includes('Telangana') ? 'Andhra Pradesh' : 'Andhra Pradesh',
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
    setBusy(true);
    try {
      const response = await fetch('/api/partners/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          kind,
          latitude: Number(payload.latitude),
          longitude: Number(payload.longitude),
          skills: payload.skills.split(',').map((x) => x.trim()).filter(Boolean),
          areas: payload.areas.split(',').map((x) => x.trim()).filter(Boolean),
          radius: Number(payload.radius),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setNotice(data.message);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-2xl border bg-white p-6 space-y-5">
      <div>
        <h2 className="text-xl font-semibold">Your business profile &amp; map coordinates</h2>
        <p className="mt-1 text-xs capitalize text-slate-500">
          Verification: {status.replaceAll('_', ' ') || 'pending'}
        </p>
      </div>

      {loading ? (
        <p role="status">Loading profile…</p>
      ) : (
        <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
          {(['name', 'phone', 'email', 'category', 'address', 'city', 'state', 'pincode'] as const).map((key) => (
            <label key={key} className="text-xs capitalize">
              {key}
              {key === 'category' ? (
                <select
                  required
                  value={form.category}
                  onChange={(event) => setForm((previous) => ({ ...previous, category: event.target.value }))}
                  className="mt-2 block w-full rounded-lg border p-3"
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
                <select
                  value={form.state}
                  onChange={(event) => setForm((previous) => ({ ...previous, state: event.target.value }))}
                  className="mt-2 block w-full rounded-lg border p-3"
                >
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
                  className="mt-2 block w-full rounded-lg border p-3"
                />
              )}
            </label>
          ))}

          <div className="sm:col-span-2 space-y-2">
            <label className="text-xs font-semibold block">
              Pin {kind === 'provider' ? 'Service Workshop Location' : 'Retail Store Location'} on OpenStreetMap
            </label>
            <GoogleMapsView
              mode="picker"
              heightClass="h-72"
              selectedLocation={{
                address: form.address,
                city: form.city,
                latitude: form.latitude,
                longitude: form.longitude,
              }}
              onLocationChange={handleMapPick}
              onConfirmSave={async (loc) => {
                const updated = mergeLocationFields(form, loc);
                setForm(updated);
                await save(undefined, updated);
              }}
              savingLocation={busy}
            />
          </div>

          <label className="text-xs sm:col-span-2">
            About your business
            <textarea
              value={form.description}
              onChange={(event) => setForm((previous) => ({ ...previous, description: event.target.value }))}
              className="mt-2 block w-full rounded-lg border p-3"
            />
          </label>

          {kind === 'provider' &&
            (['skills', 'areas', 'workingHours', 'radius'] as const).map((key) => (
              <label key={key} className="text-xs">
                {key === 'skills'
                  ? 'Skills, separated by commas'
                  : key === 'areas'
                    ? 'Service areas, separated by commas'
                    : key === 'radius'
                      ? 'Operating radius (1–50 km)'
                      : 'Working hours'}
                <input
                  value={form[key]}
                  type={key === 'radius' ? 'number' : 'text'}
                  min={key === 'radius' ? 1 : undefined}
                  max={key === 'radius' ? 50 : undefined}
                  onChange={(event) => setForm((previous) => ({ ...previous, [key]: event.target.value }))}
                  className="mt-2 block w-full rounded-lg border p-3"
                />
              </label>
            ))}

          <MediaUpload
            onUploaded={(value) => setForm((previous) => ({ ...previous, image: value.url }))}
            label="Business profile image"
          />
          <MediaUpload
            purpose="kyc"
            onUploaded={(value) => setForm((previous) => ({ ...previous, document: value.storageKey }))}
          />
          {form.document && !form.document.includes('://') && (
            <a
              className="self-end text-xs underline"
              target="_blank"
              rel="noreferrer"
              href={'/api/media/document?portal=' + portalOf(window.location.pathname) + '&path=' + encodeURIComponent(form.document)}
            >
              Open your private document
            </a>
          )}
          <p className="text-xs leading-6 text-slate-500 sm:col-span-2">
            A new verification document is sent for admin review. Your approval status cannot be set from this form.
          </p>
          {error && <p role="alert" className="text-sm text-blue-700 sm:col-span-2">{error}</p>}
          {notice && <p role="status" className="text-sm text-blue-800 sm:col-span-2">{notice}</p>}
          <button
            disabled={busy}
            className="rounded-lg bg-[#062B2A] px-5 py-3 text-sm text-white disabled:opacity-50"
          >
            {busy ? 'Saving…' : 'Save profile & location'}
          </button>
          <Link href="/auth/mfa-setup" className="self-center text-xs underline">
            Manage authenticator security
          </Link>
        </form>
      )}
    </section>
  );
}
