'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Wrench,
  Radio,
  CalendarCheck,
  IndianRupee,
  UserCheck,
  Settings,
  Clock,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import NeedoraLogo from '@/components/NeedoraLogo';
import { MANDATORY_INSPECTION_DISCLOSURE } from '@/lib/trValidation';

export type ProviderTab =
  | 'dashboard'
  | 'leads'
  | 'appointments'
  | 'services'
  | 'rate-card'
  | 'profile'
  | 'settings';

const PROVIDER_TABS: { key: ProviderTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'dashboard', label: 'Overview', icon: Wrench },
  { key: 'leads', label: '180s Dispatched Leads', icon: Radio },
  { key: 'appointments', label: 'Appointments Calendar', icon: CalendarCheck },
  { key: 'services', label: 'Service Offerings', icon: Wrench },
  { key: 'rate-card', label: 'Rate Card (₹100–₹5,000)', icon: IndianRupee },
  { key: 'profile', label: 'Workshop & Radius', icon: UserCheck },
  { key: 'settings', label: '2FA & Visibility', icon: Settings },
];

export default function ProviderPortalView({ initialTab = 'dashboard' }: { initialTab?: ProviderTab }) {
  const [tab, setTab] = useState<ProviderTab>(initialTab);
  const [isOnline, setIsOnline] = useState(true);

  const [leads, setLeads] = useState([
    {
      id: 'LD-901',
      service: 'Split AC Gas Refill & Diagnosis',
      locality: 'Madhapur, Hyderabad, Telangana',
      distanceKm: '1.8 km',
      slot: 'Tomorrow, 10:00 AM - 12:00 PM',
      secondsRemaining: 174,
      status: 'pending' as 'pending' | 'accepted' | 'declined' | 'expired',
    },
    {
      id: 'LD-902',
      service: 'Daikin 1.5T Installation (Vijay Digitals POS Referral)',
      locality: 'Benz Circle, Vijayawada, AP',
      distanceKm: '2.3 km',
      slot: 'Tomorrow, 04:00 PM - 06:00 PM',
      secondsRemaining: 120,
      status: 'pending' as 'pending' | 'accepted' | 'declined' | 'expired',
    },
  ]);

  const [appointments, setAppointments] = useState([
    {
      id: 'APT-94102',
      customer: 'Suresh Babu',
      service: 'Split AC Gas Refill',
      window: '10:00 AM - 12:00 PM',
      address: 'Flat 402, Benz Circle, Vijayawada',
      status: 'confirmed' as 'requested' | 'confirmed' | 'en_route' | 'completed',
    },
  ]);

  const [rateCard, setRateCard] = useState([
    { id: 'RC-1', title: 'Split AC General Inspection & Jet Service', fee: 499 },
    { id: 'RC-2', title: 'Refrigerant R32 Top-Up & Leak Test', fee: 1850 },
    { id: 'RC-3', title: 'Inverter PCB Bench Repair', fee: 1200 },
  ]);

  // Real-time 180s countdown timer
  useEffect(() => {
    const interval = setInterval(() => {
      setLeads((prev) =>
        prev.map((l) => {
          if (l.status !== 'pending') return l;
          if (l.secondsRemaining <= 1) return { ...l, secondsRemaining: 0, status: 'expired' };
          return { ...l, secondsRemaining: l.secondsRemaining - 1 };
        })
      );
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      <aside className="w-full lg:w-64 shrink-0 bg-slate-900 text-white p-5 flex flex-col justify-between">
        <div>
          <Link href="/" className="font-extrabold text-lg tracking-tight">
            Needora <span className="text-brand-400">Partner</span>
          </Link>

          <div className="mt-4 rounded-xl bg-white/10 p-3 space-y-2">
            <p className="text-xs font-bold">Sai CoolTech AC Services</p>
            <button
              type="button"
              onClick={() => setIsOnline((v) => !v)}
              className={`w-full rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
                isOnline ? 'bg-emerald-500 text-slate-950' : 'bg-red-500 text-white'
              }`}
            >
              {isOnline ? '● ONLINE (Receiving Leads)' : '○ OFFLINE (Paused)'}
            </button>
          </div>

          <nav className="mt-5 space-y-1">
            {PROVIDER_TABS.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  className={`w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-bold transition ${
                    tab === t.key ? 'bg-brand-500 text-white' : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-6 pt-4 border-t border-white/10 text-xs space-y-2">
          <Link href="/auth/mfa-verify" className="flex items-center gap-1.5 text-emerald-300">
            <ShieldCheck className="h-4 w-4" /> TOTP AAL2 Active
          </Link>
          <Link href="/" className="block text-slate-300 hover:text-white">
            ← Back to Public Marketplace
          </Link>
        </div>
      </aside>

      <main className="flex-1 p-6 md:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <NeedoraLogo />
            <h1 className="mt-2 text-2xl font-extrabold text-navy-900">
              {PROVIDER_TABS.find((t) => t.key === tab)?.label}
            </h1>
          </div>
          <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3.5 py-1.5 text-xs font-bold text-emerald-800">
            100% Direct Doorstep Settlement · Zero Needora Commission
          </span>
        </div>

        {tab === 'dashboard' && (
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-bold uppercase text-slate-500">Live 180s Leads Waiting</p>
              <p className="mt-2 text-3xl font-extrabold text-brand-600">
                {leads.filter((l) => l.status === 'pending').length}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-bold uppercase text-slate-500">Scheduled Visits</p>
              <p className="mt-2 text-3xl font-extrabold text-navy-900">{appointments.length}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-bold uppercase text-slate-500">Operating Radius</p>
              <p className="mt-2 text-3xl font-extrabold text-emerald-600">10 km</p>
            </div>
          </div>
        )}

        {(tab === 'leads' || tab === 'dashboard') && (
          <section className="space-y-3">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-navy-900">
              Real-Time Dispatched Leads Queue (180s Countdown)
            </h2>
            {leads.map((lead) => (
              <div key={lead.id} className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-500">{lead.id}</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                      <Clock className="h-3.5 w-3.5" />
                      {lead.status === 'pending' ? `${lead.secondsRemaining}s left` : lead.status.toUpperCase()}
                    </span>
                  </div>
                  <p className="mt-1 font-bold text-navy-900">{lead.service}</p>
                  <p className="text-xs text-slate-500">
                    {lead.locality} · {lead.distanceKm} · {lead.slot}
                  </p>
                </div>

                {lead.status === 'pending' && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setLeads((prev) =>
                          prev.map((x) => (x.id === lead.id ? { ...x, status: 'accepted' } : x))
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white"
                    >
                      <CheckCircle2 className="h-4 w-4" /> Accept Lead
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setLeads((prev) =>
                          prev.map((x) => (x.id === lead.id ? { ...x, status: 'declined' } : x))
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-xl border border-red-200 px-3.5 py-2 text-xs font-bold text-red-600"
                    >
                      <XCircle className="h-4 w-4" /> Decline
                    </button>
                  </div>
                )}
              </div>
            ))}
          </section>
        )}

        {tab === 'appointments' && (
          <div className="space-y-3">
            {appointments.map((apt) => (
              <div key={apt.id} className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-mono text-slate-500">{apt.id} · {apt.window}</p>
                  <p className="font-bold text-navy-900">{apt.customer} — {apt.service}</p>
                  <p className="text-xs text-slate-500">{apt.address}</p>
                </div>
                <div className="flex items-center gap-2">
                  {(['requested', 'confirmed', 'en_route', 'completed'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() =>
                        setAppointments((prev) =>
                          prev.map((x) => (x.id === apt.id ? { ...x, status: st } : x))
                        )
                      }
                      className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold uppercase ${
                        apt.status === st ? 'bg-navy-900 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {st.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {(tab === 'rate-card' || tab === 'services') && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs font-semibold text-amber-900">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              Mandatory Disclosure Shown on All Rate Cards: {MANDATORY_INSPECTION_DISCLOSURE}
            </div>
            {rateCard.map((r) => (
              <div key={r.id} className="rounded-2xl border border-slate-200 bg-white p-4 flex items-center justify-between">
                <span className="font-bold text-navy-900">{r.title}</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={100}
                    max={5000}
                    value={r.fee}
                    onChange={(e) => {
                      const val = Math.max(100, Math.min(5000, Number(e.target.value) || 100));
                      setRateCard((prev) => prev.map((x) => (x.id === r.id ? { ...x, fee: val } : x)));
                    }}
                    className="w-28 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-bold text-right"
                  />
                  <span className="text-xs font-bold text-slate-500">INR</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {(tab === 'profile' || tab === 'settings') && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
            <h2 className="font-bold text-navy-900">Workshop &amp; Security Settings</h2>
            <p className="text-xs text-slate-600">
              Workshop pin validated with PostGIS 30m duplicate check across Telangana &amp; Andhra Pradesh. Toggle visibility anytime without deleting your account.
            </p>
            <div className="flex gap-3">
              <Link href="/merchant/deactivate" className="rounded-xl bg-navy-900 px-4 py-2 text-xs font-bold text-white">
                Manage Visibility Switch
              </Link>
              <Link href="/auth/mfa-setup" className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-navy-900">
                Manage 2FA Authenticator
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
