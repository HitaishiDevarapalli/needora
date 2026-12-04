'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  Calendar,
  Clock,
  MapPin,
  ShieldCheck,
  User,
  Users,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import {
  MANDATORY_INSPECTION_DISCLOSURE,
  getAvailableTimeSlots,
  validateMobile,
  validateFullName,
} from '@/lib/trValidation';

export default function BookServiceAppointmentPage() {
  const params = useParams();
  const router = useRouter();
  const serviceId = String(params.id || 'split-ac-gas-refill');

  const today = new Date();
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    return {
      iso: d.toISOString().slice(0, 10),
      label: d.toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' }),
    };
  });

  const [bookingFor, setBookingFor] = useState<'myself' | 'someone_else'>('myself');
  const [selectedDate, setSelectedDate] = useState(days[1].iso);
  const [selectedSlot, setSelectedSlot] = useState('10:00 AM - 12:00 PM');
  const [contactName, setContactName] = useState('Suresh Babu');
  const [contactPhone, setContactPhone] = useState('9848011223');
  const [serviceAddress, setServiceAddress] = useState('Flat 402, Sri Sai Towers, Benz Circle, Vijayawada, AP');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [bookedId, setBookedId] = useState<string | null>(null);

  const slots = getAvailableTimeSlots(selectedDate);

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const nErr = validateFullName(contactName);
    if (nErr) {
      setError(nErr);
      return;
    }
    const pErr = validateMobile(contactPhone);
    if (pErr) {
      setError(pErr);
      return;
    }
    if (!serviceAddress.trim()) {
      setError('Doorstep service address in Telangana or Andhra Pradesh is required.');
      return;
    }

    const chosenSlot = slots.find((s) => s.label === selectedSlot);
    if (!chosenSlot || chosenSlot.disabled) {
      setError('Selected arrival window is unavailable (60-minute same-day booking buffer applies).');
      return;
    }

    const newId = `APT-${Math.floor(10000 + Math.random() * 89999)}`;
    const stored = JSON.parse(localStorage.getItem('needora_appointments_v35') || '[]');
    stored.unshift({
      id: newId,
      serviceName: serviceId.replace(/-/g, ' ').toUpperCase(),
      providerName: 'Sai CoolTech AC & Appliance Services',
      providerPhone: '919849055441',
      bookingFor,
      date: selectedDate,
      slot: selectedSlot,
      contactName: contactName.trim(),
      contactPhone: contactPhone.trim(),
      address: serviceAddress.trim(),
      notes: notes.trim(),
      status: 'requested',
      startingInspectionFeeInr: 499,
    });
    localStorage.setItem('needora_appointments_v35', JSON.stringify(stored));
    setBookedId(newId);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Header />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-extrabold text-emerald-800">
                ₹0 Online Booking Fee · Doorstep Settlement
              </span>
              <h1 className="mt-3 text-2xl font-extrabold text-navy-900">
                Schedule Verified Service Appointment
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                Service Reference: <span className="font-mono font-bold text-navy-900">{serviceId}</span>
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 border border-slate-200 px-4 py-3 text-right">
              <p className="text-[11px] font-bold uppercase text-slate-500">Starting Inspection Fee</p>
              <p className="text-xl font-extrabold text-navy-900">₹499</p>
            </div>
          </div>

          {/* Mandatory Disclosure */}
          <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
            <p className="font-semibold">{MANDATORY_INSPECTION_DISCLOSURE}</p>
          </div>

          {bookedId ? (
            <div className="mt-8 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center space-y-3">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
              <h2 className="text-lg font-extrabold text-emerald-900">
                Appointment Requested ({bookedId}) — ₹0 Online Charge
              </h2>
              <p className="text-xs text-emerald-800">
                Dispatched to nearby Telangana &amp; Andhra Pradesh providers with 180s lead countdown.
              </p>
              <div className="pt-2 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => router.push('/appointments')}
                  className="rounded-xl bg-navy-900 px-5 py-2.5 text-xs font-bold text-white"
                >
                  Track Appointment Status
                </button>
                <Link
                  href="/services"
                  className="rounded-xl border border-emerald-300 bg-white px-5 py-2.5 text-xs font-bold text-emerald-900"
                >
                  Back to Services
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleConfirm} className="mt-6 space-y-6">
              {/* Self or Someone Else toggle */}
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-2">
                  Who is this service visit for?
                </label>
                <div className="grid grid-cols-2 gap-3 max-w-md">
                  <button
                    type="button"
                    onClick={() => {
                      setBookingFor('myself');
                      setContactName('Suresh Babu');
                      setContactPhone('9848011223');
                    }}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition ${
                      bookingFor === 'myself'
                        ? 'border-navy-900 bg-navy-900 text-white'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    <User className="h-4 w-4" /> Book for Myself
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBookingFor('someone_else');
                      setContactName('');
                      setContactPhone('');
                    }}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition ${
                      bookingFor === 'someone_else'
                        ? 'border-navy-900 bg-navy-900 text-white'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    <Users className="h-4 w-4" /> Book for Someone Else
                  </button>
                </div>
              </div>

              {/* 7-day calendar strip */}
              <div>
                <label className="flex items-center gap-1.5 text-xs font-bold uppercase text-slate-500 mb-2">
                  <Calendar className="h-3.5 w-3.5 text-brand-500" /> Select Visit Date (Next 7 Days)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
                  {days.map((d) => (
                    <button
                      key={d.iso}
                      type="button"
                      onClick={() => setSelectedDate(d.iso)}
                      className={`rounded-xl border px-2.5 py-2 text-xs font-bold transition ${
                        selectedDate === d.iso
                          ? 'border-brand-500 bg-brand-500 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 2-hour Arrival Windows */}
              <div>
                <label className="flex items-center gap-1.5 text-xs font-bold uppercase text-slate-500 mb-2">
                  <Clock className="h-3.5 w-3.5 text-brand-500" /> Select 2-Hour Arrival Window
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {slots.map((s) => (
                    <button
                      key={s.label}
                      type="button"
                      disabled={s.disabled}
                      onClick={() => setSelectedSlot(s.label)}
                      className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                        s.disabled
                          ? 'border-slate-100 bg-slate-100 text-slate-400 cursor-not-allowed'
                          : selectedSlot === s.label
                            ? 'border-navy-900 bg-navy-900 text-white'
                            : 'border-slate-200 bg-white text-navy-900 hover:bg-slate-50'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Contact & Doorstep Address */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500">
                    On-Site Contact Name
                  </label>
                  <input
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Contact person at home"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500">
                    On-Site Mobile (+91)
                  </label>
                  <input
                    type="tel"
                    maxLength={10}
                    required
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="9848011223"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                  />
                </div>
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-bold uppercase text-slate-500">
                  <MapPin className="h-3.5 w-3.5 text-brand-500" /> Doorstep Service Address (TS / AP)
                </label>
                <input
                  type="text"
                  required
                  value={serviceAddress}
                  onChange={(e) => setServiceAddress(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">
                  Issue Symptoms / Appliance Details (Optional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., Split AC outdoor unit making noise, low cooling…"
                  className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm outline-none focus:border-navy-900"
                />
              </div>

              {error && (
                <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-700">
                  {error}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-5">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
                  <ShieldCheck className="h-4 w-4" />
                  <span>Direct Doorstep Payment (UPI / Cash) after job inspection</span>
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-brand-500 px-6 py-3 text-sm font-bold text-white hover:bg-brand-600 transition"
                >
                  Confirm Appointment (₹0 Booking Fee)
                </button>
              </div>
            </form>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
