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
import OwnerProfile from '@/components/OwnerProfile';
import OwnerCatalog from '@/components/OwnerCatalog';
import OwnerEnquiries from '@/components/OwnerEnquiries';
import OwnerAppointments from '@/components/OwnerAppointments';
import ProviderAvailability from '@/components/ProviderAvailability';
import MerchantSubscriptionPanel from '@/components/payments/MerchantSubscriptionPanel';
import NeedoraLogo from '@/components/NeedoraLogo';
import Dashboard3DBanner from '@/components/ui/Dashboard3DBanner';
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

  const [leads, setLeads] = useState<Array<{ id: string; service: string; locality: string; distanceKm: string; slot: string; secondsRemaining: number; status: 'pending' | 'accepted' | 'declined' | 'expired' }>>([]);
  const [appointments, setAppointments] = useState<Array<{ id: string; customer: string; service: string; window: string; address: string; status: 'requested' | 'confirmed' | 'en_route' | 'completed' }>>([]);
  const [rateCard, setRateCard] = useState<Array<{ id: string; title: string; fee: number }>>([]);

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
                locality: json.appointments?.find((a: any) => a.id === l.appointment_id)?.service_address || '',
                distanceKm: l.distance_km ? `${l.distance_km} km` : 'Nearby',
                slot: json.appointments?.find((a: any) => a.id === l.appointment_id)?.time_slot || '',
                secondsRemaining: Math.max(0, Math.floor((Date.parse(l.expires_at) - Date.now()) / 1000)),
                status: (l.status || 'pending') as any,
              }))
            );
          }
          if (Array.isArray(json.appointments)) {
            setAppointments(
              json.appointments.map((a: any) => ({
                id: a.id,
                customer: a.customer_name || 'Customer',
                service: json.services?.find((service: any) => service.id === a.service_id)?.service_name || 'Service visit',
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
    <div className="premium-site min-h-screen bg-[#041a12] text-[#ecfff4] flex flex-col lg:flex-row">
      <aside className="nd-3d-sidebar w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-[#c8f9dc]/15 p-5 flex flex-col justify-between">
        <div>
          <Link href="/" className="font-extrabold text-lg tracking-tight text-white">
            Needora <span className="text-[#78edb0]">Partner</span>
          </Link>

          <div className="mt-4 rounded-xl border border-[#c8f9dc]/15 bg-[#0b291e]/80 p-3 space-y-2">
            <p className="text-xs font-bold text-white">{liveProvider?.provider_name || 'Your service profile'}</p>
            <button
              type="button"
              onClick={() => {
                if (syncState.dbConnected) {
                  void postProviderAction('toggle_online', { is_online: !isOnline });
                }
              }}
              className={`w-full rounded-lg px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                isOnline ? 'bg-[#78edb0] text-[#041a12]' : 'bg-rose-500/90 text-white'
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
                  className={`w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-bold transition cursor-pointer ${
                    tab === t.key
                      ? 'bg-[#78edb0] text-[#041a12] shadow-md'
                      : 'text-[#b9f3ce] hover:bg-[#103729]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-6 pt-4 border-t border-[#c8f9dc]/15 text-xs space-y-2">
          <Link href="/auth/mfa-verify" className="flex items-center gap-1.5 text-[#78edb0] hover:underline">
            <ShieldCheck className="h-4 w-4" /> TOTP AAL2 Active
          </Link>
          <Link href="/locations" className="block text-[#a6d4bc] hover:text-white">
            Service Zone Map →
          </Link>
          <Link href="/" className="block text-[#a6d4bc] hover:text-white">
            ← Back to Public Marketplace
          </Link>
        </div>
      </aside>

      <main className="flex-1 p-6 md:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <NeedoraLogo dark />
          <span className="rounded-full bg-[#103729] border border-[#78edb0]/35 px-3.5 py-1.5 text-xs font-bold text-[#97f9c3]">
            100% Direct Doorstep Settlement · Zero Needora Commission
          </span>
        </div>

        <Dashboard3DBanner
          eyebrow="SERVICE PROVIDER PORTAL"
          title={PROVIDER_TABS.find((t) => t.key === tab)?.label || 'Service Partner Workspace'}
          subtitle="Manage live 180-second neighbourhood leads, scheduled doorstep visits, rate cards, and direct settlement."
          badgeText={isOnline ? 'Online · Receiving Leads' : 'Offline · Paused'}
          icon={<Wrench className="h-5 w-5" />}
        />

        {syncState.banner && (
          <div className="rounded-xl border border-amber-400/30 bg-amber-950/60 px-4 py-2.5 text-xs font-semibold text-amber-100 flex items-center justify-between gap-3">
            <span>{syncState.banner}</span>
            {syncState.authRequired && (
              <Link href="/login" className="shrink-0 rounded-lg bg-[#78edb0] px-3 py-1 text-[#041a12] font-bold">
                Sign In &rarr;
              </Link>
            )}
          </div>
        )}

        {tab === 'dashboard' && (
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="nd-3d-card rounded-2xl p-5">
              <p className="text-xs font-bold uppercase text-[#9cc9b1]">Live 180s Leads Waiting</p>
              <p className="mt-2 text-3xl font-extrabold text-[#78edb0]">
                {leads.filter((l) => l.status === 'pending').length}
              </p>
            </div>
            <div className="nd-3d-card rounded-2xl p-5">
              <p className="text-xs font-bold uppercase text-[#9cc9b1]">Scheduled Visits</p>
              <p className="mt-2 text-3xl font-extrabold text-white">{appointments.length}</p>
            </div>
            <div className="nd-3d-card rounded-2xl p-5">
              <p className="text-xs font-bold uppercase text-[#9cc9b1]">Operating Radius</p>
              <p className="mt-2 text-3xl font-extrabold text-[#97f9c3]">10 km</p>
            </div>
          </div>
        )}

        {(tab === 'leads' || tab === 'dashboard') && (
          <section className="space-y-3">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#97f9c3]">
              Real-Time Dispatched Leads Queue (180s Countdown)
            </h2>
            {leads.map((lead) => (
              <div key={lead.id} className="nd-3d-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#9cc9b1]">{lead.id}</span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-950/60 px-2.5 py-0.5 text-xs font-bold text-amber-200">
                      <Clock className="h-3.5 w-3.5" />
                      {lead.status === 'pending' ? `${lead.secondsRemaining}s left` : lead.status.toUpperCase()}
                    </span>
                  </div>
                  <p className="mt-1 font-bold text-white">{lead.service}</p>
                  <p className="text-xs text-[#a6d4bc]">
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
                      className="inline-flex items-center gap-1 rounded-xl bg-[#78edb0] px-4 py-2 text-xs font-bold text-[#041a12] hover:bg-[#97f9c3] cursor-pointer"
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
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-400/40 bg-rose-950/50 px-3.5 py-2 text-xs font-bold text-rose-200 hover:bg-rose-900/60 cursor-pointer"
                    >
                      <XCircle className="h-4 w-4" /> Decline
                    </button>
                  </div>
                )}
              </div>
            ))}
          </section>
        )}

        {tab === 'appointments' && <><OwnerAppointments/><ProviderAvailability/></>}

        {(tab === 'rate-card' || tab === 'services') && <OwnerCatalog kind="service"/>}

        {tab === 'subscription' && <MerchantSubscriptionPanel merchantRole="service_provider" />}

        {(tab === 'profile'||tab==='settings')&&<OwnerProfile kind="provider"/>}
        {tab==='leads'&&liveProvider?.id&&<OwnerEnquiries merchantId={liveProvider.id}/>}
      </main>
    </div>
  );
}
