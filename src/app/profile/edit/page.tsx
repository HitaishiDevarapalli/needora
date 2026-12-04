'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';
import { ALLOWED_STATES, validateFullName, type AllowedState } from '@/lib/trValidation';
import { getTrSession, patchTrSession } from '@/lib/trClientStore';

export default function ProfileEditPage() {
  const [mobile, setMobile] = useState('9848011223');
  const [fullName, setFullName] = useState('Suresh Babu');
  const [stateName, setStateName] = useState<AllowedState>('Andhra Pradesh');
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    const s = getTrSession();
    if (s) {
      setMobile(s.mobile);
      if (s.fullName) setFullName(s.fullName);
      setStateName(s.state);
    }
  }, []);

  const err = validateFullName(fullName);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (err) return;
    patchTrSession({ fullName: fullName.trim(), state: stateName, isProfileCompleted: true });
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 3000);
  };

  return (
    <ProfileSubpageShell
      title="Edit Profile"
      subtitle="Update your customer display identity and primary Telangana / Andhra Pradesh state. Mobile number is verified read-only."
    >
      <form onSubmit={handleSave} className="max-w-lg space-y-4">
        <div>
          <label className="block text-xs font-bold uppercase text-slate-500">
            Mobile Number (Read-Only)
          </label>
          <input
            readOnly
            value={`+91 ${mobile}`}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm font-semibold text-slate-600 cursor-not-allowed"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase text-slate-500">Full Name</label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 outline-none focus:border-navy-900"
          />
          {err && (
            <p className="mt-1 flex items-center gap-1 text-xs font-medium text-red-600">
              <AlertCircle className="h-3.5 w-3.5" /> {err}
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold uppercase text-slate-500">State</label>
          <select
            value={stateName}
            onChange={(e) => setStateName(e.target.value as AllowedState)}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900"
          >
            {ALLOWED_STATES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        {savedBanner && (
          <p className="flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-bold text-emerald-700">
            <CheckCircle2 className="h-4 w-4" /> Profile details saved cleanly.
          </p>
        )}

        <button
          type="submit"
          disabled={Boolean(err)}
          className="rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-navy-800 disabled:opacity-45"
        >
          Save Changes
        </button>
      </form>
    </ProfileSubpageShell>
  );
}
