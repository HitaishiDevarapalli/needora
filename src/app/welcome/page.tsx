'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import NeedoraLogo from '@/components/NeedoraLogo';

const COPY = {
  en: {
    headline: 'Find shops and services in Nidamanuru, Vijayawada and Ramavarapadu',
    sub: 'Contact local shops and service providers directly.',
    cta: 'Sign in',
    browse: 'Browse Needora',
  },
  te: {
    headline: 'నిడమానూరు, విజయవాడ & రామవరపాడు సమీపంలోని ప్రతిదీ కనుగొనండి.',
    sub: 'ధృవీకరించబడిన స్థానిక దుకాణాలు మరియు సేవా నిపుణులతో నేరుగా కనెక్ట్ అవ్వండి.',
    cta: 'సైన్ ఇన్ చేయండి',
    browse: 'మార్కెట్‌ప్లేస్ చూడండి',
  },
  hi: {
    headline: 'निडमानुरु, विजयवाड़ा और रामावरपाडु में अपने आस-पास सब कुछ खोजें।',
    sub: 'सत्यापित स्थानीय दुकानों और सेवा विशेषज्ञों से सीधे जुड़ें।',
    cta: 'साइन इन करें',
    browse: 'मार्केटप्लेस देखें',
  },
} as const;

export default function WelcomePage() {
  const [lang, setLang] = useState<'en' | 'te' | 'hi'>('en');
  const t = COPY[lang];

  return (
    <main className="min-h-screen bg-white flex flex-col">
      <header className="border-b border-slate-200 bg-white px-6 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Link href="/">
            <NeedoraLogo />
          </Link>
          <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-semibold">
            {(['en', 'te', 'hi'] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                className={`rounded-lg px-3 py-1.5 transition ${
                  lang === code ? 'bg-navy-900 text-white' : 'text-slate-600 hover:bg-white'
                }`}
              >
                {code === 'en' ? 'English' : code === 'te' ? 'తెలుగు' : 'हिंदी'}
              </button>
            ))}
          </div>
        </div>
      </header>

      <section className="mx-auto flex max-w-5xl flex-1 flex-col justify-center px-6 py-16">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-navy-900 leading-tight">
            {t.headline}
          </h1>
          <p className="mt-4 max-w-2xl text-base md:text-lg text-slate-600">{t.sub}</p>

          <div className="mt-10 flex flex-wrap items-center gap-4">
            <Link
              href="/auth/login"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-6 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-brand-600 transition"
            >
              <span>{t.cta}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/customer/home"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-navy-900 hover:bg-slate-50 transition"
            >
              {t.browse}
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
