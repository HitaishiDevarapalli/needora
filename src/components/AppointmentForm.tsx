"use client";
import { useEffect, useState } from 'react';
import Link from 'next/link';
import BookingModal from '@/components/BookingModal';
import ListingReviews from '@/components/ListingReviews';
import { SERVICE_TIME_SLOTS, MANDATORY_INSPECTION_DISCLOSURE } from '@/lib/trValidation';
export default function AppointmentForm({ serviceId,initialService,initialProvider }: { serviceId: string;initialService?:Record<string,any>;initialProvider?:Record<string,any> }) {
  const [service, setService] = useState<Record<string, any> | null>(initialService||null);
  const [provider, setProvider] = useState<Record<string, any> | null>(initialProvider||null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(!initialService);
  const [enquiry,setEnquiry]=useState(false);
  const [slots,setSlots]=useState<{label:string;available:boolean}[]>([]);
  const [slotLoading,setSlotLoading]=useState(false);
  const [booked, setBooked] = useState('');
  const [form, setForm] = useState({ customer_name: '', customer_phone: '', service_address: '', appointment_date: '', time_slot: String(SERVICE_TIME_SLOTS[0].label), service_latitude: '', service_longitude: '', customer_notes: '' });
  useEffect(() => {
    let cancelled = false;
    if(!initialService)fetch('/api/catalog/service/' + encodeURIComponent(serviceId), { cache: 'no-store' }).then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to load this service.');
      const selected = data.service;
      if (!selected) throw new Error('This service is unavailable. Choose a published service from the directory.');
      if (!cancelled) { setService(selected); setProvider(data.provider); }
    }).catch(error => { if (!cancelled) setError(error.message); }).finally(() => { if (!cancelled) setLoading(false); });
    fetch('/api/auth/profile', { cache: 'no-store' }).then(async response => {
      if (response.ok) { const data = await response.json(); if (!cancelled) setForm(previous => ({ ...previous, customer_name: data.profile.full_name || '', customer_phone: data.profile.mobile_number || '' })); }
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [serviceId,initialService]);
  useEffect(()=>{if(!form.appointment_date||!provider?.id)return;let active=true;setSlotLoading(true);fetch('/api/availability?providerId='+provider.id+'&date='+form.appointment_date,{cache:'no-store'}).then(async response=>{const data=await response.json();if(!response.ok)throw new Error(data.error);if(active){setSlots(data.slots);setForm(previous=>({...previous,time_slot:data.slots.some((row:{label:string;available:boolean})=>row.label===previous.time_slot&&row.available)?previous.time_slot:data.slots.find((row:{available:boolean})=>row.available)?.label||''}));}}).catch(error=>{if(active){setError(error.message);setSlots([]);}}).finally(()=>{if(active)setSlotLoading(false);});return()=>{active=false;};},[form.appointment_date,provider?.id]);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); if (!service) return; setBusy(true); setError('');
    try {
      const response = await fetch('/api/sync/customer', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'book_appointment', payload: { ...form, service_id: service.id, provider_id: service.provider_id, service_latitude: form.service_latitude?Number(form.service_latitude):null, service_longitude: form.service_longitude?Number(form.service_longitude):null } }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to book this appointment.');
      setBooked(data.appointment.id);
    } catch (error) { setError(error instanceof Error ? error.message : 'Unable to book this appointment.'); }
    finally { setBusy(false); }
  };
  return <section className="mx-auto max-w-3xl rounded-2xl border bg-white p-6">
    <h1 className="text-2xl font-bold">{service?.service_name || 'Book a service visit'}</h1>
    {loading && <p role="status" className="mt-4">Loading service…</p>}
    {provider && <p className="mt-2">{provider.provider_name} · {provider.city}</p>}
    {service && <p className="mt-2 font-semibold">Inspection fee ₹{service.price_inr}. Pay the provider directly.</p>}
    {service?.description&&<p className="mt-4 text-sm leading-7 text-slate-600">{service.description}</p>}
    {provider&&<><p className="mt-3 text-sm">{provider.working_hours}</p><p className="mt-1 text-sm text-slate-500">{provider.service_localities?.join(', ')}</p><button onClick={()=>setEnquiry(true)} className="mt-4 rounded-xl border px-4 py-2 text-sm">Ask the provider a question</button></>}
    <p className="my-5 rounded-xl bg-amber-50 p-3 text-sm">{MANDATORY_INSPECTION_DISCLOSURE}</p>
    {error && <p role="alert" className="mb-4 text-red-700">{error}</p>}
    {booked ? <div role="status">Appointment requested. Reference {booked}. <Link className="underline" href="/appointments">View appointments</Link></div> : service && <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      {([['customer_name', 'Contact name', 'text'], ['customer_phone', 'Contact phone', 'tel'], ['service_address', 'Service address', 'text'], ['appointment_date', 'Date', 'date']] as const).map(([key, label, type]) => <label key={key} className="text-sm font-medium">{label}<input required min={type === 'date' ? new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }) : undefined} type={type} value={form[key]} onChange={event => setForm(previous => ({ ...previous, [key]: event.target.value }))} className="mt-1 block w-full rounded-xl border px-3 py-2" /></label>)}
      <label className="text-sm">Arrival window<select disabled={slotLoading} value={form.time_slot} onChange={event => setForm(previous => ({ ...previous, time_slot: event.target.value }))} className="mt-1 block w-full rounded-xl border px-3 py-2">{!form.time_slot&&<option value="">No arrival window selected</option>}{(form.appointment_date?slots:SERVICE_TIME_SLOTS.map(slot=>({...slot,available:true}))).map(slot => <option key={slot.label} disabled={!slot.available}>{slot.label}{!slot.available?' · unavailable':''}</option>)}</select></label>
      <label className="text-sm">Notes<textarea value={form.customer_notes} onChange={event => setForm(previous => ({ ...previous, customer_notes: event.target.value }))} className="mt-1 block w-full rounded-xl border px-3 py-2" /></label>
      <button disabled={busy||slotLoading||!form.time_slot} className="rounded-xl bg-orange-600 px-5 py-3 font-bold text-white disabled:opacity-50">{busy ? 'Requesting…' : 'Request appointment'}</button>
    </form>}
    <p className="mt-4 text-xs text-slate-500">Enter your address manually. Sharing device location is optional.</p>
    {provider&&<><BookingModal isOpen={enquiry} onClose={()=>setEnquiry(false)} businessId={provider.id} businessName={provider.provider_name} serviceName={service?.service_name}/><ListingReviews kind="provider" entityId={provider.id}/></>}
    <Link className="mt-5 inline-block text-sm underline" href="/services">Browse services</Link>
  </section>;
}
