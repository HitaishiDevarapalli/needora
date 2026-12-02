'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, Sparkles, Search, MessageCircle, ShoppingBag } from 'lucide-react';

const DoraMascot3D = dynamic(() => import('@/components/three/DoraMascot3D'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center">
      <div className="w-20 h-20 rounded-full bg-sky-200/70 animate-pulse" />
    </div>
  ),
});

const GiftBox3DScene = dynamic(() => import('@/components/three/GiftBox3DScene'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center">
      <div className="w-20 h-20 rounded-2xl bg-orange-200/70 animate-pulse" />
    </div>
  ),
});

const DORA_PROMPTS = [
  { text: 'Find nearby pharmacies', icon: MessageCircle },
  { text: 'Best restaurants?', icon: Search },
  { text: 'Show me shops', icon: ShoppingBag },
];

export default function DoraEventSplitSection() {
  const rowRef = useRef<HTMLDivElement>(null);
  const [giftOpened, setGiftOpened] = useState(false);
  const [sequenceKey, setSequenceKey] = useState(0);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const el = rowRef.current;
    if (!el) return;

    const trigger = ScrollTrigger.create({
      trigger: el,
      start: 'top 82%',
      once: true,
      onEnter: () => {
        setGiftOpened(true);
        setSequenceKey((k) => k + 1);
      },
    });

    return () => trigger.kill();
  }, []);

  const replayGiftAnimation = () => {
    setGiftOpened(false);
    setTimeout(() => {
      setGiftOpened(true);
      setSequenceKey((k) => k + 1);
    }, 220);
  };

  return (
    <section ref={rowRef} className="py-6 sm:py-8 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* LEFT CARD: Meet Dora AI */}
          <div className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#EAF3FF] via-[#F2F7FF] to-[#E2EEFF] border border-sky-200/70 shadow-card p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4 min-h-[215px]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-10 -bottom-10 w-48 h-48 rounded-full bg-sky-300/25 blur-2xl"
            />

            {/* 3D Dora Mascot */}
            <div className="w-36 h-40 sm:w-40 sm:h-44 shrink-0 relative z-10 -my-2">
              <DoraMascot3D />
            </div>

            {/* Headline & Prompt Chips */}
            <div className="flex-1 relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 w-full">
              <div className="space-y-1.5">
                <h3 className="font-display text-xl sm:text-2xl font-bold text-navy-900 leading-tight">
                  Meet <span className="text-sky-600">Dora AI</span>
                </h3>
                <div className="text-xs sm:text-sm font-bold text-navy-900">
                  Your Smart Local Assistant
                </div>
                <p className="text-xs text-slate-600">
                  Ask anything &mdash; in Telugu, Hindi or English!
                </p>

                <Link
                  href="/dora"
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-navy-900 hover:bg-brand-600 text-white text-xs font-semibold shadow-sm transition-colors mt-2"
                >
                  <Sparkles className="w-3.5 h-3.5 text-brand-400" />
                  <span>Try Dora AI</span>
                </Link>
              </div>

              {/* 3 Stacked Floating Prompt Bubbles matching Reference */}
              <div className="flex flex-col gap-2 w-full sm:w-auto shrink-0">
                {DORA_PROMPTS.map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.text}
                      href={`/dora?q=${encodeURIComponent(item.text)}`}
                      style={{ animationDelay: `${idx * 0.4}s` }}
                      className="animate-float-slow glass-badge px-3 py-1.5 rounded-full text-[11px] font-semibold text-navy-900 hover:bg-white hover:scale-105 transition-all inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Icon className="w-3 h-3 text-sky-600 shrink-0" />
                      <span>{item.text}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT CARD: One Event – Get All Access (Interactive 3D Gift Box) */}
          <div className="relative overflow-hidden rounded-[26px] bg-gradient-to-br from-[#FFF7EB] via-[#FFECD8] to-[#FFDDB8] border border-orange-200/70 shadow-card p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4 min-h-[215px]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-10 top-4 w-56 h-56 rounded-full bg-amber-300/30 blur-3xl"
            />

            {/* Interactive 3D Gift Box Stage */}
            <div
              role="button"
              tabIndex={0}
              onClick={replayGiftAnimation}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') replayGiftAnimation();
              }}
              title="Click gift box to replay unboxing animation!"
              aria-label="Interactive 3D gift box — click to unbox local event passes"
              className="w-44 h-44 sm:w-48 sm:h-48 shrink-0 relative z-10 cursor-pointer -my-3 focus:outline-none"
            >
              <GiftBox3DScene opened={giftOpened} sequenceKey={sequenceKey} />
            </div>

            {/* Event Copy & Navy CTA matching Reference */}
            <div className="flex-1 relative z-10 space-y-2.5 text-left">
              <h3 className="font-display text-xl sm:text-2xl font-bold text-navy-900 leading-tight">
                One <span className="text-brand-500">Event</span> &ndash; Get All Access
              </h3>
              <p className="text-xs sm:text-sm text-navy-800/80 leading-relaxed max-w-sm">
                Discover local events, exclusive offers and experiences in one place.
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <Link
                  href="/events"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-navy-900 hover:bg-brand-600 text-white text-xs sm:text-sm font-semibold shadow-md transition-all group"
                >
                  <span>Explore Events</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>

                <button
                  type="button"
                  onClick={replayGiftAnimation}
                  className="px-3 py-1.5 rounded-full bg-white/80 hover:bg-white border border-orange-200 text-[11px] font-semibold text-brand-700 transition-colors cursor-pointer"
                >
                  Unbox &#127873;
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
