"use client";
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Compass, Loader2, MapPin } from 'lucide-react';
import BookingModal from '@/components/BookingModal';
import ListingReviews from '@/components/ListingReviews';
import PlacesAutocompleteInput from '@/components/maps/PlacesAutocompleteInput';
import { SERVICE_TIME_SLOTS, MANDATORY_INSPECTION_DISCLOSURE } from '@/lib/trValidation';
import { getStoredAutofill, saveAutofillDetails } from '@/lib/autofill';

export default function AppointmentForm({
  serviceId,
  initialService,
  initialProvider,
}: {
  serviceId: string;
  initialService?: Record<string, any>;
  initialProvider?: Record<string, any>;
}) {
  const [service, setService] = useState<Record<string, any> | null>(initialService || null);
  const [provider, setProvider] = useState<Record<string, any> | null>(initialProvider || null);
  const [error, setError] = useState('');
  const [signedOut, setSignedOut] = useState(false);
  const [busy, setBusy] = useState(false);
  const [detectingLoc, setDetectingLoc] = useState(false);
  const [loading, setLoading] = useState(!initialService);
  const [enquiry, setEnquiry] = useState(false);
  const [slots, setSlots] = useState<{ label: string; available: boolean }[]>([]);
  const [slotLoading, setSlotLoading] = useState(false);
  const [booked, setBooked] = useState('');
  const [savedAddresses, setSavedAddresses] = useState<Array<{ id: string; label?: string; address_line: string; city?: string; latitude?: number; longitude?: number }>>([]);
  const [form, setForm] = useState({
    customer_name: '',
    customer_phone: '',
    service_address: '',
    appointment_date: '',
    time_slot: String(SERVICE_TIME_SLOTS[0].label),
    service_latitude: '',
    service_longitude: '',
    customer_notes: '',
  });

  useEffect(() => {
    let cancelled = false;
    const cached = getStoredAutofill();
    const todayIst = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    setForm((prev) => ({
      ...prev,
      customer_name: prev.customer_name || cached.name || '',
      customer_phone: prev.customer_phone || cached.phone || '',
      service_address: prev.service_address || cached.address || '',
      service_latitude: prev.service_latitude || (cached.latitude != null ? String(cached.latitude) : ''),
      service_longitude: prev.service_longitude || (cached.longitude != null ? String(cached.longitude) : ''),
      appointment_date: prev.appointment_date || todayIst,
    }));

    if (!initialService) {
      fetch('/api/catalog/service/' + encodeURIComponent(serviceId), { cache: 'no-store' })
        .then(async (response) => {
          const data = await response.json();
          if (!response.ok) throw new Error(data.error || 'Unable to load this service.');
          const selected = data.service;
          if (!selected) throw new Error('This service is unavailable. Choose a published service from the directory.');
          if (!cancelled) {
            setService(selected);
            setProvider(data.provider);
          }
        })
        .catch((err) => {
          if (!cancelled) setError(err.message);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }
    Promise.all([
      fetch('/api/auth/profile', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch('/api/account/data?resource=addresses', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]).then(([profData, addrData]) => {
      if (cancelled) return;
      const addrList = Array.isArray(addrData?.records) ? addrData.records : [];
      if (addrList.length) setSavedAddresses(addrList);
      const primaryAddr = addrList.find((a: any) => a.is_default) || addrList[0];
      const nextName = profData?.profile?.full_name || '';
      const nextPhone = profData?.profile?.mobile_number || '';
      const nextAddress = primaryAddr ? [primaryAddr.address_line, primaryAddr.city].filter(Boolean).join(', ') : '';
      saveAutofillDetails({
        name: nextName,
        phone: nextPhone,
        address: nextAddress || undefined,
        city: primaryAddr?.city || profData?.profile?.city || undefined,
        latitude: primaryAddr?.latitude ?? undefined,
        longitude: primaryAddr?.longitude ?? undefined,
      });
      setForm((previous) => ({
        ...previous,
        customer_name: previous.customer_name || nextName,
        customer_phone: previous.customer_phone || nextPhone,
        service_address: previous.service_address || nextAddress,
        service_latitude: previous.service_latitude || (primaryAddr?.latitude != null ? String(primaryAddr.latitude) : ''),
        service_longitude: previous.service_longitude || (primaryAddr?.longitude != null ? String(primaryAddr.longitude) : ''),
      }));
    });
    return () => {
      cancelled = true;
    };
  }, [serviceId, initialService]);

  useEffect(() => {
    if (!form.appointment_date || !provider?.id) return;
    let active = true;
    setSlotLoading(true);
    fetch('/api/availability?providerId=' + provider.id + '&date=' + form.appointment_date, { cache: 'no-store' })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        if (active) {
          setSlots(data.slots);
          setForm((previous) => ({
            ...previous,
            time_slot: data.slots.some((row: { label: string; available: boolean }) => row.label === previous.time_slot && row.available)
              ? previous.time_slot
              : data.slots.find((row: { available: boolean }) => row.available)?.label || '',
          }));
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message);
          setSlots([]);
        }
      })
      .finally(() => {
        if (active) setSlotLoading(false);
      });
    return () => {
      active = false;
    };
  }, [form.appointment_date, provider?.id]);

  const detectGpsAddress = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    setDetectingLoc(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        let nextAddr = form.service_address;
        try {
          const res = await fetch(`/api/maps/geocode?lat=${lat}&lng=${lng}`, { cache: 'no-store' });
          const json = await res.json();
          if (json.results?.[0]?.formattedAddress) {
            nextAddr = json.results[0].formattedAddress;
          }
        } catch {
          // Keep current address string if reverse geocode fails
        }
        setForm((prev) => ({
          ...prev,
          service_address: nextAddr || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
          service_latitude: String(lat),
          service_longitude: String(lng),
        }));
        setDetectingLoc(false);
      },
      () => setDetectingLoc(false),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!service) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/sync/customer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'book_appointment',
          payload: {
            ...form,
            service_id: service.id,
            provider_id: service.provider_id,
            service_latitude: form.service_latitude ? Number(form.service_latitude) : null,
            service_longitude: form.service_longitude ? Number(form.service_longitude) : null,
          },
        }),
      });
      const data = await response.json().catch(() => null);
      setSignedOut(response.status === 401);
      if (response.status === 401) throw new Error('Sign in to send this booking.');
      if (!response.ok) throw new Error(data?.error || 'We couldn’t save your booking. Please try again.');
      saveAutofillDetails({
        name: form.customer_name,
        phone: form.customer_phone,
        address: form.service_address,
        latitude: form.service_latitude ? Number(form.service_latitude) : undefined,
        longitude: form.service_longitude ? Number(form.service_longitude) : undefined,
      });
      setBooked(data.appointment.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to book this appointment.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="nd-3d-surface mx-auto max-w-3xl rounded-3xl p-6 sm:p-8 text-[#062B2A]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link href="/services" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#062B2A] hover:text-[#062B2A]">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to All Services
        </Link>
        {provider?.id && (
          <Link href="/shops" className="text-xs font-semibold text-[#0B7268] hover:underline">
            Explore Stores
          </Link>
        )}
      </div>
      <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#062B2A]">{service?.service_name || 'Book a service visit'}</h1>
      {loading && <p role="status" className="mt-4 text-xs text-[#546C68]">Loading service…</p>}
      {provider && (
        <p className="mt-2 text-sm font-medium text-[#546C68]">
          {provider.provider_name} · {provider.city || 'Nidamanuru'}
        </p>
      )}
      {service && (
        <p className="mt-2 font-semibold text-[#0B7268]">
          Inspection fee ₹{service.price_inr}. Pay the provider directly (₹0 Needora fee).
        </p>
      )}
      {service?.description && <p className="mt-4 text-sm leading-7 text-[#062B2A]">{service.description}</p>}
      {provider && (
        <div className="mt-4 space-y-2 rounded-2xl border border-[#062B2A]/20 bg-[#F5F8F6]/60 p-4 backdrop-blur-md">
          <p className="text-sm font-semibold text-[#062B2A]">{provider.working_hours}</p>
          <p className="text-sm text-[#546C68] flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-[#0B7268] shrink-0" />
            <span>{provider.service_localities?.join(', ')}</span>
          </p>
          <button
            type="button"
            onClick={() => setEnquiry(true)}
            className="mt-2 rounded-xl border border-[#062B2A]/20 bg-[#F5F8F6] px-4 py-2 text-xs font-semibold text-[#062B2A] hover:bg-[#E3F1EC]/60 cursor-pointer transition"
          >
            Ask the provider a question
          </button>
        </div>
      )}

      <p className="my-5 rounded-xl border border-[#0B7268]/35 bg-[#F5F8F6] p-3.5 text-xs font-medium text-[#062B2A]">
        {MANDATORY_INSPECTION_DISCLOSURE}
      </p>

      {error && !service && (
        <p role="alert" className="mb-4 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] p-3.5 text-sm font-semibold text-[#991B1B]">
          {error}
        </p>
      )}

      {booked ? (
        <div role="status" className="rounded-2xl border border-[#062B2A]/20 bg-[#F5F8F6] p-5 text-sm font-semibold text-[#062B2A]">
          Appointment requested! Reference <span className="font-mono text-[#0B7268]">{booked}</span>.{' '}
          <Link className="underline text-[#0B7268] hover:text-[#062B2A] ml-1" href="/appointments">
            View my appointments →
          </Link>
        </div>
      ) : (
        service && (
          <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
            <label className="text-xs font-semibold text-[#062B2A]">
              Contact name
              <input
                required
                type="text"
                autoComplete="name"
                value={form.customer_name}
                onChange={(event) => setForm((previous) => ({ ...previous, customer_name: event.target.value }))}
                className="mt-1 block w-full rounded-xl border border-[#062B2A]/20 bg-white/80 px-3 py-2.5 text-sm text-[#062B2A] outline-none focus:border-[#0B7268]"
              />
            </label>
            <label className="text-xs font-semibold text-[#062B2A]">
              Contact phone
              <input
                required
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                minLength={10}
                maxLength={16}
                pattern="[\+\d\s\-()]{10,16}"
                placeholder="e.g. 9876543210"
                value={form.customer_phone}
                onChange={(event) => setForm((previous) => ({ ...previous, customer_phone: event.target.value.replace(/[^\d+\s\-()]/g, '') }))}
                className="mt-1 block w-full rounded-xl border border-[#062B2A]/20 bg-white/80 px-3 py-2.5 text-sm text-[#062B2A] outline-none focus:border-[#0B7268]"
              />
            </label>

            <div className="sm:col-span-2 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#062B2A]">Service address (OpenStreetMap Search or GPS)</span>
                <button
                  type="button"
                  onClick={detectGpsAddress}
                  disabled={detectingLoc}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#062B2A]/20 bg-[#F5F8F6] px-2.5 py-1 text-[11px] font-semibold text-[#062B2A] hover:bg-[#E3F1EC]/60 cursor-pointer"
                >
                  {detectingLoc ? <Loader2 className="w-3 h-3 animate-spin" /> : <Compass className="w-3 h-3" />}
                  <span>{detectingLoc ? 'Detecting…' : 'Use GPS Location'}</span>
                </button>
              </div>
                {savedAddresses.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#546C68]">Autofill Saved:</span>
                  {savedAddresses.slice(0, 3).map((addr) => {
                    const line = [addr.address_line, addr.city].filter(Boolean).join(', ');
                    return (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            service_address: line,
                            service_latitude: addr.latitude != null ? String(addr.latitude) : prev.service_latitude,
                            service_longitude: addr.longitude != null ? String(addr.longitude) : prev.service_longitude,
                          }))
                        }
                        className="rounded-full border border-[#062B2A]/20 bg-[#F5F8F6] px-2.5 py-1 text-[11px] font-semibold text-[#062B2A] hover:border-[#0B7268] cursor-pointer"
                      >
                        {addr.label || addr.city || 'Saved Address'}
                      </button>
                    );
                  })}
                </div>
              )}
              <PlacesAutocompleteInput
                value={form.service_address}
                onChange={(val) =>
                  // A retyped address must not keep the map position of the old one.
                  setForm((previous) => ({ ...previous, service_address: val, service_latitude: '', service_longitude: '' }))
                }
                onSelect={(place) =>
                  setForm((previous) => ({
                    ...previous,
                    service_address: place.formattedAddress,
                    service_latitude: String(place.latitude),
                    service_longitude: String(place.longitude),
                  }))
                }
                placeholder="Search doorstep address or landmark…"
              />
            </div>

            <label className="text-xs font-semibold text-[#062B2A]">
              Date
              <input
                required
                min={new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })}
                type="date"
                value={form.appointment_date}
                onChange={(event) => setForm((previous) => ({ ...previous, appointment_date: event.target.value }))}
                className="mt-1 block w-full rounded-xl border border-[#062B2A]/20 bg-white/80 px-3 py-2.5 text-sm text-[#062B2A] outline-none focus:border-[#0B7268]"
              />
            </label>

            <label className="text-xs font-semibold text-[#062B2A]">
              Arrival window
              <select
                disabled={slotLoading}
                value={form.time_slot}
                onChange={(event) => setForm((previous) => ({ ...previous, time_slot: event.target.value }))}
                className="mt-1 block w-full rounded-xl border border-[#062B2A]/20 bg-white/80 px-3 py-2.5 text-sm text-[#062B2A] outline-none focus:border-[#0B7268]"
              >
                {!form.time_slot && <option value="">No arrival window selected</option>}
                {(form.appointment_date ? slots : SERVICE_TIME_SLOTS.map((slot) => ({ ...slot, available: true }))).map(
                  (slot) => (
                    <option key={slot.label} disabled={!slot.available}>
                      {slot.label}
                      {!slot.available ? ' · unavailable' : ''}
                    </option>
                  )
                )}
              </select>
            </label>

            <label className="sm:col-span-2 text-xs font-semibold text-[#062B2A]">
              Notes
              <textarea
                rows={2}
                value={form.customer_notes}
                onChange={(event) => setForm((previous) => ({ ...previous, customer_notes: event.target.value }))}
                placeholder="Issue details, gate instructions, or appliance model…"
                className="mt-1 block w-full rounded-xl border border-[#062B2A]/20 bg-white/80 px-3 py-2 text-sm text-[#062B2A] outline-none focus:border-[#0B7268]"
              />
            </label>

            {!slotLoading && form.appointment_date && slots.length > 0 && !slots.some((slot) => slot.available) && (
              <p className="sm:col-span-2 text-sm font-medium text-[#2C4643]">No arrival windows are left on this day. Choose another date.</p>
            )}

            {/* Beside the button, where the person is looking when it happens. */}
            {error && (
              <p role="alert" className="sm:col-span-2 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] p-3.5 text-sm font-semibold text-[#991B1B]">
                {error}{' '}
                {signedOut && (
                  <Link className="underline" href={`/login?next=${encodeURIComponent(window.location.pathname)}`}>Sign in</Link>
                )}
              </p>
            )}

            <button
              disabled={busy || slotLoading || !form.time_slot || !form.service_address.trim()}
              className="sm:col-span-2 nd-3d-btn rounded-xl px-5 py-3 text-sm font-bold disabled:opacity-50 cursor-pointer transition"
            >
              {busy ? 'Requesting…' : 'Request appointment (₹0 Booking Fee)'}
            </button>
          </form>
        )
      )}

      <p className="mt-4 text-xs text-[#546C68]">Enter or search your address above. Sharing device GPS location is optional.</p>
      {provider && (
        <>
          <BookingModal
            isOpen={enquiry}
            onClose={() => setEnquiry(false)}
            businessId={provider.id}
            businessName={provider.provider_name}
            serviceName={service?.service_name}
          />
          <ListingReviews kind="provider" entityId={provider.id} />
        </>
      )}
      <Link className="mt-5 inline-block text-xs font-semibold text-[#0B7268] underline" href="/services">
        Browse services
      </Link>
    </section>
  );
}
