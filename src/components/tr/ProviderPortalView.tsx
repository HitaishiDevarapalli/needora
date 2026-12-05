'use client';

import React, { useCallback, useEffect, useState } from 'react';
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
  CreditCard,
} from 'lucide-react';
import NeedoraLogo from '@/components/NeedoraLogo';
import GoogleMapsView, { type PickedLocationPayload } from '@/components/maps/GoogleMapsView';
import MerchantSubscriptionPanel from '@/components/payments/MerchantSubscriptionPanel';
import RoleSwitcherMenu from '@/components/RoleSwitcherMenu';
import { MANDATORY_INSPECTION_DISCLOSURE } from '@/lib/trValidation';
import { useSupabaseRealtimeSync, broadcastPortalSync } from '@/hooks/useSupabaseRealtimeSync';

export type ProviderTab =
  | 'dashboard'
  | 'leads'
  | 'appointments'
  | 'services'
  | 'rate-card'
  | 'subscription'
  | 'profile'
  | 'settings';

const PROVIDER_TABS: { key: ProviderTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'dashboard', label: 'Overview', icon: Wrench },
  { key: 'leads', label: '180s Dispatched Leads', icon: Radio },
  { key: 'appointments', label: 'Appointments Calendar', icon: CalendarCheck },
  { key: 'services', label: 'Service Offerings', icon: Wrench },
  { key: 'rate-card', label: 'Rate Card (₹100–₹5,000)', icon: IndianRupee },
  { key: 'subscription', label: 'Plans & Billing (Razorpay)', icon: CreditCard },
  { key: 'profile', label: 'Workshop & Radius', icon: UserCheck },
  { key: 'settings', label: '2FA & Visibility', icon: Settings },
];

export default function ProviderPortalView({ initialTab = 'dashboard' }: { initialTab?: ProviderTab }) {
  const [tab, setTab] = useState<ProviderTab>(initialTab);
  const [isOnline, setIsOnline] = useState(true);
  const [liveProvider, setLiveProvider] = useState<any>(null);
  const [syncState, setSyncState] = useState<{ dbConnected: boolean | null; authRequired?: boolean; banner?: string }>({
    dbConnected: null,
  });
  const [newServiceName, setNewServiceName] = useState('');
  const [newServiceCategory, setNewServiceCategory] = useState('AC Repair');
  const [newServiceFee, setNewServiceFee] = useState('499');
  const [serviceCategories, setServiceCategories] = useState<{ id: string; name: string }[]>([]);
  const [coverageRadiusKm, setCoverageRadiusKm] = useState<number>(10);
  const [savingLocation, setSavingLocation] = useState(false);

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

  // Sync from Supabase centralized API + Realtime
  const loadProviderSync = useCallback(() => {
    fetch('/api/sync/provider', { cache: 'no-store' })
      .then(async (r) => {
        if (r.status === 401) {
          setSyncState({
            dbConnected: null,
            authRequired: true,
            banner: 'Sign in with your Service Partner account to sync live 180s leads & appointments.',
          });
          return null;
        }
        return r.json();
      })
      .then((json) => {
        if (!json) return;
        setSyncState({
          dbConnected: Boolean(json.dbConnected),
          authRequired: false,
          banner: json.dbConnected
            ? 'Centralized Supabase Sync Active — Appointments & rate card updates sync live with Customer Portal.'
            : 'Supabase database not connected yet. Configure .env / Vercel env vars to receive live bookings.',
        });
        if (json.dbConnected) {
          if (json.profile) {
            setLiveProvider(json.profile);
            setIsOnline(Boolean(json.profile.is_online));
            if (typeof json.profile.operating_radius_km === 'number') {
              setCoverageRadiusKm(json.profile.operating_radius_km);
            }
          }
          if (Array.isArray(json.categories) && json.categories.length > 0) {
            setServiceCategories(
              json.categories
                .filter((c: any) => c.category_type === 'service')
                .map((c: any) => ({ id: c.id, name: c.name }))
            );
          }
          if (Array.isArray(json.leads)) {
            setLeads(
              json.leads.map((l: any) => ({
                id: l.id,
                service: l.service_requested || 'Doorstep Inspection',
                locality: l.customer_locality || 'Vijayawada',
                distanceKm: l.distance_km ? `${l.distance_km} km` : 'Nearby',
                slot: l.preferred_slot || 'Flexible',
                secondsRemaining: 160,
                status: (l.status || 'pending') as any,
              }))
            );
          }
          if (Array.isArray(json.appointments)) {
            setAppointments(
              json.appointments.map((a: any) => ({
                id: a.id,
                customer: a.customer_name || 'Customer',
                service: a.service_name || 'Doorstep Service',
                window: `${a.appointment_date || ''} · ${a.time_slot || ''}`,
                address: a.service_address || '',
                status: (a.status || 'requested') as any,
              }))
            );
          }
          if (Array.isArray(json.services)) {
            setRateCard(
              json.services.map((s: any) => ({
                id: s.id,
                title: s.service_name,
                fee: Number(s.price_inr || 499),
              }))
            );
          }
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadProviderSync();
  }, [loadProviderSync]);

  useSupabaseRealtimeSync({
    channelName: 'needora-provider-portal',
    tables: ['service_provider_profiles', 'services', 'provider_leads', 'service_appointments', 'categories'],
    onSync: loadProviderSync,
  });

  const postProviderAction = async (action: string, payload: Record<string, unknown>) => {
    const res = await fetch('/api/sync/provider', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, payload }),
    });
    const json = await res.json();
    if (!res.ok) {
      setSyncState((s) => ({ ...s, banner: json.error || 'Provider sync failed.' }));
      return false;
    }
    broadcastPortalSync();
    loadProviderSync();
    return true;
  };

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
            <p className="text-xs font-bold">{liveProvider?.provider_name || 'Sai CoolTech AC Services'}</p>
            <button
              type="button"
              onClick={() => {
                if (syncState.dbConnected) {
                  void postProviderAction('toggle_online', { is_online: !isOnline });
                } else {
                  setIsOnline((v) => !v);
                }
              }}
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
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3.5 py-1.5 text-xs font-bold text-emerald-800">
              100% Direct Doorstep Settlement · Zero Needora Commission
            </span>
            <RoleSwitcherMenu compact />
          </div>
        </div>

        {syncState.banner && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-950 flex items-center justify-between gap-3">
            <span>{syncState.banner}</span>
            {syncState.authRequired && (
              <Link href="/login" className="shrink-0 rounded-lg bg-navy-900 px-3 py-1 text-white font-bold">
                Sign In &rarr;
              </Link>
            )}
          </div>
        )}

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
                      onClick={() => {
                        if (syncState.dbConnected) {
                          void postProviderAction('respond_lead', { lead_id: lead.id, status: 'accepted' });
                        } else {
                          setLeads((prev) =>
                            prev.map((x) => (x.id === lead.id ? { ...x, status: 'accepted' } : x))
                          );
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white"
                    >
                      <CheckCircle2 className="h-4 w-4" /> Accept Lead
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (syncState.dbConnected) {
                          void postProviderAction('respond_lead', { lead_id: lead.id, status: 'declined' });
                        } else {
                          setLeads((prev) =>
                            prev.map((x) => (x.id === lead.id ? { ...x, status: 'declined' } : x))
                          );
                        }
                      }}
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
                      onClick={() => {
                        if (syncState.dbConnected) {
                          void postProviderAction('update_appointment_status', {
                            appointment_id: apt.id,
                            status: st,
                          });
                        } else {
                          setAppointments((prev) =>
                            prev.map((x) => (x.id === apt.id ? { ...x, status: st } : x))
                          );
                        }
                      }}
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

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newServiceName.trim()) return;
                const fee = Math.max(100, Math.min(5000, Number(newServiceFee) || 499));
                if (syncState.dbConnected) {
                  const ok = await postProviderAction('upsert_rate_card', {
                    service_name: newServiceName.trim(),
                    category: newServiceCategory,
                    price_inr: fee,
                  });
                  if (ok) setNewServiceName('');
                } else {
                  setRateCard((prev) => [
                    { id: `RC-${Date.now()}`, title: newServiceName.trim(), fee },
                    ...prev,
                  ]);
                  setNewServiceName('');
                }
              }}
              className="rounded-2xl border border-slate-200 bg-white p-4 grid gap-3 sm:grid-cols-4"
            >
              <input
                value={newServiceName}
                onChange={(e) => setNewServiceName(e.target.value)}
                placeholder="Service Title (e.g. Split AC Jet Wash)"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs sm:col-span-2"
              />
              <select
                value={newServiceCategory}
                onChange={(e) => setNewServiceCategory(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
              >
                {(serviceCategories.length > 0
                  ? serviceCategories
                  : [{ id: '1', name: 'AC Repair' }, { id: '2', name: 'Plumbing' }, { id: '3', name: 'Electrical' }]
                ).map((c) => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={100}
                  max={5000}
                  value={newServiceFee}
                  onChange={(e) => setNewServiceFee(e.target.value)}
                  className="w-24 rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
                />
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-navy-900 px-3 py-2 text-xs font-bold text-white"
                >
                  Add Service
                </button>
              </div>
            </form>

            {rateCard.map((r) => (
              <div key={r.id} className="rounded-2xl border border-slate-200 bg-white p-4 flex items-center justify-between gap-3">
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
                  {syncState.dbConnected && (
                    <button
                      type="button"
                      onClick={() =>
                        void postProviderAction('upsert_rate_card', {
                          id: r.id,
                          service_name: r.title,
                          price_inr: r.fee,
                        })
                      }
                      className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white"
                    >
                      Save
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'subscription' && (
          <MerchantSubscriptionPanel merchantRole="service_provider" />
        )}

        {tab === 'profile' && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-navy-900">
                  Service Workshop Google Maps Location &amp; Coverage Radius
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Customer service matching uses your exact PostGIS coordinates and operating radius. Duplicate workshops within 30 meters are flagged automatically.
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs font-bold text-navy-900 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                <span>Radius: {coverageRadiusKm} km</span>
                <input
                  type="range"
                  min={1}
                  max={50}
                  value={coverageRadiusKm}
                  onChange={(e) => setCoverageRadiusKm(Number(e.target.value))}
                  className="w-28 accent-navy-900"
                />
              </div>
            </div>

            <GoogleMapsView
              mode="picker"
              selectedLocation={{
                address: liveProvider?.workshop_address || '',
                locality: liveProvider?.locality || '',
                city: liveProvider?.city || 'Hyderabad',
                state: liveProvider?.state || 'Telangana',
                country: liveProvider?.country || 'India',
                postalCode: liveProvider?.pincode || '500081',
                latitude: liveProvider?.latitude ?? 17.4486,
                longitude: liveProvider?.longitude ?? 78.3908,
              }}
              onConfirmSave={async (loc: PickedLocationPayload) => {
                setSavingLocation(true);
                try {
                  await postProviderAction('update_location', {
                    workshop_address: loc.formattedAddress || loc.streetAddress,
                    locality: loc.locality,
                    city: loc.city || liveProvider?.city || 'Hyderabad',
                    state: loc.state || liveProvider?.state || 'Telangana',
                    country: loc.country || 'India',
                    pincode: loc.postalCode || liveProvider?.pincode || '500081',
                    latitude: loc.latitude,
                    longitude: loc.longitude,
                    operating_radius_km: coverageRadiusKm,
                  });
                } finally {
                  setSavingLocation(false);
                }
              }}
              savingLocation={savingLocation}
              heightClass="h-80"
            />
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
