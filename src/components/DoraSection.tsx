'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import { Mic, Globe, Zap, Sparkles, ArrowRight, Send } from 'lucide-react';

const DoraMascot3D = dynamic(() => import('@/components/three/DoraMascot3D'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center">
      <div className="w-24 h-24 rounded-full bg-blue-200/70 animate-pulse" />
    </div>
  ),
});

interface DoraSectionProps {
  onOpenVoiceSearch?: () => void;
}

const SAMPLE_QUESTIONS = [
  { text: '"Nearby hospitals"', lang: 'English' },
  { text: '"Best restaurants"', lang: 'English' },
  { text: '"విజయవాడలో AC రిపేర్"', lang: 'తెలుగు' },
  { text: '"नज़दीकी मेडिकल स्टोर"', lang: 'हिंदी' },
];

export default function DoraSection({ onOpenVoiceSearch }: DoraSectionProps) {
  const [quickAsk, setQuickAsk] = useState('');

  const openDoraDrawer = (queryText?: string) => {
    window.dispatchEvent(new CustomEvent('needora_open_dora', { detail: { query: queryText } }));
  };

  const handleAskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    openDoraDrawer(quickAsk.trim());
  };

  return (
    <section id="dora-ai" className="py-8 sm:py-12 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-r from-[#EBF4FF] via-[#F2F7FF] to-[#EEF2FF] border border-blue-200/70 shadow-glass px-6 py-7 sm:px-10 sm:py-9">
          {/* Glowing Ambient AI Orbs */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-12 -bottom-16 w-64 h-64 rounded-full bg-blue-300/30 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-0 top-0 w-72 h-72 rounded-full bg-blue-200/40 blur-3xl"
          />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Left: Friendly 3D Dora Mascot + Animated Voice Wave */}
            <div className="lg:col-span-3 flex flex-col items-center justify-center">
              <div className="w-52 h-52 sm:w-56 sm:h-56 relative">
                <DoraMascot3D />
              </div>

              {/* Animated Floating Voice-Wave Bars */}
              <div className="flex items-center gap-1 -mt-2 px-3 py-1 rounded-full bg-white/80 backdrop-blur-xs border border-blue-100 shadow-xs">
                <span className="text-[10px] font-bold text-blue-600 mr-1">AI Live</span>
                {[10, 18, 12, 22, 14, 19, 9].map((h, i) => (
                  <motion.span
                    key={i}
                    animate={{ scaleY: [0.45, 1.15, 0.45] }}
                    transition={{
                      repeat: Infinity,
                      duration: 1.1,
                      delay: i * 0.12,
                      ease: 'easeInOut',
                    }}
                    style={{ height: `${h}px` }}
                    className="w-1 rounded-full bg-gradient-to-t from-blue-500 to-brand-500 origin-center"
                  />
                ))}
              </div>
            </div>

            {/* Center: Copy + Quick Voice/Text Search + 3 Feature Pills */}
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 border border-blue-200 text-xs font-bold text-navy-900 shadow-2xs">
                <span>Meet</span>
                <span className="text-blue-600">Dora AI</span>
                <Sparkles className="w-3.5 h-3.5 text-brand-500" />
              </div>

              <h2 className="font-display text-2xl sm:text-3xl font-bold text-navy-900 tracking-tight leading-tight">
                Meet Dora &ndash; Your Smart Local Assistant
              </h2>

              <p className="text-xs sm:text-sm text-navy-800/80 leading-relaxed">
                Ask anything &ndash; in <strong>Telugu (తెలుగు)</strong>,{' '}
                <strong>Hindi (हिंदी)</strong>, or <strong>English</strong>. Get instant verified results nearby.
              </p>

              {/* Quick Ask Dora Bar */}
              <form
                onSubmit={handleAskSubmit}
                className="flex items-center bg-white/95 rounded-full p-1.5 border border-blue-200/80 shadow-sm"
              >
                <button
                  type="button"
                  onClick={() => (onOpenVoiceSearch ? onOpenVoiceSearch() : openDoraDrawer())}
                  aria-label="Speak to Dora AI"
                  className="w-8 h-8 rounded-full bg-blue-50 hover:bg-blue-100 text-blue-600 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Mic className="w-4 h-4" />
                </button>
                <input
                  type="text"
                  value={quickAsk}
                  onChange={(e) => setQuickAsk(e.target.value)}
                  placeholder="Ask Dora: Open pharmacy, AC repair, veg thali..."
                  className="flex-1 bg-transparent px-3 text-xs sm:text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none min-w-0"
                />
                <button
                  type="submit"
                  aria-label="Send to Dora"
                  className="w-8 h-8 rounded-full bg-brand-500 hover:bg-brand-600 text-white flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>

              {/* Highlight Chips matching Reference */}
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => (onOpenVoiceSearch ? onOpenVoiceSearch() : openDoraDrawer())}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 border border-slate-200/70 text-[11px] font-semibold text-navy-900 shadow-2xs hover:border-blue-300 cursor-pointer"
                >
                  <Mic className="w-3.5 h-3.5 text-navy-800" />
                  <span>Voice Search</span>
                </button>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 border border-slate-200/70 text-[11px] font-semibold text-navy-900 shadow-2xs">
                  <Globe className="w-3.5 h-3.5 text-blue-600" />
                  <span>Telugu &bull; Hindi &bull; English</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 border border-slate-200/70 text-[11px] font-semibold text-navy-900 shadow-2xs">
                  <Zap className="w-3.5 h-3.5 text-brand-500" />
                  <span>Instant Answers</span>
                </span>
              </div>
            </div>

            {/* Right: Floating Customer Sample Bubbles + Try Dora AI Button */}
            <div className="lg:col-span-4 flex flex-col items-start lg:items-end justify-between gap-3">
              <div className="flex flex-wrap lg:flex-col items-start lg:items-end gap-2.5 w-full">
                {SAMPLE_QUESTIONS.map((item, idx) => (
                  <button
                    key={item.text}
                    type="button"
                    onClick={() => openDoraDrawer(item.text.replace(/"/g, ''))}
                    className={`animate-float-slow glass-badge px-4 py-2 rounded-2xl text-xs font-semibold text-navy-900 hover:bg-white hover:scale-105 transition-all flex items-center gap-2 cursor-pointer ${
                      idx % 2 === 1 ? 'lg:mr-4' : ''
                    }`}
                    style={{ animationDelay: `${idx * 0.45}s` }}
                  >
                    <span>{item.text}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700 font-bold">
                      {item.lang}
                    </span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => openDoraDrawer()}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-navy-900 hover:bg-brand-600 text-white text-xs sm:text-sm font-semibold shadow-lg transition-all mt-1 group cursor-pointer"
              >
                <span>Try Dora AI</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
