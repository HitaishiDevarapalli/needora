'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { MessageCircle, Calendar, Clock, MapPin, ShieldCheck, XCircle } from 'lucide-react';
import RescheduleAppointment from '@/components/RescheduleAppointment';
import ReviewForm from '@/components/ReviewForm';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { MANDATORY_INSPECTION_DISCLOSURE } from '@/lib/trValidation';

interface AppointmentItem {
  id: string;
  providerId:string;
  serviceName: string;
  providerName: string;
  providerPhone: string;
  date: string;
  slot: string;
  contactName: string;
  address: string;
  status: 'requested' | 'confirmed' | 'en_route' | 'in_progress' | 'completed' | 'cancelled';
  startingInspectionFeeInr: number;
  review?:{id:string;is_approved:boolean}; history?:any[];finalAmount?:number;paymentStatus?:string;
}

const STEPS = ['requested', 'confirmed', 'en_route', 'in_progress', 'completed'] as const;

export default function AppointmentsPage() {
  const [list, setList] = useState<AppointmentItem[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const load = async () => {
    try {
      const response = await fetch('/api/appointments', { cache: 'no-store' }); const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to load appointments.');
      setList(data.appointments); setError('');
    } catch (error) { setError(error instanceof Error ? error.message : 'Unable to load appointments.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);
  const cancelApt = async (id: string) => {
    try {
      const response = await fetch('/api/appointments', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Unable to cancel appointment.');
      await load();
    } catch (error) { setError(error instanceof Error ? error.message : 'Unable to cancel appointment.'); }
  };

  return (
    <div className="premium-site min-h-screen text-[#ecfdf5] flex flex-col">
      <Header />
      <main className="nd-perspective mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <div className="mb-4 flex flex-wrap items-center gap-4 text-xs font-semibold">
          <Link href="/services" className="text-[#84d8ae] hover:text-[#ecfdf5]">← Back to Services</Link>
          <Link href="/profile" className="text-[#34d399] hover:underline">Customer Profile</Link>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-[#ecfdf5]">
              My Service Appointments
            </h1>
            <p className="text-sm text-[#9ecbb5]">
              Booking progress with ₹0 booking fee and direct doorstep technician settlement.
            </p>
          </div>
          <Link
            href="/services"
            className="nd-3d-btn rounded-xl px-5 py-2.5 text-xs font-bold"
          >
            + Book New Service (₹0 Fee)
          </Link>
        </div>

        {error && <p role="alert" className="mb-5 rounded-xl border border-rose-400/30 bg-rose-500/15 p-3 text-rose-200">{error}</p>}
        {loading && <p role="status" className="text-[#9ecbb5]">Loading appointments…</p>}
        {!loading && !error && !list.length && (
          <div className="nd-3d-surface rounded-2xl p-8 text-center space-y-3">
            <p className="text-[#c8e7d7]">No service appointments yet.</p>
            <Link href="/services" className="premium-button inline-flex">Book a verified local pro</Link>
          </div>
        )}
        <div className="space-y-4">
          {list.map((apt) => {
            const stepIndex = STEPS.indexOf(apt.status as (typeof STEPS)[number]);
            return (
              <div key={apt.id} className="nd-3d-card rounded-3xl p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#9ecbb5]">{apt.id.slice(0, 8)}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                          apt.status === 'cancelled'
                            ? 'bg-rose-500/20 text-rose-200 border border-rose-400/30'
                            : 'bg-emerald-500/20 text-[#6ee7b7] border border-emerald-400/30'
                        }`}
                      >
                        {apt.status.replace('_', ' ')}
                      </span>
                    </div>
                    <h2 className="mt-1 text-lg font-extrabold text-[#ecfdf5]">{apt.serviceName}</h2>
                    <p className="text-xs font-semibold text-[#34d399]">{apt.providerName}</p>
                  </div>

                  <div className="text-right">
                    <p className="text-xs font-bold text-[#9ecbb5]">Inspection Fee</p>
                    <p className="text-lg font-extrabold text-[#34d399]">
                      ₹{apt.startingInspectionFeeInr}
                    </p>
                  </div>
                </div>

                {['requested','confirmed'].includes(apt.status)&&<RescheduleAppointment id={apt.id} providerId={apt.providerId} date={apt.date} onSaved={()=>void load()}/>}
                {apt.status==='completed'&&<ReviewForm appointmentId={apt.id} onSaved={()=>void load()}/>}
                {apt.review&&<p className="text-xs text-[#34d399]">Your review is {apt.review.is_approved?'published':'awaiting moderation'}.</p>}
                {apt.finalAmount!=null&&<p className="text-xs text-[#c8e7d7]">Final amount: ₹{apt.finalAmount} · {apt.paymentStatus?.replaceAll('_',' ')}</p>}
                {!!apt.history?.length&&<details className="text-xs text-[#9ecbb5]"><summary className="cursor-pointer">Booking history</summary><ol className="mt-3 space-y-2">{[...apt.history].sort((a,b)=>a.created_at.localeCompare(b.created_at)).map(row=><li key={row.id}>{new Date(row.created_at).toLocaleString('en-IN')} · {row.new_status || row.status} · {row.change_reason || row.note}</li>)}</ol></details>}
                {apt.status !== 'cancelled' && (
                  <div className="grid grid-cols-5 gap-2 pt-2">
                    {STEPS.map((st, idx) => {
                      const active = idx <= stepIndex;
                      return (
                        <div key={st} className="space-y-1">
                          <div className={`h-2 rounded-full ${active ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.5)]' : 'bg-white/10'}`} />
                          <p
                            className={`text-[11px] font-bold capitalize ${
                              active ? 'text-[#ecfdf5]' : 'text-[#6c9882]'
                            }`}
                          >
                            {st.replaceAll('_',' ')}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="grid gap-2 sm:grid-cols-3 text-xs text-[#c8e7d7] border-t border-emerald-400/20 pt-3">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#34d399]" /> {apt.date}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-[#34d399]" /> {apt.slot}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[#34d399]" /> {apt.address}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-400/20 bg-white/[0.04] px-4 py-3 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-[#9ecbb5]">
                    <ShieldCheck className="h-4 w-4 text-[#34d399]" />
                    {MANDATORY_INSPECTION_DISCLOSURE}
                  </span>
                  <div className="flex items-center gap-2">
                    {apt.providerPhone && <a
                      href={`https://wa.me/${apt.providerPhone}?text=${encodeURIComponent(
                        `Hi ${apt.providerName}, checking status of Needora Appointment ${apt.id}.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/25 border border-emerald-400/40 px-3.5 py-2 font-bold text-[#ecfdf5] hover:bg-emerald-500/35"
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> WhatsApp Technician
                    </a>}
                    {(apt.status === 'requested' || apt.status === 'confirmed') && (
                      <button
                        type="button"
                        onClick={() => cancelApt(apt.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-400/35 bg-rose-500/15 px-3 py-2 font-bold text-rose-200 hover:bg-rose-500/25 cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Cancel
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>
      <Footer />
    </div>
  );
}
