'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import OwnerReels from '@/components/OwnerReels';
import OwnerCatalog from '@/components/OwnerCatalog';
import OwnerAppointments from '@/components/OwnerAppointments';
import ProviderAvailability from '@/components/ProviderAvailability';
import OwnerEnquiries from '@/components/OwnerEnquiries';
import OwnerProfile from '@/components/OwnerProfile';
import NeedoraLogo from '@/components/NeedoraLogo';
import GoogleMapsView from '@/components/maps/GoogleMapsView';
import Dashboard3DBanner from '@/components/ui/Dashboard3DBanner';
import { KpiStatCard, StatusBadge } from '@/components/admin/AdminUiPrimitives';
import {
  LayoutDashboard,
  Wrench,
  MapPin,
  MessageSquare,
  GitMerge,
  FileSignature,
  Clapperboard,
  Star,
  ArrowRightLeft,
  Loader2,
  Eye,
  CheckCircle2,
  LogOut,
} from 'lucide-react';
import { performClientSignOut } from '@/lib/auth/clientSignOut';

type ServiceTab =
  | 'overview'
  | 'profile'
  | 'locations'
  | 'requests'
  | 'agreements'
  | 'reels'
  | 'reviews' | 'services' | 'appointments' | 'availability' | 'enquiries';

export default function ServicePartnerDashboard() {
  const [tab, setTab] = useState<ServiceTab>('overview');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    await performClientSignOut('/login');
  };

  const [profileForm, setProfileForm] = useState({
    name: '',
    description: '',
    skillsText: '',
    workingHours: '08:00 AM - 08:00 PM',
    serviceStatus: 'active',
  });
  const [locForm, setLocForm] = useState({
    address: '',
    city: 'Nidamanuru',
    localitiesText: '',
    latitude: 16.4326,
    longitude: 80.6542,
  });
  const [reelForm, setReelForm] = useState({ caption: '', videoUrl: '' });

  const loadData = useCallback(async () => {
    setLoading(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/service-partner/dashboard', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) {
        setAuthError(json.error || 'Service Partner access restricted.');
      } else {
        setData(json);
        const firstService = json.services?.[0];
        if (json.profile) {
          setProfileForm({
            name: json.profile.name || '',
            description: json.profile.description || '',
            skillsText: (firstService?.skills || []).join(', '),
            workingHours: firstService?.workingHours || '08:00 AM - 08:00 PM',
            serviceStatus: firstService?.serviceStatus || 'active',
          });
          setLocForm({
            address: json.profile.branch?.address || '',
            city: json.profile.branch?.city || 'Nidamanuru',
            localitiesText: (firstService?.serviceAreas || [])
              .map((a: any) => a.locality || a.city)
              .join(', '),
            latitude: json.profile.branch?.latitude ?? 16.4326,
            longitude: json.profile.branch?.longitude ?? 80.6542,
          });
        }
      }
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
      <div className="premium-site min-h-screen bg-[#faf9f5] flex items-center justify-center text-xs text-[#182b2a] font-semibold gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-[#183f36]" /> Loading Service Partner Dashboard...
      </div>
    );
  }

  if (authError || !data?.profile) {
    return (
      <div className="premium-site min-h-screen bg-[#faf9f5] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-[#e5e7df] max-w-md w-full p-7 text-center space-y-4 shadow-xs">
          <NeedoraLogo variant="light" size="md" className="mx-auto" />
          <h1 className="text-lg font-bold text-[#182b2a]">Service Partner Dashboard</h1>
          <p className="text-xs text-[#687761]">
            {authError || 'Register your service profile and upload KYC details to open your Service Partner workspace.'}
          </p>
          <div className="flex flex-col gap-2 pt-2">
            <Link href="/partner/service" className="premium-button w-full">
              Apply / Manage Service Registration
            </Link>
            <Link href="/profile" className="py-2.5 rounded-xl border border-[#dce1d2] text-xs font-semibold text-[#182b2a] hover:bg-[#f5f4ec]">
              Back to Customer Account
            </Link>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              disabled={signingOut}
              className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-[#efd6cc] bg-[#f8e8e2]/60 text-xs font-semibold text-[#a24a35] hover:bg-[#f8e8e2] disabled:opacity-60"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{signingOut ? 'Signing out...' : 'Sign out'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const stats = data?.stats || {};
  const countsMap: Partial<Record<ServiceTab, number>> = {
    enquiries: stats.serviceEnquiries || 0,
    appointments: stats.appointmentsCount || 0,
    requests: stats.incomingRequirements || 0,
  };
  const sidebarItems: { id: ServiceTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    {id:'services',label:'Your service catalog',icon:Wrench},
    {id:'appointments',label:'Bookings & payments',icon:FileSignature},
    {id:'availability',label:'Arrival windows',icon:Wrench},
    {id:'enquiries',label:'Customer enquiries',icon:MessageSquare},
    { id: 'profile', label: 'Skills & Availability', icon: Wrench },
    { id: 'locations', label: 'Service Locations', icon: MapPin },
    { id: 'requests', label: 'Matched Requests', icon: GitMerge },
    { id: 'agreements', label: 'Service Agreements', icon: FileSignature },
    { id: 'reels', label: 'Service Reels', icon: Clapperboard },
    { id: 'reviews', label: 'Customer Reviews', icon: Star },
  ];

  return (
    <div className="min-h-screen bg-[#F3EBDD] text-[#292D29] flex flex-col lg:flex-row">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-[#244B38] border border-[#C49A55]/50 text-[#FFF9F0] text-xs font-semibold shadow-xl">
          {toast}
        </div>
      )}

      {/* Service Partner Sidebar — Unified 3D Forest Green Rail */}
      <aside className="nd-3d-sidebar lg:w-64 flex flex-col justify-between shrink-0">
        <div>
          <div className="h-16 px-4 border-b border-[#FFF9F0]/10 flex items-center justify-between">
            <Link href="/">
              <NeedoraLogo variant="dark" size="sm" />
            </Link>
            <span className="px-2 py-0.5 rounded-md bg-[#C49A55] text-[#292D29] text-[10px] font-bold tracking-wider">
              SERVICE PRO
            </span>
          </div>
          <nav className="p-3 space-y-1.5">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                    active
                      ? 'bg-[#DDE8DC] text-[#244B38] shadow-[0_4px_0_#b7cab6,inset_0_1px_0_#FFF9F0]'
                      : 'text-[#DDE8DC] hover:bg-[#FFF9F0]/10 hover:text-[#FFF9F0] hover:translate-x-0.5'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className={`w-4 h-4 ${active ? 'text-[#244B38]' : 'text-[#C49A55]'}`} />
                    <span>{item.label}</span>
                  </span>
                  {Number(countsMap[item.id] || 0) > 0 && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        active ? 'bg-[#244B38] text-[#FFF9F0]' : 'bg-[#C49A55] text-[#292D29]'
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

        <div className="p-3 border-t border-[#FFF9F0]/10 space-y-2">
          <Link
            href="/profile"
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl border border-[#DDE8DC]/30 bg-[#FFF9F0]/10 text-xs font-semibold text-[#FFF9F0] hover:bg-[#FFF9F0]/20 transition"
          >
            <ArrowRightLeft className="w-3.5 h-3.5 text-[#C49A55]" />
            <span>Switch to Customer</span>
          </Link>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            disabled={signingOut}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl border border-[#C49A55]/45 bg-[#292D29]/35 text-xs font-semibold text-[#FFF9F0] hover:bg-[#292D29]/60 disabled:opacity-60 cursor-pointer transition"
          >
            <LogOut className="w-3.5 h-3.5 text-[#C49A55]" />
            <span>{signingOut ? 'Signing out...' : 'Sign out'}</span>
          </button>
        </div>
      </aside>

      <main className="nd-perspective flex-1 p-5 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
        <Dashboard3DBanner
          eyebrow={data?.profile?.verified ? 'APPROVED SERVICE PARTNER WORKSPACE' : 'REGISTERED SERVICE WORKSPACE'}
          title={data?.profile?.name || 'Service Partner'}
          subtitle="Manage your service catalog, doorstep bookings, incoming leads, availability slots, and coverage maps."
          badgeText={data?.profile?.status || 'pending'}
          icon={<Wrench className="w-6 h-6" />}
          rightSlot={<StatusBadge status={data?.profile?.status || 'pending'} />}
        />

        {!data?.profile?.verified && (
          <div className="rounded-2xl border border-[#dce1d2] bg-[#f5f4ec] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="text-[#182b2a]">
              <strong>Approval Status: {data?.profile?.status || 'pending'}.</strong>{' '}
              Admin verification is required before customers can book your services publicly. You can review or update your application &amp; KYC anytime.
            </div>
            <Link
              href="/partner/service"
              className="rounded-lg bg-[#183f36] px-3.5 py-2 font-semibold text-white hover:bg-[#285747]"
            >
              View / Update KYC
            </Link>
          </div>
        )}

        {tab === 'overview' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <KpiStatCard label="Bookings & Visits" value={stats.appointmentsCount || 0} icon={FileSignature} tone="navy" onClick={() => setTab('appointments')} />
            <KpiStatCard label="Customer Enquiries" value={stats.serviceEnquiries || 0} icon={MessageSquare} tone="sky" onClick={() => setTab('enquiries')} />
            <KpiStatCard label="Pending Service Requests" value={stats.incomingRequirements || 0} icon={GitMerge} tone="orange" onClick={() => setTab('requests')} />
            <KpiStatCard label="Successful Matches" value={stats.successfulMatches || 0} icon={CheckCircle2} tone="emerald" />
            <KpiStatCard label="Active Agreements" value={stats.activeAgreements || 0} icon={FileSignature} tone="navy" onClick={() => setTab('agreements')} />
            <KpiStatCard label="Average Customer Rating" value={stats.ratingAverage || '—'} icon={Star} tone="orange" onClick={() => setTab('reviews')} />
          </div>
        )}

        {tab === 'profile' && <OwnerProfile kind="provider"/>}

        {tab === 'locations' && (
          <div className="bg-white rounded-2xl border border-[#e5e7df] p-6 space-y-4 text-xs">
            <h2 className="font-display text-base font-bold text-[#182b2a]">
              Service Base &amp; Multi-Locality Coverage (Google Maps)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input type="text" placeholder="Base Address" value={locForm.address} onChange={(e) => setLocForm({ ...locForm, address: e.target.value })} className="px-3 py-2.5 rounded-xl border border-[#dce1d2]" />
              <input type="text" placeholder="Accepted Localities (comma-separated)" value={locForm.localitiesText} onChange={(e) => setLocForm({ ...locForm, localitiesText: e.target.value })} className="px-3 py-2.5 rounded-xl border border-[#dce1d2]" />
            </div>
            <GoogleMapsView
              mode="picker"
              heightClass="h-60"
              selectedLocation={locForm}
              onLocationChange={(loc) => setLocForm((prev) => ({ ...prev, ...loc }))}
              onConfirmSave={(loc) => {
                const updated = { ...locForm, ...loc };
                setLocForm(updated);
                return runAction('update_service_location', undefined, {
                  ...updated,
                  localities: updated.localitiesText.split(',').map((l) => l.trim()).filter(Boolean),
                });
              }}
            />
            <button
              type="button"
              onClick={() =>
                runAction('update_service_location', undefined, {
                  ...locForm,
                  localities: locForm.localitiesText.split(',').map((l) => l.trim()).filter(Boolean),
                })
              }
              className="px-5 py-2.5 rounded-xl bg-[#183f36] hover:bg-[#13322b] text-white font-semibold cursor-pointer"
            >
              Update Coverage Locations
            </button>
          </div>
        )}

        {tab === 'requests' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-base font-bold text-navy-900">
                  Incoming Customer Service Requests ({(data?.matches || []).length + (data?.appointments || []).length + (data?.enquiries || []).length})
                </h2>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setTab('appointments')} className="rounded-lg border px-3 py-1 font-semibold hover:bg-slate-50 cursor-pointer">Open Bookings ({(data?.appointments || []).length})</button>
                  <button type="button" onClick={() => setTab('enquiries')} className="rounded-lg border px-3 py-1 font-semibold hover:bg-slate-50 cursor-pointer">Open Enquiries ({(data?.enquiries || []).length})</button>
                </div>
              </div>
              {(data?.matches || []).length === 0 && (data?.appointments || []).length === 0 && (data?.enquiries || []).length === 0 ? (
                <div className="py-8 text-center text-slate-500">No customer service requests yet.</div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {(data?.enquiries || []).map((enq: any) => (
                    <div key={'enq-' + enq.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="font-bold text-navy-900">{enq.customerName || 'Customer'} &bull; Enquiry</div>
                        <div className="text-slate-600">{enq.requirement}</div>
                      </div>
                      <button type="button" onClick={() => setTab('enquiries')} className="px-3 py-1 rounded-lg bg-[#eef3e8] text-[#183f36] font-semibold cursor-pointer">
                        Respond to Enquiry
                      </button>
                    </div>
                  ))}
                  {(data?.appointments || []).map((apt: any) => (
                    <div key={'apt-' + apt.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="font-bold text-navy-900">{apt.customer_name} &bull; {apt.appointment_date} ({apt.time_slot})</div>
                        <div className="text-slate-600">{apt.service_address} {apt.customer_notes ? '— ' + apt.customer_notes : ''}</div>
                      </div>
                      <button type="button" onClick={() => setTab('appointments')} className="px-3 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-semibold cursor-pointer">
                        Manage Booking ({apt.status})
                      </button>
                    </div>
                  ))}
                  {(data?.matches || []).map((m: any) => (
                    <div key={m.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="font-bold text-navy-900">{m.customerName} &bull; {m.categorySlug}</div>
                        <div className="text-slate-600">{m.requirement}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={m.matchStatus} />
                        <button type="button" onClick={() => runAction('respond_match', m.id, { matchStatus: 'accepted' })} className="px-3 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-semibold cursor-pointer">
                          Accept Match
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'agreements' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3 text-xs">
            <h2 className="font-display text-base font-bold text-navy-900">Service Agreements</h2>
            {(data?.agreements || []).length === 0 ? (
              <div className="py-8 text-center text-slate-500">No service agreements yet.</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {data.agreements.map((a: any) => (
                  <div key={a.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-navy-900">{a.serviceTitle} ({a.customerName})</div>
                      <div className="text-slate-500">{a.scopeSummary}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={a.agreementStatus} />
                      <button type="button" onClick={() => runAction('update_agreement_status', a.id, { agreementStatus: 'confirmed' })} className="px-3 py-1 rounded-lg bg-navy-900 text-white font-semibold cursor-pointer">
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
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3 text-xs">
            <h2 className="font-display text-base font-bold text-navy-900">Customer Reviews</h2>
            {(data?.reviews || []).length === 0 ? (
              <div className="py-8 text-center text-slate-500">No customer reviews yet.</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {data.reviews.map((rv: any) => (
                  <div key={rv.id} className="py-3">
                    <div className="font-bold text-navy-900">
                      {rv.customer?.name || 'Customer'} &bull; {rv.rating}/5 ★
                    </div>
                    <p className="text-slate-600 mt-0.5">{rv.reviewText}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        {tab==='services'&&<OwnerCatalog kind="service"/>}
        {tab==='appointments'&&<OwnerAppointments/>}
        {tab==='availability'&&<ProviderAvailability/>}
        {tab==='enquiries'&&data?.profile?.id&&<OwnerEnquiries merchantId={data.profile.id}/>}
      </main>
    </div>
  );
}
