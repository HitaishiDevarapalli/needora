'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { MessageCircle, Calendar, Clock, MapPin, ShieldCheck, XCircle } from 'lucide-react';
import RescheduleAppointment from '@/components/RescheduleAppointment';
import ReviewForm from '@/components/ReviewForm';
import AccountShell, { Nothing, StatusTag, Trouble, accountButton, accountButtonLight } from '@/components/app/AccountShell';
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
    <AccountShell title="Service bookings" subtitle="Follow, move or cancel a visit." action={<Link href="/services" className={accountButton}>Book a service</Link>}>
        {error && <Trouble>{error}</Trouble>}
        {loading && <p role="status" className="text-[#546C68]">Loading appointments…</p>}
        {!loading && !error && !list.length && (
          <Nothing title="No bookings yet" text="Book a visit from a beauty parlour, tutor, hospital or other local professional." href="/services" action="Find a service" />
        )}
        <div className="space-y-4">
          {list.map((apt) => {
            const stepIndex = STEPS.indexOf(apt.status as (typeof STEPS)[number]);
            return (
              <div key={apt.id} className="rounded-2xl border border-[#DAE5E1] p-5 space-y-4 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <StatusTag status={apt.status} />
                    <h2 className="mt-2 text-lg font-bold text-[#062B2A]">{apt.serviceName}</h2>
                    <p className="text-[15px] text-[#546C68]">{apt.providerName}</p>
                  </div>

                  <div className="text-right">
                    <p className="text-sm text-[#546C68]">Visit fee</p>
                    <p className="text-lg font-extrabold text-[#0B7268]">
                      ₹{apt.startingInspectionFeeInr}
                    </p>
                  </div>
                </div>

                {['requested','confirmed'].includes(apt.status)&&<RescheduleAppointment id={apt.id} providerId={apt.providerId} date={apt.date} onSaved={()=>void load()}/>}
                {apt.status==='completed'&&<ReviewForm appointmentId={apt.id} onSaved={()=>void load()}/>}
                {apt.review&&<p className="text-xs text-[#0B7268]">Your review is {apt.review.is_approved?'published':'awaiting moderation'}.</p>}
                {apt.finalAmount!=null&&<p className="text-xs text-[#062B2A]">Final amount: ₹{apt.finalAmount} · {apt.paymentStatus?.replaceAll('_',' ')}</p>}
                {!!apt.history?.length&&<details className="text-xs text-[#546C68]"><summary className="cursor-pointer">Booking history</summary><ol className="mt-3 space-y-2">{[...apt.history].sort((a,b)=>a.created_at.localeCompare(b.created_at)).map(row=><li key={row.id}>{new Date(row.created_at).toLocaleString('en-IN')} · {row.new_status || row.status} · {row.change_reason || row.note}</li>)}</ol></details>}
                {apt.status !== 'cancelled' && (
                  <div className="grid grid-cols-5 gap-2 pt-2">
                    {STEPS.map((st, idx) => {
                      const active = idx <= stepIndex;
                      return (
                        <div key={st} className="space-y-1">
                          <div className={`h-1.5 rounded-full ${active ? 'bg-[#0B7268]' : 'bg-[#E3EBE8]'}`} />
                          <p
                            className={`text-[12px] font-semibold capitalize leading-tight sm:text-sm ${
                              active ? 'text-[#062B2A]' : 'text-[#546C68]'
                            }`}
                          >
                            {st.replaceAll('_',' ')}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="grid gap-2 sm:grid-cols-3 text-[15px] border-t border-[#E6EEEB] pt-4">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#0B7268]" /> {apt.date}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-[#0B7268]" /> {apt.slot}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[#0B7268]" /> {apt.address}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                  <span className="inline-flex items-center gap-1.5 text-[#546C68]">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[#0B7268]" />
                    {MANDATORY_INSPECTION_DISCLOSURE}
                  </span>
                  <div className="flex items-center gap-2">
                    {apt.providerPhone && <a
                      href={`https://wa.me/${apt.providerPhone}?text=${encodeURIComponent(
                        `Hi ${apt.providerName}, checking status of Needora Appointment ${apt.id}.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={accountButtonLight}
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                    </a>}
                    {(apt.status === 'requested' || apt.status === 'confirmed') && (
                      <button
                        type="button"
                        onClick={() => cancelApt(apt.id)}
                        className={`${accountButtonLight} text-[#B42318]`}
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
    </AccountShell>
  );
}
