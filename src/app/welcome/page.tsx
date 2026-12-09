'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, MapPin, ShieldCheck, Store, Wrench } from 'lucide-react';
import NeedoraLogo from '@/components/NeedoraLogo';

const COPY = {
  en: {
    headline: 'Discover Everything Around You Across Nidamanuru, Vijayawada & Ramavarapadu.',
    sub: 'Connect directly with verified local retailers and skilled service professionals — zero commissions, zero consumer checkout fees.',
    cta: 'Continue with Mobile Number',
    browse: 'Browse Marketplace',
  },
  te: {
    headline: 'నిడమానూరు, విజయవాడ & రామవరపాడు సమీపంలోని ప్రతిదీ కనుగొనండి.',
    sub: 'ధృవీకరించబడిన స్థానిక దుకాణాలు మరియు సేవా నిపుణులతో నేరుగా కనెక్ట్ అవ్వండి — 0% ప్లాట్‌ఫారమ్ కమీషన్.',
    cta: 'మొబైల్ నంబర్‌తో కొనసాగండి',
    browse: 'మార్కెట్‌ప్లేస్ చూడండి',
  },
  hi: {
    headline: 'निडमानुरु, विजयवाड़ा और रामावरपाडु में अपने आस-पास सब कुछ खोजें।',
    sub: 'सत्यापित स्थानीय दुकानों और सेवा विशेषज्ञों से सीधे जुड़ें — शून्य कमीशन, शून्य प्लेटफ़ॉर्म शुल्क।',
    cta: 'मोबाइल नंबर के साथ जारी रखें',
    browse: 'मार्केटप्लेस देखें',
  },
} as const;

export default function WelcomePage() {
  const [lang, setLang] = useState<'en' | 'te' | 'hi'>('en');
  const t = COPY[lang];

  return (
    <main className="min-h-screen bg-slate-50 flex flex-col">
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
        <div className="rounded-3xl border border-slate-200 bg-white p-8 md:p-12 shadow-sm">
          <div className="inline-flex items-center gap-2 rounded-full bg-orange-50 px-3.5 py-1.5 text-xs font-semibold text-brand-700 border border-orange-200">
            <MapPin className="h-3.5 w-3.5" />
            Nidamanuru, Vijayawada &amp; Ramavarapadu Hyperlocal Network
          </div>

          <h1 className="mt-5 text-3xl md:text-5xl font-extrabold tracking-tight text-navy-900 leading-tight">
            {t.headline}
          </h1>
          <p className="mt-4 max-w-2xl text-base md:text-lg text-slate-600">{t.sub}</p>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <Store className="h-6 w-6 text-brand-500" />
              <h3 className="mt-3 font-bold text-navy-900">Hyperlocal Retail Enquiry</h3>
              <p className="mt-1 text-xs text-slate-600">
                Inspect inventory from local Nidamanuru, Vijayawada &amp; Ramavarapadu shops via WhatsApp enquiry and pay directly in-store.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <Wrench className="h-6 w-6 text-navy-900" />
              <h3 className="mt-3 font-bold text-navy-900">₹0 Booking Fee Services</h3>
              <p className="mt-1 text-xs text-slate-600">
                Book verified AC technicians, plumbers &amp; electricians with 2-hour doorstep arrival windows and direct settlement.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <ShieldCheck className="h-6 w-6 text-emerald-600" />
              <h3 className="mt-3 font-bold text-navy-900">Passwordless OTP &amp; TOTP</h3>
              <p className="mt-1 text-xs text-slate-600">
                Secure +91 SMS OTP login for customers and Google Authenticator 2FA protection for verified merchants.
              </p>
            </div>
          </div>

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
