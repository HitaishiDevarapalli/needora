'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

const CONSENT_KEY = 'needora_analytics_consent_v1';
const SESSION_KEY = 'needora_analytics_session_v1';

export default function PrivacyAnalytics() {
  const [visible, setVisible] = useState(false);
  // The admin portal is staff at work, not a visit to count.
  const pathname = usePathname() || '';
  const staff = /^\/admin(\/|$)/.test(pathname);
  // Asking here would cover the form someone is filling in.
  const filling = /^\/(login|signup|partner|auth|security-check)(\/|$)/.test(pathname);

  useEffect(() => {
    try {
      const consent = localStorage.getItem(CONSENT_KEY);
      if (consent === 'accepted') setVisible(false);
      else if (consent === 'declined') setVisible(false);
      else setVisible(true);
    } catch {
      setVisible(false);
    }
    if ('serviceWorker' in navigator) {
      void navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    try {
      if (staff || localStorage.getItem(CONSENT_KEY) !== 'accepted') return;
      let sessionId = sessionStorage.getItem(SESSION_KEY);
      if (!sessionId) {
        sessionId = `n_${crypto.randomUUID().replaceAll('-', '')}`;
        sessionStorage.setItem(SESSION_KEY, sessionId);
      }
      void fetch('/api/analytics/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          consent: true,
          pathname: window.location.pathname,
          pageTitle: document.title,
          sessionId,
        }),
        keepalive: true,
      }).catch(() => undefined);
    } catch {
      // Privacy storage can be unavailable in strict browser modes.
    }
  }, [staff]);

  const choose = (accepted: boolean) => {
    try {
      localStorage.setItem(CONSENT_KEY, accepted ? 'accepted' : 'declined');
      if (accepted) {
        let sessionId = sessionStorage.getItem(SESSION_KEY);
        if (!sessionId) {
          sessionId = `n_${crypto.randomUUID().replaceAll('-', '')}`;
          sessionStorage.setItem(SESSION_KEY, sessionId);
        }
        void fetch('/api/analytics/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            consent: true,
            pathname: window.location.pathname,
            pageTitle: document.title,
            sessionId,
          }),
          keepalive: true,
        }).catch(() => undefined);
      }
    } catch {}
    setVisible(false);
  };

  if (!visible || staff || filling) return null;

  return (
    <aside
      role="dialog"
      aria-label="Privacy-conscious analytics consent"
      className="fixed bottom-[84px] left-3 z-[60] flex max-w-[calc(100vw-24px)] flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-white py-2 pl-4 pr-2 text-sm text-[#2C4643] shadow-xl"
    >
      <p>Can we count this visit anonymously?</p>
      <div className="flex gap-1">
        <button type="button" onClick={() => choose(false)} className="min-h-10 rounded-xl px-3 font-semibold hover:bg-[#E3F1EC]">
          No
        </button>
        <button type="button" onClick={() => choose(true)} className="min-h-10 rounded-xl bg-[#062B2A] px-4 font-semibold text-white">
          Allow
        </button>
      </div>
    </aside>
  );
}
