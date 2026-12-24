'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const INTRO_SEEN_KEY = 'needora_intro_video_seen_v1';

export default function NeedoraIntroSplash() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const dismissedRef = useRef(false);
  const [visible, setVisible] = useState(false);
  const [lifting, setLifting] = useState(false);

  const dismiss = useCallback(() => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    try {
      sessionStorage.setItem(INTRO_SEEN_KEY, '1');
    } catch {
      // Ignore storage errors
    }
    setLifting(true);
    window.setTimeout(() => setVisible(false), 900);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    try {
      if (sessionStorage.getItem(INTRO_SEEN_KEY) === '1') return;
    } catch {
      // Ignore storage errors
    }

    setVisible(true);
  }, []);

  useEffect(() => {
    if (!visible) return;

    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';

    const video = videoRef.current;
    if (video) {
      video.play().catch(() => {
        // Fallback if autoplay is blocked
        dismiss();
      });
    }

    // Safety timeout in case media stalls
    const fallbackTimer = window.setTimeout(dismiss, 10000);

    return () => {
      document.documentElement.style.overflow = prevOverflow;
      window.clearTimeout(fallbackTimer);
    };
  }, [visible, dismiss]);

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Needora intro animation"
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#062B2A]"
      style={{
        transform: lifting ? 'translateY(-100%)' : 'translateY(0)',
        transition: 'transform 850ms cubic-bezier(0.76, 0, 0.24, 1)',
        willChange: 'transform',
      }}
    >
      <video
        ref={videoRef}
        src="/media/needora-intro.mp4"
        muted
        autoPlay
        playsInline
        preload="auto"
        onEnded={dismiss}
        onError={dismiss}
        className="h-full w-full object-contain sm:object-cover"
      />
      <button
        type="button"
        onClick={dismiss}
        className="fixed right-5 top-5 z-10 rounded-full border border-white/20 bg-[#0A3B39]/85 px-4 py-2 text-xs font-semibold text-[#F5F8F6] shadow-lg backdrop-blur-md transition hover:border-[#0B7268] hover:bg-[#0B7268] hover:text-white cursor-pointer"
      >
        Skip
      </button>
    </div>
  );
}
