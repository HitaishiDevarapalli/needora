'use client';

import React, { useState } from 'react';
import { Power, PowerOff, CheckCircle2 } from 'lucide-react';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';

export default function DeactivateBusinessPage() {
  const [isActive, setIsActive] = useState(true);

  return (
    <ProfileSubpageShell
      title="Deactivate Business Profile"
      subtitle="Hide your store, products, or service listings from public discovery without deleting your underlying customer account."
    >
      {!isActive && (
        <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs font-bold text-amber-900">
          Your business profile is now deactivated and hidden from search results. Your customer account remains active.
        </div>
      )}

      {isActive && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-bold text-emerald-800">
          <CheckCircle2 className="h-4 w-4" /> Your business listing is currently ACTIVE and visible across Telangana &amp; Andhra Pradesh.
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 p-5">
        <div>
          <h3 className="font-bold text-navy-900">Public Business Visibility</h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Sets <code className="font-mono">retailer_profiles.is_active</code> or{' '}
            <code className="font-mono">service_provider_profiles.is_active</code> (and <code className="font-mono">is_online = false</code>).
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsActive((v) => !v)}
          className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold text-white transition ${
            isActive ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-600 hover:bg-emerald-700'
          }`}
        >
          {isActive ? <PowerOff className="h-4 w-4" /> : <Power className="h-4 w-4" />}
          {isActive ? 'Deactivate Business Profile' : 'Re-Activate Business Profile'}
        </button>
      </div>
    </ProfileSubpageShell>
  );
}
