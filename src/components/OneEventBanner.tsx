'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Calendar, Star, ArrowRight, Sparkles } from 'lucide-react';

const GiftBox3DScene = dynamic(() => import('@/components/three/GiftBox3DScene'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center">
      <div className="w-20 h-20 rounded-2xl bg-brand-200/70 animate-pulse" />
    </div>
  ),
});

export default function OneEventBanner() {
  const bannerRef = useRef<HTMLDivElement>(null);
  const [giftOpened, setGiftOpened] = useState(false);
  const [sequenceKey, setSequenceKey] = useState(0);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const el = bannerRef.current;
    if (!el) return;

    const trigger = ScrollTrigger.create({
      trigger: el,
      start: 'top 78%',
      once: true,
      onEnter: () => {
        setGiftOpened(true);
        setSequenceKey((k) => k + 1);
      },
    });

    return () => {
      trigger.kill();
    };
  }, []);

  const replayGiftAnimation = () => {
    setGiftOpened(false);
    setTimeout(() => {
      setGiftOpened(true);
      setSequenceKey((k) => k + 1);
    }, 260);
  };

  return (
    <section className="py-6 sm:py-10 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          ref={bannerRef}
          className="relative overflow-hidden rounded-[28px] bg-gradient-to-r from-[#FFF5EB] via-[#FFECE0] to-[#FFD8BA]/75 border border-orange-200/60 shadow-glass px-6 py-8 sm:px-10 sm:py-9"
        >
          {/* Ambient warm glow circles matching Reference */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 right-16 w-72 h-72 rounded-full bg-amber-300/30 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-12 w-64 h-64 rounded-full bg-orange-300/20 blur-3xl"
          />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Left Calendar Badge + Headline + Subtitle + CTA */}
            <div className="lg:col-span-6 flex flex-col sm:flex-row items-start gap-5">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/90 border border-orange-200/80 shadow-sm flex flex-col items-center justify-center shrink-0">
                <Calendar className="w-8 h-8 text-brand-500" />
                <span className="text-[9px] font-bold uppercase tracking-wider text-navy-800 mt-1">
                  All Access
                </span>
              </div>

              <div className="space-y-3">
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-navy-900 tracking-tight leading-tight">
                  One Event &ndash; Get{' '}
                  <span className="text-brand-500">All Access</span>
                </h2>
                <p className="text-xs sm:text-sm text-navy-800/80 max-w-md leading-relaxed">
                  Discover local events, exclusive offers, shops and experiences in one place.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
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
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/80 hover:bg-white border border-orange-200 text-xs font-semibold text-brand-700 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-brand-500" />
                    <span>Click Gift Box to Unbox</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Right-Center Interactive 3D Gift Box + Tilted Local Event Pass Ticket */}
            <div className="lg:col-span-6 flex items-center justify-center lg:justify-end gap-3 relative min-h-[210px] sm:min-h-[230px]">
              {/* Interactive 3D Gift Box Stage */}
              <div
                role="button"
                tabIndex={0}
                onClick={replayGiftAnimation}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') replayGiftAnimation();
                }}
                aria-label="Interactive 3D Needora gift box — click to open and reveal local event offers"
                className="w-60 h-56 sm:w-72 sm:h-60 cursor-pointer select-none focus:outline-none"
                title="Click to replay 3D gift unboxing!"
              >
                <GiftBox3DScene opened={giftOpened} sequenceKey={sequenceKey} />
              </div>

              {/* Tilted All Access Ticket matching Reference */}
              <Link
                href="/events"
                className="hidden sm:flex flex-col items-start justify-center bg-white/95 backdrop-blur-sm border border-orange-200/80 shadow-glass rounded-2xl px-4 py-3 -rotate-6 hover:rotate-0 transition-transform duration-300 shrink-0"
              >
                <span className="text-[11px] font-bold text-navy-900 tracking-tight">
                  Local Event
                </span>
                <span className="inline-flex items-center gap-1 text-sm font-extrabold text-brand-500 mt-0.5">
                  <Star className="w-3.5 h-3.5 fill-brand-500" />
                  <span>All Access</span>
                </span>
                <span className="text-[10px] text-slate-500 mt-0.5">Tap to unlock passes &rarr;</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
