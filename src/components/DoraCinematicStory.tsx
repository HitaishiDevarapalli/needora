'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  BadgeCheck,
  BellRing,
  CheckCircle2,
  Compass,
  Cpu,
  MapPin,
  Search,
  ShieldAlert,
  Sparkles,
  Star,
} from 'lucide-react';

const DoraCinematicScene = dynamic(() => import('./three/DoraCinematicScene'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-[#062B2A] text-slate-300">
      <div className="flex flex-col items-center gap-3">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#0B7268]/30 border-t-[#1FB592]" />
        <span className="text-xs font-semibold tracking-wider uppercase text-slate-400">
          Initializing Dora AI 3D Engine
        </span>
      </div>
    </div>
  ),
});

interface StorySceneMeta {
  id: string;
  step: string;
  title: string;
  subtitle: string;
  detail: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  progress: number;
  highlightBadge: string;
}

const STORY_SCENES: StorySceneMeta[] = [
  {
    id: 'need',
    step: 'Scene 01',
    title: 'Customer identifies a need',
    subtitle: 'Natural-language query inside Needora',
    detail:
      'A shopper asks for a nearby electrician, fresh groceries, or an urgent repair — no rigid category codes required. Their request transforms into a structured local signal.',
    icon: Search,
    progress: 0.0,
    highlightBadge: 'Query Intent Captured',
  },
  {
    id: 'activate',
    step: 'Scene 02',
    title: 'Dora AI intelligence core activates',
    subtitle: 'Intent parsing & constraint extraction',
    detail:
      'Dora separates product or service requirements, location radius, urgency, budget bounds, and verification rules before touching live store records.',
    icon: Cpu,
    progress: 0.2,
    highlightBadge: 'Reasoning Engine Active',
  },
  {
    id: 'discover',
    step: 'Scene 03',
    title: 'Intelligent 3D location discovery',
    subtitle: 'Geospatial radius scan across local blocks',
    detail:
      'Dora maps active shops, service professionals, and real neighbourhood inventory around the requester — filtering out offline or unserviceable zones.',
    icon: Compass,
    progress: 0.4,
    highlightBadge: 'Geospatial Scan',
  },
  {
    id: 'validate',
    step: 'Scene 04',
    title: 'Business validation & comparison',
    subtitle: 'Transparent price, review & verification check',
    detail:
      'Live prices, verified customer review scores, distance, and merchant verification status are evaluated side by side. Pending or unverified entries are always labeled clearly.',
    icon: BadgeCheck,
    progress: 0.6,
    highlightBadge: 'Fact & Trust Check',
  },
  {
    id: 'recommend',
    step: 'Scene 05',
    title: 'Intelligent recommendation',
    subtitle: 'Ranked shortlist with explainable criteria',
    detail:
      'High-noise listings fade back while the strongest verified matches elevate with clear reasoning — never paid guesswork.',
    icon: Sparkles,
    progress: 0.8,
    highlightBadge: 'Explainable Top Picks',
  },
  {
    id: 'notify',
    step: 'Scene 06',
    title: 'Customer notification & connected flow',
    subtitle: 'Instant alert routed back to the phone',
    detail:
      'Verified options arrive cleanly on the customer’s device so they can compare, message directly, or book with zero middleman markups.',
    icon: BellRing,
    progress: 1.0,
    highlightBadge: 'Instant Delivery',
  },
];

const ILLUSTRATIVE_COMPARISON = [
  {
    name: 'Apex Electric & Hardware',
    distance: '0.8 km',
    price: '₹399 visit',
    rating: '4.9 (142)',
    verified: true,
    match: 'Selected',
  },
  {
    name: 'Nidamanuru Supermart',
    distance: '1.2 km',
    price: '₹449 est.',
    rating: '4.7 (86)',
    verified: true,
    match: 'Verified',
  },
  {
    name: 'Unverified Local Entry',
    distance: '1.5 km',
    price: 'Price unconfirmed',
    rating: 'No verified reviews',
    verified: false,
    match: 'Flagged',
  },
];

export default function DoraCinematicStory({
  onAskDora,
}: {
  onAskDora?: () => void;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(0);
  const manualLockedRef = useRef(false);
  const [activeScene, setActiveScene] = useState(0);
  const [inView, setInView] = useState(false);
  const [canWebGL, setCanWebGL] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onMq = () => setReducedMotion(mq.matches);
    mq.addEventListener?.('change', onMq);

    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      if (!gl) setCanWebGL(false);
    } catch {
      setCanWebGL(false);
    }

    const sec = sectionRef.current;
    let io: IntersectionObserver | null = null;
    if (sec && typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => setInView(Boolean(entries[0]?.isIntersecting)),
        { rootMargin: '200px 0px' }
      );
      io.observe(sec);
    } else {
      setInView(true);
    }

    return () => {
      io?.disconnect();
      mq.removeEventListener?.('change', onMq);
    };
  }, []);

  useEffect(() => {
    const el = triggerRef.current;
    if (!el || reducedMotion) return;

    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();

    mm.add('(min-width: 1024px)', () => {
      const st = ScrollTrigger.create({
        trigger: el,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.75,
        onUpdate: (self) => {
          if (manualLockedRef.current) return;
          progressRef.current = self.progress;
          const nextIdx = Math.min(
            STORY_SCENES.length - 1,
            Math.max(0, Math.round(self.progress * (STORY_SCENES.length - 1)))
          );
          setActiveScene(nextIdx);
        },
      });
      return () => st.kill();
    });

    return () => mm.revert();
  }, [reducedMotion]);

  const jumpToScene = (index: number) => {
    const clamped = Math.max(0, Math.min(STORY_SCENES.length - 1, index));
    manualLockedRef.current = true;
    setActiveScene(clamped);
    gsap.to(progressRef, {
      current: STORY_SCENES[clamped].progress,
      duration: reducedMotion ? 0 : 0.85,
      ease: 'power3.out',
      onComplete: () => {
        manualLockedRef.current = false;
      },
      onInterrupt: () => {
        manualLockedRef.current = false;
      },
    });
  };

  const scene = STORY_SCENES[activeScene];
  const SceneIcon = scene.icon;
  const render3D = canWebGL && !reducedMotion;

  return (
    <section
      ref={sectionRef}
      id="dora-story"
      aria-labelledby="dora-story-heading"
      className="relative bg-[#041F1F] text-[#F5F8F6] border-y border-white/10"
    >
      {/* Indexable Editorial Header */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-16 pb-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#0B7268]/40 bg-[#0B7268]/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-[#E3F1EC]">
              <Sparkles size={13} className="text-[#1FB592]" />
              Dora AI Architecture · Scroll Story
            </span>
            <h2
              id="dora-story-heading"
              className="mt-4 font-display font-bold tracking-tight text-white"
              style={{ fontSize: 'var(--text-section)', lineHeight: 1.08 }}
            >
              From local question to verified answer in seconds.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-slate-300">
            Scroll through the 6 stages below—or click any chapter—to see how Dora AI combines natural-language understanding with verified database records.
          </p>
        </div>

        {/* Interactive Chapter Switcher */}
        <ol
          aria-label="Dora AI workflow scenes"
          className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5"
        >
          {STORY_SCENES.map((item, idx) => {
            const active = idx === activeScene;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => jumpToScene(idx)}
                  aria-current={active ? 'step' : undefined}
                  className={`w-full rounded-2xl border p-3 text-left transition-all duration-200 cursor-pointer ${
                    active
                      ? 'border-[#1FB592] bg-[#0A3B39] shadow-lg shadow-[#1FB592]/10'
                      : 'border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
                    <span className={active ? 'text-[#1FB592]' : 'text-slate-400'}>{item.step}</span>
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        active ? 'bg-[#1FB592]' : 'bg-slate-600'
                      }`}
                    />
                  </div>
                  <div className="mt-1.5 text-xs font-semibold text-[#F5F8F6] line-clamp-1">
                    {item.title}
                  </div>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Scroll-Driven 3D Stage */}
      <div ref={triggerRef} className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-20 lg:min-h-[260vh]">
        <div className="lg:sticky lg:top-20 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* 3D Canvas / Static Fallback */}
          <div className="lg:col-span-7 relative min-h-[360px] sm:min-h-[440px] lg:h-[540px] overflow-hidden rounded-3xl border border-white/10 bg-[#0A3B39] shadow-2xl">
            {render3D && inView ? (
              <DoraCinematicScene progressRef={progressRef} activeScene={activeScene} />
            ) : (
              <div className="flex h-full flex-col justify-between bg-gradient-to-br from-[#041F1F] via-[#0A3B39] to-[#131C2E] p-8 pt-16">
                <div className="flex items-center justify-end">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-300">
                    <MapPin size={14} className="text-[#1FB592]" />
                    Architectural View
                  </span>
                </div>
                <div className="my-auto py-8">
                  <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0B7268]/20 border border-[#0B7268]/40 text-[#E3F1EC] mb-4">
                    <SceneIcon size={26} />
                  </div>
                  <h3 className="text-2xl font-bold text-white">{scene.title}</h3>
                  <p className="mt-2 text-sm text-slate-300 max-w-md">{scene.detail}</p>
                </div>
                <div className="grid grid-cols-3 gap-2 text-[11px] font-medium text-slate-400">
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">Intent Parsing</div>
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">Geospatial Validation</div>
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">Direct Delivery</div>
                </div>
              </div>
            )}

            {/* Top-left Explicit Illustrative Storytelling Label */}
            <div className="pointer-events-none absolute left-4 top-4 flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-white/15 bg-[#062B2A]/85 px-3 py-1 text-[11px] font-semibold text-[#F5F8F6] backdrop-blur-md">
                {scene.step} · {scene.highlightBadge}
              </span>
              <span className="rounded-full border border-[#1FB592]/35 bg-[#062B2A]/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#1FB592] backdrop-blur-md">
                Illustrative Example
              </span>
            </div>

            {/* Bottom Progress Rail */}
            <div className="pointer-events-none absolute inset-x-4 bottom-4 flex items-center gap-3 rounded-2xl border border-white/10 bg-[#062B2A]/85 px-4 py-2.5 backdrop-blur-md">
              <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#0B7268] to-[#1FB592] transition-all duration-300"
                  style={{ width: `${((activeScene + 1) / STORY_SCENES.length) * 100}%` }}
                />
              </div>
              <span className="text-[11px] font-bold tabular-nums text-slate-300">
                0{activeScene + 1} / 0{STORY_SCENES.length}
              </span>
            </div>
          </div>

          {/* Right Narrative & Validation Card (always visible, zero blank exit lag) */}
          <div className="lg:col-span-5 flex flex-col justify-between rounded-3xl border border-white/10 bg-[#0A3B39] p-6 sm:p-8 shadow-2xl">
            <div key={scene.id} className="transition-all duration-200">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#0B7268]/40 bg-[#0B7268]/15 text-[#E3F1EC]">
                  <SceneIcon size={20} />
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-widest text-[#1FB592]">
                    {scene.step}
                  </span>
                  <p className="text-xs font-medium text-slate-400">{scene.subtitle}</p>
                </div>
              </div>

              <h3 className="mt-5 font-display text-2xl font-bold tracking-tight text-white">
                {scene.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                {scene.detail}
              </p>

              {/* Honest Validation Comparison Preview */}
              <div className="mt-6 rounded-2xl border border-white/10 bg-[#041F1F]/85 p-4">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-3">
                  <span>Verification &amp; Ranking Signal</span>
                  <span className="text-[#1FB592]">Illustrative Only</span>
                </div>
                <div className="space-y-2">
                  {ILLUSTRATIVE_COMPARISON.map((row) => (
                    <div
                      key={row.name}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                        row.verified
                          ? row.match === 'Selected' && activeScene >= 4
                            ? 'border-[#1FB592]/60 bg-[#1FB592]/10 text-white'
                            : 'border-white/10 bg-white/[0.03] text-slate-200'
                          : 'border-amber-500/30 bg-amber-500/5 text-slate-400'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 font-semibold truncate">
                          {row.verified ? (
                            <CheckCircle2 size={13} className="text-[#1FB592] shrink-0" />
                          ) : (
                            <ShieldAlert size={13} className="text-amber-400 shrink-0" />
                          )}
                          <span className="truncate">{row.name}</span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-[10px] text-slate-400">
                          <span>{row.distance}</span>
                          <span>·</span>
                          <span>{row.price}</span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="inline-flex items-center gap-1 text-[10px] font-semibold">
                          <Star size={10} className={row.verified ? 'text-[#1FB592] fill-[#1FB592]' : 'text-slate-500'} />
                          <span>{row.rating}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-[11px] leading-snug text-slate-400">
                  Needora strictly distinguishes unverified businesses and pending rates from verified partner data. Live queries read directly from the directory backend.
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={activeScene === 0}
                  onClick={() => jumpToScene(activeScene - 1)}
                  className="rounded-full border border-white/15 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-40 cursor-pointer transition-colors"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={activeScene === STORY_SCENES.length - 1}
                  onClick={() => jumpToScene(activeScene + 1)}
                  className="rounded-full border border-white/15 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-40 cursor-pointer transition-colors"
                >
                  Next scene
                </button>
              </div>
              <div className="flex items-center gap-2">
                {onAskDora && (
                  <button
                    type="button"
                    onClick={onAskDora}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#0B7268] px-4 py-2 text-xs font-bold text-white hover:bg-[#095A54] cursor-pointer transition-colors"
                  >
                    Ask live Dora AI <Sparkles size={13} />
                  </button>
                )}
                <Link
                  href="/search"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#1FB592]/45 bg-[#1FB592]/15 px-4 py-2 text-xs font-bold text-[#99F6E4] hover:bg-[#1FB592]/25 transition-colors"
                >
                  Live Search <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
