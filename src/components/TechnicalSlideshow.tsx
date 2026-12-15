'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  Compass,
  GitBranch,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  Search,
  Smartphone,
  Sparkles,
  Star,
  ThumbsUp,
  Volume2,
  VolumeX,
} from 'lucide-react';
import styles from './TechnicalSlideshow.module.css';

const SCENES = [
  {
    id: 'search',
    label: 'The need',
    chapter: 'A QUESTION WORTH ASKING',
    title: 'A local need.\nOne clear search.',
    description:
      'A simple “AC repair” search is the beginning of a more considered local discovery experience.',
    detail: '01 / SEARCH INTENT',
    duration: 8,
    signals: ['Natural-language search', 'Your neighbourhood', 'One starting point'],
  },
  {
    id: 'activation',
    label: 'Activation',
    chapter: 'FROM INTENT TO EXPLORATION',
    title: 'A small pin.\nA bigger possibility.',
    description:
      'The Needora location pin steps into the scene as a visual guide, bringing the search and its local context together.',
    detail: '02 / LOCAL CONTEXT',
    duration: 9,
    signals: ['Understand the request', 'Locate the area', 'Explore nearby options'],
  },
  {
    id: 'paths',
    label: 'Two paths',
    chapter: 'MORE THAN ONE WAY TO FIND IT',
    title: 'Two paths.\nA wider perspective.',
    description:
      'Follow two illustrative routes: affordable local services and premium providers. Explore the trade-offs before choosing.',
    detail: '03 / PARALLEL DISCOVERY',
    duration: 15,
    signals: ['Affordable services', 'Premium providers', 'A clearer comparison'],
  },
  {
    id: 'feedback',
    label: 'The signals',
    chapter: 'LOOK BEYOND THE PRICE',
    title: 'Every signal\ntells a story.',
    description:
      'Price is only one part of the picture. Customer feedback, distance and availability all deserve a closer look.',
    detail: '04 / DECISION SIGNALS',
    duration: 11,
    signals: ['Customer feedback', 'Price and distance', 'Availability'],
  },
  {
    id: 'selection',
    label: 'The connection',
    chapter: 'FROM POSSIBILITIES TO A PLACE',
    title: 'A better fit.\nRight around you.',
    description:
      'The journey focuses on a local service, with a precise location pin keeping the next step easy to understand.',
    detail: '05 / A LOCAL CONNECTION',
    duration: 11,
    signals: ['A considered choice', 'A clear location', 'Ready to explore'],
  },
  {
    id: 'notification',
    label: 'The handoff',
    chapter: 'BACK IN YOUR HANDS',
    title: 'Less searching.\nMore getting on.',
    description:
      'Return to the phone and discover how a local result can become your next conversation, enquiry or service booking.',
    detail: '06 / YOUR NEXT STEP',
    duration: 11,
    signals: ['Explore the profile', 'Check current details', 'Connect directly'],
  },
  {
    id: 'brand',
    label: 'Needora',
    chapter: 'YOUR LOCAL WORLD, CONNECTED',
    title: 'Your local needs.\nIntelligently connected.',
    description:
      'Discover shops, products and service providers around you. Explore real Needora listings when you are ready.',
    detail: '07 / NEEDORA',
    duration: 10,
    signals: ['AI-powered local discovery', 'Smarter decisions', 'Better connections'],
  },
] as const;

const STEP_ICONS = [Search, Sparkles, GitBranch, Star, MapPin, Smartphone, Compass];

const TechnicalSlideshowScene = dynamic(() => import('./TechnicalSlideshowScene'), {
  ssr: false,
  loading: () => (
    <div className={styles.sceneLoading}>
      <span />
      <span />
      <span />
    </div>
  ),
});

export default function TechnicalSlideshow({ immersive = false }: { immersive?: boolean }) {
  const [stage, setStage] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [inView, setInView] = useState(false);
  const [sceneMounted, setSceneMounted] = useState(false);
  const [typedQuery, setTypedQuery] = useState('');
  const [soundError, setSoundError] = useState('');

  const reducedMotion = Boolean(useReducedMotion());
  const sectionRef = useRef<HTMLElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number } | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const headingId = useId();
  const current = SCENES[stage];

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof window === 'undefined' || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        if (entry.isIntersecting) setSceneMounted(true);
      },
      { rootMargin: '120px', threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (stage !== 0 || reducedMotion) return;
    let count = 0;
    const timer = window.setInterval(() => {
      count += 1;
      setTypedQuery('AC Repair'.slice(0, count));
      if (count >= 9) window.clearInterval(timer);
    }, 115);
    return () => window.clearInterval(timer);
  }, [stage, reducedMotion]);

  useEffect(() => {
    if (!playing || !inView) return;
    const timer = window.setTimeout(() => {
      if (stage === SCENES.length - 1) {
        setPlaying(false);
      } else {
        setStage((prev) => prev + 1);
      }
    }, current.duration * 1000);
    return () => window.clearTimeout(timer);
  }, [playing, inView, stage, current.duration]);

  useEffect(() => {
    return () => {
      audioCtxRef.current?.close();
    };
  }, []);

  const playChime = useCallback(() => {
    const ctx = audioCtxRef.current;
    if (!ctx || !soundEnabled) return;
    try {
      void ctx.resume();
      const gain = ctx.createGain();
      const osc = ctx.createOscillator();
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.035, ctx.currentTime + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.38);
      osc.type = 'sine';
      osc.frequency.value = 392;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
    } catch {
      setSoundError('Sound is unavailable on this device.');
    }
  }, [soundEnabled]);

  const goToStage = useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(SCENES.length - 1, Number.isFinite(next) ? Math.trunc(next) : 0));
      if (clamped === stage) return;
      setPlaying(false);
      setStage(clamped);
      if (clamped === 0) setTypedQuery('');
      setSceneMounted(true);
      playChime();
    },
    [stage, playChime]
  );

  return (
    <section
      ref={sectionRef}
      id="needora-technology"
      className={`${styles.section} ${immersive ? styles.immersive : ''}`}
      aria-labelledby={headingId}
      onKeyDown={(event) => {
        const tag = (event.target as HTMLElement | null)?.tagName;
        if ((tag && ['INPUT', 'SELECT', 'TEXTAREA'].includes(tag)) || event.altKey || event.metaKey || event.ctrlKey) {
          return;
        }
        if (event.key === 'ArrowRight') {
          event.preventDefault();
          goToStage(stage + 1);
        } else if (event.key === 'ArrowLeft') {
          event.preventDefault();
          goToStage(stage - 1);
        } else if (event.key === 'Home') {
          event.preventDefault();
          goToStage(0);
        } else if (event.key === 'End') {
          event.preventDefault();
          goToStage(6);
        }
      }}
    >
      <div className={styles.introduction}>
        <div>
          <span className={styles.eyebrow}>THE INTELLIGENCE OF LOCAL</span>
          <h2 id={headingId}>A little closer. By design.</h2>
        </div>
        <p>
          A seven-scene, interactive journey.
          <br />
          Click through. Discover the thinking.
        </p>
      </div>

      <div className={styles.experience} data-scene={current.id} data-stage={stage + 1}>
        <div className={styles.topline}>
          <span>
            <MapPin size={18} strokeWidth={1.7} />
            <strong>NEEDORA</strong>
            <i /> UNDER THE SURFACE
          </span>
          <span className={styles.walkthroughLabel}>
            <span /> INTERACTIVE WALKTHROUGH
          </span>
        </div>

        <div
          className={styles.stage}
          onPointerDown={(event) => {
            if ((event.target as HTMLElement).closest('button,a,input')) return;
            pointerRef.current = { x: event.clientX, y: event.clientY };
          }}
          onPointerUp={(event) => {
            const start = pointerRef.current;
            pointerRef.current = null;
            if (start && Math.abs(event.clientX - start.x) > 65 && Math.abs(event.clientY - start.y) < 45) {
              goToStage(stage + (event.clientX < start.x ? 1 : -1));
            }
          }}
          onPointerCancel={() => {
            pointerRef.current = null;
          }}
        >
          <div className={styles.scene} aria-hidden="true">
            {sceneMounted ? (
              <TechnicalSlideshowScene
                stage={stage}
                active={inView}
                reducedMotion={reducedMotion}
                query={reducedMotion ? 'AC Repair' : typedQuery}
              />
            ) : (
              <div className={styles.sceneLoading}>
                <span />
                <span />
                <span />
              </div>
            )}
            <div className={styles.grain} />
            <div className={styles.sceneCode}>
              <span>NEEDORA / LOCAL DISCOVERY</span>
              <strong>{current.detail}</strong>
            </div>

            {stage === 1 && (
              <motion.div
                className={styles.scanning}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.6 }}
              >
                <span className={styles.signalDot} />
                <span>
                  NEEDORA AI ACTIVATED
                  <small>Exploring local possibilities</small>
                </span>
              </motion.div>
            )}

            {stage === 2 && (
              <div className={styles.pathLabels}>
                <div>
                  <i />
                  <span>PATH 01</span>
                  <strong>Affordable</strong>
                  <small>Local services · Value in focus</small>
                </div>
                <div>
                  <i />
                  <span>PATH 02</span>
                  <strong>Premium</strong>
                  <small>Specialist services · More options</small>
                </div>
              </div>
            )}

            {stage === 3 && (
              <div className={styles.feedbackCards}>
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: reducedMotion ? 0 : 0.5 }}
                >
                  <span>
                    <ThumbsUp size={15} /> POSITIVE SIGNALS
                  </span>
                  <strong>Good experiences matter.</strong>
                  <p>
                    Professional service
                    <br />
                    Reasonable pricing
                    <br />
                    Customer satisfaction
                  </p>
                  <div className={styles.stars}>
                    {[0, 1, 2, 3, 4].map((idx) => (
                      <Star key={idx} size={12} />
                    ))}
                  </div>
                </motion.div>
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: reducedMotion ? 0 : 0.5, delay: reducedMotion ? 0 : 0.1 }}
                >
                  <span>CONCERNS TO CONSIDER</span>
                  <strong>Look at the whole picture.</strong>
                  <p>
                    Delays or complaints
                    <br />
                    Higher service charges
                    <br />
                    Inconsistent experiences
                  </p>
                </motion.div>
              </div>
            )}

            {stage === 4 && (
              <motion.div
                className={styles.selected}
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: reducedMotion ? 0 : 0.6 }}
              >
                <MapPin size={19} />
                <div>
                  <span>A LOCAL CONNECTION</span>
                  <strong>AC repair service</strong>
                  <small>A considered fit. A clear location.</small>
                </div>
                <Check size={17} />
              </motion.div>
            )}

            {stage === 6 && (
              <motion.div
                className={styles.brandReveal}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.8 }}
              >
                <strong>NEEDORA</strong>
                <span>A little more local.</span>
              </motion.div>
            )}
          </div>

          <div className={styles.copy}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={current.id}
                initial={{ opacity: 0, y: 12, filter: reducedMotion ? 'none' : 'blur(5px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: reducedMotion ? 0 : -9, filter: reducedMotion ? 'none' : 'blur(4px)' }}
                transition={{ duration: reducedMotion ? 0 : 0.26, ease: [0.22, 1, 0.36, 1] }}
              >
                <span className={styles.chapter}>
                  <span>{String(stage + 1).padStart(2, '0')}</span>
                  {current.chapter}
                </span>
                <h3>
                  {current.title.split('\n').map((line, idx) => (
                    <span key={line}>{idx === 1 ? <em>{line}</em> : line}</span>
                  ))}
                </h3>
                <p>{current.description}</p>
                <ul>
                  {current.signals.map((signal) => (
                    <li key={signal}>
                      <span />
                      {signal}
                    </li>
                  ))}
                </ul>
                {stage === 6 && (
                  <Link href="/search?q=AC%20repair" className={styles.liveLink}>
                    Explore real local services <ArrowUpRight size={17} />
                  </Link>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          <div className={styles.visualFootnote}>
            <span className={styles.coordinates}>INTENT → CONTEXT → CONNECTION</span>
            <span>Concept visualization · Not live search results</span>
          </div>
        </div>

        <div className={styles.controls}>
          <div className={styles.playback}>
            <button
              type="button"
              aria-label={playing ? 'Pause walkthrough' : 'Play 75-second walkthrough'}
              aria-pressed={playing}
              onClick={() => {
                if (stage === 6 && !playing) setStage(0);
                setPlaying((prev) => !prev);
                setSceneMounted(true);
              }}
            >
              {playing ? <Pause size={15} /> : <Play size={15} />}
            </button>
            <button
              type="button"
              aria-label={soundEnabled ? 'Mute scene sounds' : 'Enable scene sounds'}
              aria-pressed={soundEnabled}
              onClick={() => {
                if (soundEnabled) {
                  setSoundEnabled(false);
                  return;
                }
                try {
                  if (!audioCtxRef.current) {
                    audioCtxRef.current = new AudioContext();
                  }
                  void audioCtxRef.current.resume();
                  setSoundEnabled(true);
                  setSoundError('');
                } catch {
                  setSoundError('Sound is unavailable on this device.');
                }
              }}
            >
              {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
            </button>
            <span className={styles.counter} aria-live="polite" aria-atomic="true">
              {String(stage + 1).padStart(2, '0')} <i>/</i> 07
            </span>
          </div>

          <p className={styles.clickHint}>YOUR PACE. YOUR DISCOVERY.</p>

          <div className={styles.arrows}>
            <button
              type="button"
              disabled={stage === 0}
              aria-label="Previous scene"
              onClick={() => goToStage(stage - 1)}
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              className={styles.next}
              aria-label={stage === 6 ? 'Replay walkthrough' : 'Next scene'}
              onClick={() => goToStage(stage === 6 ? 0 : stage + 1)}
            >
              {stage === 6 ? 'Replay' : 'Next scene'}
              {stage === 6 ? <RotateCcw size={16} /> : <ArrowRight size={17} />}
            </button>
          </div>
        </div>

        {soundError && (
          <p className={styles.soundError} role="status">
            {soundError}
          </p>
        )}
      </div>

      <nav className={styles.timeline} aria-label="Walkthrough scenes">
        {SCENES.map((scene, idx) => {
          const StepIcon = STEP_ICONS[idx];
          return (
            <button
              key={scene.id}
              type="button"
              aria-label={`Go to scene ${idx + 1}: ${scene.label}`}
              aria-current={idx === stage ? 'step' : undefined}
              onClick={() => goToStage(idx)}
            >
              <span className={styles.stepNumber}>{String(idx + 1).padStart(2, '0')}</span>
              <StepIcon size={17} />
              <span>{scene.label}</span>
              <i />
            </button>
          );
        })}
      </nav>

      {!immersive && (
        <div className={styles.openLink}>
          <span>Use the arrows, scene buttons or your keyboard to explore.</span>
          <Link href="/experience">
            Open the immersive view <ArrowUpRight size={14} />
          </Link>
        </div>
      )}
    </section>
  );
}
