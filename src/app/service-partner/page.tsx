'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import OwnerReels from '@/components/OwnerReels';
import OwnerCatalog from '@/components/OwnerCatalog';
import OwnerAppointments from '@/components/OwnerAppointments';
import ProviderAvailability from '@/components/ProviderAvailability';
import OwnerEnquiries from '@/components/OwnerEnquiries';
import OwnerProfile from '@/components/OwnerProfile';
import NeedoraLogo from '@/components/NeedoraLogo';
import PartnerAccessGate from '@/components/PartnerAccessGate';
import { usePartnerNavigation } from '@/hooks/usePartnerNavigation';
import type { ServiceTab } from '@/lib/partner-navigation';
import Dashboard3DBanner from '@/components/ui/Dashboard3DBanner';
import { KpiStatCard, StatusBadge } from '@/components/admin/AdminUiPrimitives';
import {
  LayoutDashboard,
  Wrench,
  MessageSquare,
  FileSignature,
  Clapperboard,
  Star,
  ArrowRightLeft,
  Loader2,
  CheckCircle2,
  LogOut,
} from 'lucide-react';
import { performClientSignOut } from '@/lib/auth/clientSignOut';


export default function Page() {
  return (
    <Suspense>
      <ServicePartnerDashboard />
    </Suspense>
  );
}

function ServicePartnerDashboard() {
  // Each section has its own address, so links, refresh and Back open the right one.
  const { tab, setTab } = usePartnerNavigation('service-partner');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [showPendingKyc, setShowPendingKyc] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    await performClientSignOut('/login');
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/service-partner/dashboard', { cache: 'no-store' });
      const json = await res.json();
      if (res.status === 401) {
        window.location.assign('/login?next=' + encodeURIComponent(window.location.pathname + window.location.search));
        return;
      }
      if (!res.ok) {
        setAuthError(json.error || 'Service Partner access restricted.');
      } else {
        // Signed in, but no service profile yet: the application is the next step.
        if (!json.profile) {
          window.location.replace('/partner/service');
          return;
        }
        setData(json);
      }
    } catch {
      setAuthError('We couldn’t load your dashboard. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const runAction = async (action: string, targetId: string | undefined, payload: Record<string, unknown>) => {
    const res = await fetch('/api/service-partner/dashboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, targetId, payload }),
    });
    const json = await res.json();
    showToast(json.message || json.error || 'Saved');
    if (res.ok) loadData();
  };

  if (loading) {
    return (
      <div className="premium-site min-h-screen bg-white flex items-center justify-center text-xs text-[#062B2A] font-semibold gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-[#062B2A]" /> Loading Service Partner Dashboard...
      </div>
    );
  }

  if (authError || !data?.profile) {
    return (
      <PartnerAccessGate
        kind="service"
        message={authError}
        signingOut={signingOut}
        onSignOut={() => void handleSignOut()}
        onRefresh={() => void loadData()}
      />
    );
  }

  if (!data.profile.verified) {
    if (showPendingKyc) {
      return (
        <div className="min-h-[100dvh] bg-[#F5F8F6] text-[#062B2A]">
          <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#062B2A]/12">
            <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <NeedoraLogo variant="horizontal" size="sm" />
                <span className="hidden sm:inline-block px-2 py-0.5 rounded-md bg-[#F5F8F6] text-[#095A54] text-[10px] font-bold uppercase tracking-wider">
                  Service Partner KYC
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowPendingKyc(false)}
                  className="px-3 py-1.5 rounded-xl border border-[#062B2A]/20 bg-white text-xs font-semibold text-[#062B2A] hover:bg-[#F5F8F6] cursor-pointer transition"
                >
                  Back to Status
                </button>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  disabled={signingOut}
                  className="px-3 py-1.5 rounded-xl border border-blue-200 bg-blue-50 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-60 cursor-pointer transition"
                >
                  Sign out
                </button>
              </div>
            </div>
          </header>
          <main className="max-w-5xl mx-auto px-4 py-6">
            <OwnerProfile kind="provider" />
          </main>
        </div>
      );
    }

    return (
      <PartnerAccessGate
        kind="service"
        mode="pending"
        status={data.profile.status}
        partnerName={data.profile.name}
        signingOut={signingOut}
        onSignOut={() => void handleSignOut()}
        onOpenKyc={() => setShowPendingKyc(true)}
        onRefresh={() => void loadData()}
      />
    );
  }

  const stats = data?.stats || {};
  const countsMap: Partial<Record<ServiceTab, number>> = {
    enquiries: stats.serviceEnquiries || 0,
    appointments: stats.appointmentsCount || 0,
  };
  const sidebarItems: { id: ServiceTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'services', label: 'Your service catalog', icon: Wrench },
    { id: 'appointments', label: 'Bookings & payments', icon: FileSignature },
    { id: 'availability', label: 'Arrival windows', icon: Wrench },
    { id: 'enquiries', label: 'Customer enquiries', icon: MessageSquare },
    { id: 'profile', label: 'Profile & KYC', icon: Wrench },
    { id: 'agreements', label: 'Service Agreements', icon: FileSignature },
    { id: 'reels', label: 'Service Reels', icon: Clapperboard },
    { id: 'reviews', label: 'Customer Reviews', icon: Star },
  ];

  return (
    <div className="premium-site min-h-screen bg-white text-[#062B2A] flex flex-col lg:flex-row">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-[#062B2A] text-white text-xs font-semibold shadow-2xl">
          {toast}
        </div>
      )}

      {/* Service Partner Sidebar — horizontal scrollable bar on mobile/tablet, fixed sidebar on laptop/desktop */}
      <aside className="nd-3d-sidebar w-full lg:w-64 lg:min-h-screen lg:sticky lg:top-0 flex flex-col justify-between shrink-0 text-[#062B2A] border-b lg:border-b-0">
        <div>
          <div className="h-14 lg:h-16 px-4 border-b border-[rgba(6,43,42,0.16)] flex items-center justify-between gap-2">
            <Link href="/">
              <NeedoraLogo variant="horizontal" size="sm" />
            </Link>
            <span className="px-2 py-0.5 rounded-md bg-[#F5F8F6] text-[#062B2A] text-[10px] font-bold tracking-wider shrink-0">
              SERVICE PRO
            </span>
          </div>
          <nav className="nd-partner-nav p-2.5 lg:p-3 flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-x-visible">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  aria-pressed={active}
                  className={`shrink-0 lg:shrink lg:w-full flex items-center justify-between gap-2 px-3 py-2 lg:py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer transition-all ${
                    active
                      ? 'bg-[#062B2A] text-white shadow-sm'
                      : 'text-[#062B2A] hover:bg-[#F5F8F6] hover:text-[#062B2A]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-[#062B2A]'}`} />
                    <span>{item.label}</span>
                  </span>
                  {Number(countsMap[item.id] || 0) > 0 && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                        active ? 'bg-white/20 text-white' : 'bg-[#F5F8F6] text-[#062B2A]'
                      }`}
                    >
                      {countsMap[item.id]}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-2.5 lg:p-3 border-t border-[rgba(6,43,42,0.16)] flex flex-wrap lg:flex-col gap-2">
          <Link
            href="/"
            className="flex-1 lg:flex-none lg:w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#062B2A]/25 bg-[#F5F8F6] text-xs font-semibold text-[#062B2A] hover:bg-[#062B2A] hover:text-white transition whitespace-nowrap"
          >
            <span>Back to Storefront</span>
          </Link>
          <Link
            href="/profile"
            className="flex-1 lg:flex-none lg:w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#062B2A] bg-white text-xs font-semibold text-[#062B2A] hover:bg-[#062B2A] hover:text-white transition whitespace-nowrap"
          >
            <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" />
            <span>Switch to Customer</span>
          </Link>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            disabled={signingOut}
            className="flex-1 lg:flex-none lg:w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-blue-200 bg-blue-50 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-60 cursor-pointer transition whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>{signingOut ? 'Signing out...' : 'Sign out'}</span>
          </button>
        </div>
      </aside>

      <main className="nd-perspective flex-1 min-w-0 p-4 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
        <Dashboard3DBanner
          eyebrow={data?.profile?.verified ? 'APPROVED SERVICE PARTNER WORKSPACE' : 'REGISTERED SERVICE WORKSPACE'}
          title={data?.profile?.name || 'Service Partner'}
          subtitle="Manage your service catalog, doorstep bookings, incoming leads, availability slots, and coverage maps."
          badgeText={data?.profile?.status || 'pending'}
          accent="teal"
          icon={<Wrench className="w-6 h-6" />}
          rightSlot={<StatusBadge status={data?.profile?.status || 'pending'} />}
        />

        {!data?.profile?.verified && (
          <div className="nd-3d-surface rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="text-[#546C68]">
              <strong className="text-[#062B2A]">Approval Status: {data?.profile?.status || 'pending'}.</strong>{' '}
              Admin verification is required before customers can book your services publicly. You can review or update your application &amp; KYC anytime.
            </div>
            <button
              type="button"
              onClick={() => setTab('profile')}
              className="nd-3d-gold-btn rounded-xl px-3.5 py-2 font-bold cursor-pointer"
            >
              View / Update KYC
            </button>
          </div>
        )}

        {tab === 'overview' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <KpiStatCard label="Bookings & Visits" value={stats.appointmentsCount || 0} icon={FileSignature} tone="navy" onClick={() => setTab('appointments')} />
            <KpiStatCard label="Customer Enquiries" value={stats.serviceEnquiries || 0} icon={MessageSquare} tone="sky" onClick={() => setTab('enquiries')} />
            <KpiStatCard label="Pending Service Requests" value={stats.incomingRequirements || 0} icon={MessageSquare} tone="orange" onClick={() => setTab('enquiries')} />
            <KpiStatCard label="Successful Matches" value={stats.successfulMatches || 0} icon={CheckCircle2} tone="emerald" />
            <KpiStatCard label="Active Agreements" value={stats.activeAgreements || 0} icon={FileSignature} tone="navy" onClick={() => setTab('agreements')} />
            <KpiStatCard label="Average Customer Rating" value={stats.ratingAverage || '—'} icon={Star} tone="orange" onClick={() => setTab('reviews')} />
          </div>
        )}

        {tab === 'profile' && <OwnerProfile kind="provider"/>}

        {tab === 'agreements' && (
          <div className="nd-3d-surface rounded-2xl p-6 space-y-3 text-xs">
            <h2 className="font-serif text-lg font-semibold text-[#062B2A]">Service Agreements</h2>
            {(data?.agreements || []).length === 0 ? (
              <div className="py-8 text-center text-[#546C68]">No service agreements yet.</div>
            ) : (
              <div className="divide-y divide-[#062B2A]/12">
                {data.agreements.map((a: any) => (
                  <div key={a.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-[#062B2A]">{a.serviceTitle} ({a.customerName})</div>
                      <div className="text-[#546C68]">{a.scopeSummary}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={a.agreementStatus} />
                      <button type="button" onClick={() => runAction('update_agreement_status', a.id, { agreementStatus: 'confirmed' })} className="nd-3d-gold-btn px-3 py-1 rounded-lg font-bold cursor-pointer">
                        Confirm Agreement
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'reels' && <OwnerReels kind="provider"/>}

        {tab === 'reviews' && (
          <div className="nd-3d-surface rounded-2xl p-6 space-y-3 text-xs">
            <h2 className="font-serif text-lg font-semibold text-[#062B2A]">Customer Reviews</h2>
            {(data?.reviews || []).length === 0 ? (
              <div className="py-8 text-center text-[#546C68]">No customer reviews yet.</div>
            ) : (
              <div className="divide-y divide-[#062B2A]/12">
                {data.reviews.map((rv: any) => (
                  <div key={rv.id} className="py-3">
                    <div className="font-bold text-[#062B2A]">
                      {rv.customer?.name || 'Customer'} &bull; <span className="text-[#095A54]">{rv.rating}/5 ★</span>
                    </div>
                    <p className="text-[#546C68] mt-0.5">{rv.reviewText}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        {tab === 'services' && <OwnerCatalog kind="service"/>}
        {tab === 'appointments' && <OwnerAppointments/>}
        {tab === 'availability' && <ProviderAvailability/>}
        {tab === 'enquiries' && data?.profile?.id && <OwnerEnquiries merchantId={data.profile.id}/>}
      </main>
    </div>
  );
}
