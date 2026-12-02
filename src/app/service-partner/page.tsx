'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import NeedoraLogo from '@/components/NeedoraLogo';
import GoogleMapsView from '@/components/maps/GoogleMapsView';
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
} from 'lucide-react';

type ServiceTab =
  | 'overview'
  | 'profile'
  | 'locations'
  | 'requests'
  | 'agreements'
  | 'reels'
  | 'reviews';

export default function ServicePartnerDashboard() {
  const [tab, setTab] = useState<ServiceTab>('overview');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [profileForm, setProfileForm] = useState({
    name: '',
    description: '',
    skillsText: '',
    workingHours: '08:00 AM - 08:00 PM',
    serviceStatus: 'active',
  });
  const [locForm, setLocForm] = useState({
    address: '',
    city: 'Vijayawada',
    localitiesText: '',
    latitude: 16.5062,
    longitude: 80.648,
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
            city: json.profile.branch?.city || 'Vijayawada',
            localitiesText: (firstService?.serviceAreas || [])
              .map((a: any) => a.locality || a.city)
              .join(', '),
            latitude: json.profile.branch?.latitude ?? 16.5062,
            longitude: json.profile.branch?.longitude ?? 80.648,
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
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-xs text-navy-900 font-semibold gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-brand-500" /> Loading Service Partner Dashboard...
      </div>
    );
  }

  if (authError) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-7 text-center space-y-4">
          <NeedoraLogo variant="light" size="md" className="mx-auto" />
          <h1 className="font-display text-lg font-bold text-navy-900">Service Partner Access</h1>
          <p className="text-xs text-slate-600">{authError}</p>
          <div className="flex flex-col gap-2 pt-2">
            <Link href="/partner/service" className="py-2.5 rounded-xl bg-navy-900 text-white text-xs font-semibold">
              Apply as a Service Partner
            </Link>
            <Link href="/profile" className="py-2 rounded-xl border border-slate-200 text-xs font-semibold text-navy-900">
              Switch to Customer Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const stats = data?.stats || {};
  const sidebarItems: { id: ServiceTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'profile', label: 'Skills & Availability', icon: Wrench },
    { id: 'locations', label: 'Service Locations', icon: MapPin },
    { id: 'requests', label: 'Matched Requests', icon: GitMerge },
    { id: 'agreements', label: 'Service Agreements', icon: FileSignature },
    { id: 'reels', label: 'Service Reels', icon: Clapperboard },
    { id: 'reviews', label: 'Customer Reviews', icon: Star },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-navy-900 text-white text-xs font-semibold shadow-xl">
          {toast}
        </div>
      )}

      <aside className="lg:w-64 bg-white border-r border-slate-200 flex flex-col justify-between shrink-0">
        <div>
          <div className="h-16 px-4 border-b border-slate-100 flex items-center justify-between">
            <Link href="/">
              <NeedoraLogo variant="light" size="sm" />
            </Link>
            <span className="px-2 py-0.5 rounded bg-navy-900 text-white text-[10px] font-bold">
              SERVICE PRO
            </span>
          </div>
          <nav className="p-3 space-y-1">
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                    active ? 'bg-navy-900 text-white' : 'text-navy-800 hover:bg-slate-100'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-brand-400' : 'text-slate-500'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-3 border-t border-slate-100">
          <Link
            href="/profile"
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-navy-900 hover:bg-slate-50"
          >
            <ArrowRightLeft className="w-3.5 h-3.5 text-brand-500" />
            <span>Switch to Customer</span>
          </Link>
        </div>
      </aside>

      <main className="flex-1 p-5 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
        <div className="flex items-center justify-between bg-white rounded-2xl border border-slate-200 p-5">
          <div>
            <div className="text-xs text-slate-500">Service Partner Workspace</div>
            <h1 className="font-display text-xl font-bold text-navy-900">
              {data?.profile?.name || 'Service Partner'}
            </h1>
          </div>
          <StatusBadge status={data?.profile?.status || 'active'} />
        </div>

        {tab === 'overview' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <KpiStatCard label="Total Profile Views" value={stats.profileViews || 0} icon={Eye} tone="navy" />
            <KpiStatCard label="Service Enquiries" value={stats.serviceEnquiries || 0} icon={MessageSquare} tone="sky" />
            <KpiStatCard label="Incoming Requirements" value={stats.incomingRequirements || 0} icon={GitMerge} tone="orange" onClick={() => setTab('requests')} />
            <KpiStatCard label="Successful Matches" value={stats.successfulMatches || 0} icon={CheckCircle2} tone="emerald" />
            <KpiStatCard label="Active Agreements" value={stats.activeAgreements || 0} icon={FileSignature} tone="navy" onClick={() => setTab('agreements')} />
            <KpiStatCard label="Average Customer Rating" value={stats.ratingAverage || '—'} icon={Star} tone="orange" />
          </div>
        )}

        {tab === 'profile' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 text-xs">
            <h2 className="font-display text-base font-bold text-navy-900">
              Service Profile, Skills &amp; Working Hours
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input type="text" placeholder="Practice / Provider Name" value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-200" />
              <input type="text" placeholder="Working Hours" value={profileForm.workingHours} onChange={(e) => setProfileForm({ ...profileForm, workingHours: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-200" />
              <input type="text" placeholder="Skills (comma-separated)" value={profileForm.skillsText} onChange={(e) => setProfileForm({ ...profileForm, skillsText: e.target.value })} className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-200" />
              <select value={profileForm.serviceStatus} onChange={(e) => setProfileForm({ ...profileForm, serviceStatus: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-200 bg-white">
                <option value="active">Available for New Requests</option>
                <option value="busy">Busy / Limited Availability</option>
              </select>
              <textarea rows={3} placeholder="Service Description" value={profileForm.description} onChange={(e) => setProfileForm({ ...profileForm, description: e.target.value })} className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-200" />
            </div>
            <button
              type="button"
              onClick={() =>
                runAction('update_service_profile', undefined, {
                  name: profileForm.name,
                  description: profileForm.description,
                  workingHours: profileForm.workingHours,
                  serviceStatus: profileForm.serviceStatus,
                  skills: profileForm.skillsText.split(',').map((s) => s.trim()).filter(Boolean),
                })
              }
              className="px-5 py-2.5 rounded-xl bg-navy-900 text-white font-semibold cursor-pointer"
            >
              Save Service Profile
            </button>
          </div>
        )}

        {tab === 'locations' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 text-xs">
            <h2 className="font-display text-base font-bold text-navy-900">
              Service Base &amp; Multi-Locality Coverage (Google Maps)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input type="text" placeholder="Base Address" value={locForm.address} onChange={(e) => setLocForm({ ...locForm, address: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-200" />
              <input type="text" placeholder="Accepted Localities (comma-separated)" value={locForm.localitiesText} onChange={(e) => setLocForm({ ...locForm, localitiesText: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-200" />
            </div>
            <GoogleMapsView
              mode="picker"
              heightClass="h-56"
              selectedLocation={locForm}
              onLocationChange={(loc) => setLocForm((prev) => ({ ...prev, ...loc }))}
            />
            <button
              type="button"
              onClick={() =>
                runAction('update_service_location', undefined, {
                  ...locForm,
                  localities: locForm.localitiesText.split(',').map((l) => l.trim()).filter(Boolean),
                })
              }
              className="px-5 py-2.5 rounded-xl bg-navy-900 text-white font-semibold cursor-pointer"
            >
              Update Coverage Locations
            </button>
          </div>
        )}

        {tab === 'requests' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3 text-xs">
            <h2 className="font-display text-base font-bold text-navy-900">
              Matched Customer Service Requests
            </h2>
            {(data?.matches || []).length === 0 ? (
              <div className="py-8 text-center text-slate-500">No matched customer requirements yet.</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {data.matches.map((m: any) => (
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

        {tab === 'reels' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 text-xs">
            <h2 className="font-display text-base font-bold text-navy-900">Upload Service Reel</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input type="text" placeholder="Caption *" value={reelForm.caption} onChange={(e) => setReelForm({ ...reelForm, caption: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-200" />
              <input type="url" placeholder="Video URL *" value={reelForm.videoUrl} onChange={(e) => setReelForm({ ...reelForm, videoUrl: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-200" />
              <button type="button" onClick={() => runAction('upload_service_reel', undefined, reelForm)} className="px-4 py-2 rounded-lg bg-navy-900 text-white font-semibold cursor-pointer">
                Submit Service Reel
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {(data?.reels || []).map((r: any) => (
                <div key={r.id} className="py-2 flex items-center justify-between">
                  <span className="font-semibold">{r.caption}</span>
                  <StatusBadge status={r.publicationStatus} />
                </div>
              ))}
            </div>
          </div>
        )}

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
      </main>
    </div>
  );
}
