'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';
import { getTrSession, patchTrSession } from '@/lib/trClientStore';

const LANGS = [
  { code: 'en' as const, label: 'English', native: 'English (Default)' },
  { code: 'te' as const, label: 'Telugu', native: 'తెలుగు (Telangana & Andhra Pradesh)' },
  { code: 'hi' as const, label: 'Hindi', native: 'हिंदी' },
];

export default function ProfileLanguagePage() {
  const [selected, setSelected] = useState<'en' | 'te' | 'hi'>('en');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const s = getTrSession();
    if (s?.preferredLanguage) setSelected(s.preferredLanguage);
  }, []);

  const choose = (code: 'en' | 'te' | 'hi') => {
    setSelected(code);
    patchTrSession({ preferredLanguage: code });
    localStorage.setItem('needora_lang_v35', code);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <ProfileSubpageShell
      title="Choose Language"
      subtitle="Applies immediately across Needora website discovery and Dora AI voice recognition (customers.preferred_language)."
    >
      <div className="space-y-3 max-w-md">
        {LANGS.map((l) => (
          <button
            key={l.code}
            type="button"
            onClick={() => choose(l.code)}
            className={`w-full flex items-center justify-between rounded-xl border p-4 text-left transition ${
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
        {saved && (
          <p className="text-xs font-bold text-emerald-700 pt-1">
            Language preference saved cleanly.
          </p>
        )}
      </div>
    </ProfileSubpageShell>
  );
}
