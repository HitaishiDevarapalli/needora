'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { MessageCircle, Calendar, Clock, MapPin, ShieldCheck, XCircle } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { MANDATORY_INSPECTION_DISCLOSURE } from '@/lib/trValidation';

interface AppointmentItem {
  id: string;
  serviceName: string;
  providerName: string;
  providerPhone: string;
  date: string;
  slot: string;
  contactName: string;
  address: string;
  status: 'requested' | 'confirmed' | 'en_route' | 'completed' | 'cancelled';
  startingInspectionFeeInr: number;
}

const STEPS = ['requested', 'confirmed', 'en_route', 'completed'] as const;

const DEFAULT_APPOINTMENTS: AppointmentItem[] = [
  {
    id: 'APT-94102',
    serviceName: 'Split AC Gas Refill & Diagnosis',
    providerName: 'Sai CoolTech AC & Appliance Services',
    providerPhone: '919849055441',
    date: 'Tomorrow',
    slot: '10:00 AM - 12:00 PM',
    contactName: 'Suresh Babu',
    address: 'Flat 402, Sri Sai Towers, Benz Circle, Vijayawada',
    status: 'confirmed',
    startingInspectionFeeInr: 499,
  },
];

export default function AppointmentsPage() {
  const [list, setList] = useState<AppointmentItem[]>(DEFAULT_APPOINTMENTS);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('needora_appointments_v35') || '[]');
      if (Array.isArray(saved) && saved.length > 0) {
        setList([...saved, ...DEFAULT_APPOINTMENTS]);
      }
    } catch {
      // ignore
    }
  }, []);

  const cancelApt = (id: string) => {
    setList((prev) => prev.map((a) => (a.id === id ? { ...a, status: 'cancelled' } : a)));
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Header />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-navy-900">
              My Service Appointments
            </h1>
            <p className="text-sm text-slate-600">
              Live 4-stage tracking with ₹0 booking fee and direct doorstep technician settlement.
            </p>
          </div>
          <Link
            href="/service/book/split-ac-gas-refill"
            className="rounded-xl bg-brand-500 px-5 py-2.5 text-xs font-bold text-white hover:bg-brand-600"
          >
            + Book New Service (₹0 Fee)
          </Link>
        </div>

        <div className="space-y-4">
          {list.map((apt) => {
            const stepIndex = STEPS.indexOf(apt.status as (typeof STEPS)[number]);
            return (
              <div key={apt.id} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-500">{apt.id}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                          apt.status === 'cancelled'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {apt.status.replace('_', ' ')}
                      </span>
                    </div>
                    <h2 className="mt-1 text-lg font-extrabold text-navy-900">{apt.serviceName}</h2>
                    <p className="text-xs font-semibold text-brand-700">{apt.providerName}</p>
                  </div>

                  <div className="text-right">
                    <p className="text-xs font-bold text-slate-500">Inspection Fee</p>
                    <p className="text-lg font-extrabold text-navy-900">
                      ₹{apt.startingInspectionFeeInr}
                    </p>
                  </div>
                </div>

                {/* 4-step visual stepper */}
                {apt.status !== 'cancelled' && (
                  <div className="grid grid-cols-4 gap-2 pt-2">
                    {STEPS.map((st, idx) => {
                      const active = idx <= stepIndex;
                      return (
                        <div key={st} className="space-y-1">
                          <div className={`h-2 rounded-full ${active ? 'bg-emerald-500' : 'bg-slate-200'}`} />
                          <p
                            className={`text-[11px] font-bold capitalize ${
                              active ? 'text-navy-900' : 'text-slate-400'
                            }`}
                          >
                            {st === 'en_route' ? 'En Route' : st}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="grid gap-2 sm:grid-cols-3 text-xs text-slate-600 border-t border-slate-100 pt-3">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-brand-500" /> {apt.date}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-brand-500" /> {apt.slot}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-brand-500" /> {apt.address}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-slate-600">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    {MANDATORY_INSPECTION_DISCLOSURE}
                  </span>
                  <div className="flex items-center gap-2">
                    <a
                      href={`https://wa.me/${apt.providerPhone}?text=${encodeURIComponent(
                        `Hi ${apt.providerName}, checking status of Needora Appointment ${apt.id}.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 font-bold text-white hover:bg-emerald-700"
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> WhatsApp Technician
                    </a>
                    {(apt.status === 'requested' || apt.status === 'confirmed') && (
                      <button
                        type="button"
                        onClick={() => cancelApt(apt.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-3 py-2 font-bold text-red-600 hover:bg-red-50"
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
