'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';
import { ALLOWED_STATES, validateFullName, type AllowedState } from '@/lib/trValidation';
import { getTrSession, patchTrSession } from '@/lib/trClientStore';
import { useLanguage, type SupportedLang } from '@/context/LanguageContext';

const COUNTRY_CODES = ['+91', '+1', '+44', '+971', '+65'] as const;

function splitPhone(raw?: string | null): { code: string; local: string } {
  const value = (raw || '').replace(/[\s()-]/g, '').trim();
  if (!value) return { code: '+91', local: '' };
  const matchedCode = COUNTRY_CODES.find((c) => value.startsWith(c));
  if (matchedCode) {
    return { code: matchedCode, local: value.slice(matchedCode.length) };
  }
  if (value.startsWith('+')) {
    const m = value.match(/^(\+\d{1,3})(\d+)$/);
    if (m) return { code: m[1], local: m[2] };
  }
  return { code: '+91', local: value.replace(/\D/g, '') };
}

export default function ProfileEditPage() {
  const { lang, setLanguage, t } = useLanguage();
  const [countryCode, setCountryCode] = useState('+91');
  const [mobile, setMobile] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState<AllowedState>('Andhra Pradesh');
  const [prefLang, setPrefLang] = useState<SupportedLang>(lang);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    let active = true;
    const tr = getTrSession();
    if (tr) {
      const parsed = splitPhone(tr.mobile);
      setCountryCode(parsed.code);
      setMobile(parsed.local);
      if (tr.fullName) setFullName(tr.fullName);
      if (tr.state) setStateName(tr.state);
      if (tr.preferredLanguage) setPrefLang(tr.preferredLanguage);
    }

    fetch('/api/auth/profile', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data?.profile) return;
        const p = data.profile;
        const parsed = splitPhone(p.mobile_number);
        setCountryCode(parsed.code);
        setMobile(parsed.local);
        setFullName(p.full_name || '');
        setEmail(p.email || '');
        setCity(p.city || '');
        if (p.state === 'Telangana' || p.state === 'Andhra Pradesh') {
          setStateName(p.state);
        }
        if (p.preferred_language === 'en' || p.preferred_language === 'te' || p.preferred_language === 'hi') {
          setPrefLang(p.preferred_language);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const nameErr = fullName.trim() ? validateFullName(fullName) : 'Full name is required.';
  const cleanLocalDigits = mobile.replace(/\D/g, '');
  const mobileErr =
    cleanLocalDigits.length > 0 && (cleanLocalDigits.length < 7 || cleanLocalDigits.length > 13)
      ? 'Enter a valid mobile number (10 digits for India).'
      : null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (nameErr || mobileErr) return;

    setSaving(true);
    setErrorMsg(null);
    setSavedBanner(false);

    const formattedMobile = cleanLocalDigits ? `${countryCode}${cleanLocalDigits}` : null;

    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          mobile: formattedMobile,
          city: city.trim() || undefined,
          state: stateName,
          preferredLanguage: prefLang,
        }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok && res.status !== 401) {
        setErrorMsg(json?.error || 'Could not save profile.');
        setSaving(false);
        return;
      }

      if (formattedMobile) {
        const localForTr =
          countryCode === '+91' ? cleanLocalDigits : formattedMobile;
        patchTrSession({
          mobile: localForTr,
          fullName: fullName.trim(),
          state: stateName,
          preferredLanguage: prefLang,
          isProfileCompleted: true,
        });
      } else {
        patchTrSession({
          fullName: fullName.trim(),
          state: stateName,
          preferredLanguage: prefLang,
          isProfileCompleted: true,
        });
      }

      setLanguage(prefLang);
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 3000);
    } catch {
      setErrorMsg('Network error while saving profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ProfileSubpageShell title={t('profile.editTitle')} subtitle={t('profile.editSubtitle')}>
      <form onSubmit={handleSave} className="max-w-lg space-y-4">
        <div>
          <label className="block text-xs font-bold uppercase text-slate-500">
            {t('profile.mobile')}
          </label>
          <div className="mt-1 flex gap-2">
            <select
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value)}
              aria-label="Country code"
              className="w-24 rounded-xl border border-slate-300 bg-white px-2.5 py-2.5 text-sm font-semibold text-navy-900 outline-none focus:border-navy-900"
            >
              {COUNTRY_CODES.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
            <input
              type="tel"
              inputMode="numeric"
              value={mobile}
              onChange={(e) => setMobile(e.target.value.replace(/[^\d]/g, '').slice(0, 13))}
              placeholder="Enter 10-digit mobile number"
              className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-navy-900 outline-none focus:border-navy-900"
            />
          </div>
          {mobileErr && (
            <p className="mt-1 flex items-center gap-1 text-xs font-medium text-red-600">
              <AlertCircle className="h-3.5 w-3.5" /> {mobileErr}
            </p>
          )}
        </div>

        {email && (
          <div>
            <label className="block text-xs font-bold uppercase text-slate-500">
              {t('profile.email')}
            </label>
            <input
              readOnly
              value={email}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm font-medium text-slate-600 cursor-not-allowed"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-bold uppercase text-slate-500">
            {t('profile.fullName')}
          </label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder={loading ? 'Loading...' : 'Enter your full name'}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 outline-none focus:border-navy-900"
          />
          {nameErr && !loading && (
            <p className="mt-1 flex items-center gap-1 text-xs font-medium text-red-600">
              <AlertCircle className="h-3.5 w-3.5" /> {nameErr}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-500">
              {t('profile.city')}
            </label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. Vijayawada"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 outline-none focus:border-navy-900"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500">
              {t('profile.state')}
            </label>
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
        </div>

        <div>
          <label className="block text-xs font-bold uppercase text-slate-500">
            {t('profile.language')}
          </label>
          <select
            value={prefLang}
            onChange={(e) => setPrefLang(e.target.value as SupportedLang)}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900"
          >
            <option value="en">English (Default)</option>
            <option value="te">Telugu (తెలుగు)</option>
            <option value="hi">Hindi (हिंदी)</option>
          </select>
        </div>

        {errorMsg && (
          <p className="flex items-center gap-1.5 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-bold text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" /> {errorMsg}
          </p>
        )}

        {savedBanner && (
          <p className="flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-bold text-emerald-700">
            <CheckCircle2 className="h-4 w-4 shrink-0" /> {t('profile.saved')}
          </p>
        )}

        <button
          type="submit"
          disabled={saving || Boolean(nameErr) || Boolean(mobileErr)}
          className="rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-navy-800 disabled:opacity-45 cursor-pointer"
        >
          {saving ? t('profile.saving') : t('profile.save')}
        </button>
      </form>
    </ProfileSubpageShell>
  );
}
