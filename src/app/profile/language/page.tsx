'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';
import { patchTrSession } from '@/lib/trClientStore';
import { useLanguage, type SupportedLang } from '@/context/LanguageContext';

const LANGS = [
  { code: 'en' as const, label: 'English', native: 'English (Default)' },
  { code: 'te' as const, label: 'Telugu', native: 'తెలుగు (Andhra Pradesh Neighbourhoods)' },
  { code: 'hi' as const, label: 'Hindi', native: 'हिंदी' },
];

export default function ProfileLanguagePage() {
  const { lang, setLanguage, t } = useLanguage();
  const [selected, setSelected] = useState<SupportedLang>(lang);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setSelected(lang);
  }, [lang]);

  useEffect(() => {
    fetch('/api/auth/profile', { cache: 'no-store' })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Unable to load language preference.');
        const dbLang = (data.profile?.preferred_language || 'en') as SupportedLang;
        setSelected(dbLang);
        setLanguage(dbLang);
      })
      .catch(() => {
        // Keep current client language state if offline
      });
  }, [setLanguage]);

  const choose = async (code: SupportedLang) => {
    // Apply immediately across entire website UI via LanguageContext
    setSelected(code);
    setLanguage(code);
    patchTrSession({ preferredLanguage: code });

    try {
      const response = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preferredLanguage: code }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to save language preference.');
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save language preference.');
    }
  };

  return (
    <ProfileSubpageShell
      error={error}
      title={t('lang.title', 'Choose Language')}
      subtitle={t('lang.subtitle', 'Save your preferred language for Needora.')}
    >
      <div className="space-y-3 max-w-md">
        {LANGS.map((l) => (
          <button
            key={l.code}
            type="button"
            onClick={() => void choose(l.code)}
            className={`w-full flex items-center justify-between rounded-xl border p-4 text-left transition cursor-pointer ${
              selected === l.code
                ? 'border-[#183f36] bg-[#183f36] text-white'
                : 'border-[#e5e7df] bg-white text-[#182b2a] hover:bg-[#f5f4ec]'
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
        {saved && (
          <p className="text-xs font-bold text-emerald-700 pt-1">
            {t('lang.saved', 'Language preference saved cleanly.')}
          </p>
        )}
      </div>
    </ProfileSubpageShell>
  );
}
