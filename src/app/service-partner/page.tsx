'use client';

import OwnerJobs from '@/components/jobs/OwnerJobs';
import React, { Suspense, useCallback, useEffect, useState } from 'react';
import OwnerReels from '@/components/OwnerReels';
import OwnerCatalog from '@/components/OwnerCatalog';
import OwnerAppointments from '@/components/OwnerAppointments';
import ProviderAvailability from '@/components/ProviderAvailability';
import OwnerEnquiries from '@/components/OwnerEnquiries';
import OwnerProfile from '@/components/OwnerProfile';
import StatRow from '@/components/app/StatRow';
import PartnerShell, { type PartnerSection } from '@/components/app/PartnerShell';
import NeedoraLogo from '@/components/NeedoraLogo';
import PartnerAccessGate from '@/components/PartnerAccessGate';
import { usePartnerNavigation } from '@/hooks/usePartnerNavigation';
import type { ServiceTab } from '@/lib/partner-navigation';
import DashboardBanner from '@/components/ui/DashboardBanner';
import { StatusBadge } from '@/components/admin/AdminUiPrimitives';
import { LayoutDashboard, Briefcase, Wrench, MessageSquare, FileSignature, Clapperboard, Star, CalendarCheck, Clock, UserCog, Loader2 } from 'lucide-react';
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
    await performClientSignOut('/login?next=/service-partner');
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
        <Loader2 className="w-4 h-4 animate-spin text-[#062B2A]" /> Loading your dashboard…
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
  const sections: PartnerSection<ServiceTab>[] = [
    { id: 'overview', label: 'Dashboard', short: 'Home', icon: LayoutDashboard },
    { id: 'appointments', label: 'Bookings', short: 'Bookings', icon: CalendarCheck, count: stats.appointmentsCount || 0 },
    { id: 'services', label: 'My services', short: 'Services', icon: Wrench },
    { id: 'enquiries', label: 'Enquiries', short: 'Enquiries', icon: MessageSquare, count: stats.serviceEnquiries || 0 },
    { id: 'jobs', label: 'Jobs', icon: Briefcase },
    { id: 'availability', label: 'Working hours', icon: Clock },
    { id: 'profile', label: 'Profile and documents', icon: UserCog },
    { id: 'agreements', label: 'Agreements', icon: FileSignature },
    { id: 'reels', label: 'Reels', icon: Clapperboard },
    { id: 'reviews', label: 'Reviews', icon: Star },
  ];

  return (
    <PartnerShell
      kind="Service"
      name={data.profile.name || 'Your service'}
      sections={sections}
      current={tab}
      onChoose={setTab}
      signingOut={signingOut}
      onSignOut={() => void handleSignOut()}
      toast={toast}
    >
        <DashboardBanner
          eyebrow={data?.profile?.verified ? 'Approved service provider' : 'Registered service provider'}
          gold={Boolean(data?.profile?.goldBadge)}
          title={data?.profile?.name || 'Service Partner'}
          subtitle="Your bookings, services and customer enquiries in one place."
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
          <StatRow stats={[
            { label: 'Bookings', value: stats.appointmentsCount || 0, onOpen: () => setTab('appointments') },
            { label: 'Enquiries', value: stats.serviceEnquiries || 0, onOpen: () => setTab('enquiries') },
            { label: 'Requests waiting', value: stats.incomingRequirements || 0, onOpen: () => setTab('enquiries') },
            { label: 'Successful matches', value: stats.successfulMatches || 0 },
            { label: 'Active agreements', value: stats.activeAgreements || 0, onOpen: () => setTab('agreements') },
            { label: 'Average rating', value: stats.ratingAverage || 'None yet', onOpen: () => setTab('reviews') },
          ]} />
        )}

        {tab === 'profile' && <OwnerProfile kind="provider"/>}

        {tab === 'agreements' && (
          <div className="overflow-x-auto rounded-2xl border border-[#DAE5E1] bg-white p-5 sm:p-6 space-y-3 text-[15px]">
            <h2 className="text-lg font-bold">Service Agreements</h2>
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
          <div className="overflow-x-auto rounded-2xl border border-[#DAE5E1] bg-white p-5 sm:p-6 space-y-3 text-[15px]">
            <h2 className="text-lg font-bold">Customer Reviews</h2>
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
        {tab === 'jobs' && <OwnerJobs portal="service"/>}
        {tab === 'availability' && <ProviderAvailability/>}
        {tab === 'enquiries' && data?.profile?.id && <OwnerEnquiries merchantId={data.profile.id}/>}
    </PartnerShell>
  );
}
