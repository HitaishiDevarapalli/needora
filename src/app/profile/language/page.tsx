'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';
import { getTrSession, patchTrSession } from '@/lib/trClientStore';
import { useLanguage, type SupportedLang } from '@/context/LanguageContext';

const LANGS: Array<{ code: SupportedLang; label: string; native: string }> = [
  { code: 'en', label: 'English', native: 'English (Default)' },
  { code: 'te', label: 'Telugu', native: 'తెలుగు (Telangana & Andhra Pradesh)' },
  { code: 'hi', label: 'Hindi', native: 'हिंदी' },
];

export default function ProfileLanguagePage() {
  const { lang, setLanguage, t } = useLanguage();
  const [selected, setSelected] = useState<SupportedLang>(lang);
  const [saved, setSaved] = useState(false);
  const [savingCode, setSavingCode] = useState<SupportedLang | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setSelected(lang);
  }, [lang]);

  useEffect(() => {
    const s = getTrSession();
    if (s?.preferredLanguage) {
      setSelected(s.preferredLanguage);
    }
  }, []);

  const choose = async (code: SupportedLang) => {
    setSelected(code);
    setLanguage(code);
    patchTrSession({ preferredLanguage: code });
    setSavingCode(code);
    setErrorMsg(null);
    setSaved(false);

    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preferredLanguage: code }),
      });
      if (!res.ok && res.status !== 401) {
        const json = await res.json().catch(() => ({}));
        setErrorMsg(json?.error || 'Could not save language preference.');
      } else {
        setSaved(true);
        setTimeout(() => setSaved(false), 2500);
      }
    } catch {
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } finally {
      setSavingCode(null);
    }
  };

  return (
    <ProfileSubpageShell title={t('lang.title')} subtitle={t('lang.subtitle')}>
      <div className="space-y-3 max-w-md">
        {LANGS.map((l) => (
          <button
            key={l.code}
            type="button"
            disabled={savingCode !== null}
            onClick={() => void choose(l.code)}
            className={`w-full flex items-center justify-between rounded-xl border p-4 text-left transition cursor-pointer ${
              selected === l.code
                ? 'border-navy-900 bg-navy-900 text-white'
                : 'border-slate-200 bg-white text-navy-900 hover:bg-slate-50'
            }`}
          >
            <div>
              <p className="font-bold">{l.label}</p>
              <p className={`text-xs ${selected === l.code ? 'text-slate-200' : 'text-slate-500'}`}>
                {l.native}
              </p>
            </div>
            {selected === l.code && <CheckCircle2 className="h-5 w-5 text-brand-400" />}
          </button>
        ))}

        {errorMsg && (
          <p className="flex items-center gap-1 text-xs font-bold text-red-600 pt-1">
            <AlertCircle className="h-4 w-4" /> {errorMsg}
          </p>
        )}

        {saved && (
          <p className="text-xs font-bold text-emerald-700 pt-1">{t('lang.saved')}</p>
        )}
      </div>
    </ProfileSubpageShell>
  );
}
