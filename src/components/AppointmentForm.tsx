"use client";
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Compass, Loader2, MapPin } from 'lucide-react';
import BookingModal from '@/components/BookingModal';
import ListingReviews from '@/components/ListingReviews';
import PlacesAutocompleteInput from '@/components/maps/PlacesAutocompleteInput';
import { SERVICE_TIME_SLOTS, MANDATORY_INSPECTION_DISCLOSURE } from '@/lib/trValidation';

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
  const [busy, setBusy] = useState(false);
  const [detectingLoc, setDetectingLoc] = useState(false);
  const [loading, setLoading] = useState(!initialService);
  const [enquiry, setEnquiry] = useState(false);
  const [slots, setSlots] = useState<{ label: string; available: boolean }[]>([]);
  const [slotLoading, setSlotLoading] = useState(false);
  const [booked, setBooked] = useState('');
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
    fetch('/api/auth/profile', { cache: 'no-store' })
      .then(async (response) => {
        if (response.ok) {
          const data = await response.json();
          if (!cancelled) {
            setForm((previous) => ({
              ...previous,
              customer_name: data.profile.full_name || '',
              customer_phone: data.profile.mobile_number || '',
            }));
          }
        }
      })
      .catch(() => {});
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
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to book this appointment.');
      setBooked(data.appointment.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to book this appointment.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="nd-3d-surface mx-auto max-w-3xl rounded-3xl p-6 sm:p-8 text-[#292D29]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link href="/services" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#87966A] hover:text-[#244B38]">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to All Services
        </Link>
        {provider?.id && (
          <Link href="/shops" className="text-xs font-semibold text-[#244B38] hover:underline">
            Explore Stores
          </Link>
        )}
      </div>
      <h1 className="font-display text-2xl font-bold text-[#292D29]">{service?.service_name || 'Book a service visit'}</h1>
      {loading && <p role="status" className="mt-4 text-xs text-[#687761]">Loading service…</p>}
      {provider && (
        <p className="mt-2 text-sm font-medium text-[#4f5d55]">
          {provider.provider_name} · {provider.city || 'Nidamanuru'}
        </p>
      )}
      {service && (
        <p className="mt-2 font-semibold text-[#183f36]">
          Inspection fee ₹{service.price_inr}. Pay the provider directly.
        </p>
      )}
      {service?.description && <p className="mt-4 text-sm leading-7 text-[#4f5d55]">{service.description}</p>}
      {provider && (
        <div className="mt-3 space-y-2">
          <p className="text-sm text-[#182b2a]">{provider.working_hours}</p>
          <p className="text-sm text-[#687761] flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-[#183f36] shrink-0" />
            <span>{provider.service_localities?.join(', ')}</span>
          </p>
          <button
            type="button"
            onClick={() => setEnquiry(true)}
            className="mt-2 rounded-xl border border-[#dce1d2] bg-[#faf9f5] px-4 py-2 text-xs font-semibold text-[#183f36] hover:bg-[#edf0e8] cursor-pointer"
          >
            Ask the provider a question
          </button>
        </div>
      )}

      <p className="my-5 rounded-xl border border-[#e6d8be] bg-[#faf5e8] p-3.5 text-xs text-[#684f24]">
        {MANDATORY_INSPECTION_DISCLOSURE}
      </p>

      {error && (
        <p role="alert" className="mb-4 rounded-xl border border-[#efd6cc] bg-[#f8e8e2] p-3 text-xs font-semibold text-[#a24a35]">
          {error}
        </p>
      )}

      {booked ? (
        <div role="status" className="rounded-xl border border-[#c8dacd] bg-[#eef5ea] p-4 text-sm font-semibold text-[#183f36]">
          Appointment requested. Reference <span className="font-mono">{booked}</span>.{' '}
          <Link className="underline" href="/appointments">
            View appointments
          </Link>
        </div>
      ) : (
        service && (
          <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
            <label className="text-xs font-semibold text-[#182b2a]">
              Contact name
              <input
                required
                type="text"
                value={form.customer_name}
                onChange={(event) => setForm((previous) => ({ ...previous, customer_name: event.target.value }))}
                className="mt-1 block w-full rounded-xl border border-[#dce1d2] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#183f36]"
              />
            </label>
            <label className="text-xs font-semibold text-[#182b2a]">
              Contact phone
              <input
                required
                type="tel"
                value={form.customer_phone}
                onChange={(event) => setForm((previous) => ({ ...previous, customer_phone: event.target.value }))}
                className="mt-1 block w-full rounded-xl border border-[#dce1d2] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#183f36]"
              />
            </label>

            <div className="sm:col-span-2 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#182b2a]">Service address (Google Maps Search or GPS)</span>
                <button
                  type="button"
                  onClick={detectGpsAddress}
                  disabled={detectingLoc}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#dce1d2] bg-[#faf9f5] px-2.5 py-1 text-[11px] font-semibold text-[#183f36] hover:bg-[#edf0e8] cursor-pointer"
                >
                  {detectingLoc ? <Loader2 className="w-3 h-3 animate-spin" /> : <Compass className="w-3 h-3" />}
                  <span>{detectingLoc ? 'Detecting…' : 'Use GPS Location'}</span>
                </button>
              </div>
              <PlacesAutocompleteInput
                value={form.service_address}
                onChange={(val) => setForm((previous) => ({ ...previous, service_address: val }))}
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

            <label className="text-xs font-semibold text-[#182b2a]">
              Date
              <input
                required
                min={new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })}
                type="date"
                value={form.appointment_date}
                onChange={(event) => setForm((previous) => ({ ...previous, appointment_date: event.target.value }))}
                className="mt-1 block w-full rounded-xl border border-[#dce1d2] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#183f36]"
              />
            </label>

            <label className="text-xs font-semibold text-[#182b2a]">
              Arrival window
              <select
                disabled={slotLoading}
                value={form.time_slot}
                onChange={(event) => setForm((previous) => ({ ...previous, time_slot: event.target.value }))}
                className="mt-1 block w-full rounded-xl border border-[#dce1d2] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#183f36]"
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

            <label className="sm:col-span-2 text-xs font-semibold text-[#182b2a]">
              Notes
              <textarea
                rows={2}
                value={form.customer_notes}
                onChange={(event) => setForm((previous) => ({ ...previous, customer_notes: event.target.value }))}
                placeholder="Issue details, gate instructions, or appliance model…"
                className="mt-1 block w-full rounded-xl border border-[#dce1d2] bg-white px-3 py-2 text-sm outline-none focus:border-[#183f36]"
              />
            </label>

            <button
              disabled={busy || slotLoading || !form.time_slot || !form.service_address.trim()}
              className="sm:col-span-2 rounded-xl bg-[#183f36] hover:bg-[#13322b] px-5 py-3 text-sm font-bold text-white disabled:opacity-50 cursor-pointer transition"
            >
              {busy ? 'Requesting…' : 'Request appointment'}
            </button>
          </form>
        )
      )}

      <p className="mt-4 text-xs text-[#687761]">Enter or search your address above. Sharing device GPS location is optional.</p>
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
      <Link className="mt-5 inline-block text-xs font-semibold text-[#183f36] underline" href="/services">
        Browse services
      </Link>
    </section>
  );
}
