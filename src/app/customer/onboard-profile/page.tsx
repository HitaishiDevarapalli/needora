'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { MapPin, User, CheckCircle2, AlertCircle } from 'lucide-react';
import NeedoraLogo from '@/components/NeedoraLogo';
import { ALLOWED_STATES, validateFullName, mapPostgresError, type AllowedState } from '@/lib/trValidation';
import { getTrSession, patchTrSession, setTrSession } from '@/lib/trClientStore';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';

export default function CustomerOnboardProfilePage() {
  const router = useRouter();
  const [mobile, setMobile] = useState('9848011223');
  const [userId, setUserId] = useState('');
  const [fullName, setFullName] = useState('');
  const [stateName, setStateName] = useState<AllowedState>('Andhra Pradesh');
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const s = getTrSession();
    if (s) {
      setMobile(s.mobile);
      setUserId(s.id);
      if (s.fullName) setFullName(s.fullName);
      setStateName(s.state);
    }
  }, []);

  const nameErr = validateFullName(fullName);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setError(null);
    if (nameErr) return;

    const cleanName = fullName.trim();
    setSaving(true);
    try {
      const supabase = getSupabaseBrowserClient();
      if (supabase && userId) {
        const { error: dbErr } = await supabase.from('customers').upsert({
          id: userId,
          mobile_number: `+91${mobile}`,
          full_name: cleanName,
          state: stateName,
          is_profile_completed: true,
        });
        if (dbErr) {
          setError(mapPostgresError(dbErr.code, 'Unable to save profile. Please try again.'));
          setSaving(false);
          return;
        }
      }

      const updated = patchTrSession({
        fullName: cleanName,
        state: stateName,
        isProfileCompleted: true,
      });
      if (!updated) {
        setTrSession({
          id: userId || `cust-${mobile}`,
          mobile,
          fullName: cleanName,
          state: stateName,
          preferredLanguage: 'en',
          isProfileCompleted: true,
          isActive: true,
          isDeleted: false,
          merchantRole: 'none',
          merchantStatus: 'none',
          mfaEnabled: false,
          mfaVerified: false,
        });
      }
      router.push('/customer/home');
    } catch {
      setError('Unable to save profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-900/40 backdrop-blur-sm flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-2xl">
        <NeedoraLogo />
        <h1 className="mt-5 text-2xl font-extrabold text-navy-900">Complete Your Profile</h1>
        <p className="mt-1 text-sm text-slate-600">
          One quick step before discovering hyperlocal shops and services. Email is optional and not required.
        </p>

        <form onSubmit={handleSave} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
              Verified Mobile Number
            </label>
            <input
              type="text"
              readOnly
              value={`+91 ${mobile}`}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm font-semibold text-slate-600 cursor-not-allowed"
            />
          </div>

          <div>
            <label htmlFor="fullName" className="block text-xs font-bold uppercase tracking-wider text-slate-500">
              Full Name (Alphabets Only)
            </label>
            <div className="mt-1.5 flex items-center rounded-xl border border-slate-300 px-3.5 py-2.5 focus-within:border-navy-900">
              <User className="mr-2.5 h-4 w-4 text-brand-500" />
              <input
                id="fullName"
                type="text"
                maxLength={60}
                value={fullName}
                onChange={(e) => {
                  setTouched(true);
                  setFullName(e.target.value);
                }}
                placeholder="Suresh Babu"
                className="w-full text-sm font-medium text-navy-900 outline-none"
              />
            </div>
            {touched && nameErr && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                <AlertCircle className="h-3.5 w-3.5" />
                {nameErr}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
              Operating State (Strict Boundary)
            </label>
            <div className="mt-1.5 grid grid-cols-2 gap-2.5">
              {ALLOWED_STATES.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStateName(st)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                    stateName === st
                      ? 'border-navy-900 bg-navy-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <MapPin className="h-3.5 w-3.5" />
                  {st}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving || Boolean(nameErr)}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-brand-500 px-5 py-3 text-sm font-bold text-white hover:bg-brand-600 disabled:opacity-45 transition"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>{saving ? 'Saving Profile…' : 'Enter Needora Marketplace'}</span>
          </button>
        </form>
      </div>
    </main>
  );
}
