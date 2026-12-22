'use client';

import { useEffect, useState } from 'react';

const CONSENT_KEY = 'needora_analytics_consent_v1';
const SESSION_KEY = 'needora_analytics_session_v1';

export default function PrivacyAnalytics() {
  const [visible, setVisible] = useState(false);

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
      if (localStorage.getItem(CONSENT_KEY) !== 'accepted') return;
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
  }, []);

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

  if (!visible) return null;

  return (
    <aside
      role="dialog"
      aria-label="Privacy-conscious analytics consent"
      className="fixed bottom-4 left-4 right-4 z-[90] max-w-md rounded-2xl border border-[#CBD5E1] bg-white p-4 text-sm shadow-xl sm:left-auto sm:right-6"
    >
      <p className="font-semibold text-[#334155]">Improve Needora with anonymous visits</p>
      <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
        With your consent, we count page visits using an anonymous session identifier. We do not store names or contact details for analytics.
      </p>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={() => choose(false)} className="rounded-xl border border-[#CBD5E1] px-3 py-2 text-xs font-semibold text-[#0B1830]">
          Not now
        </button>
        <button type="button" onClick={() => choose(true)} className="rounded-xl bg-[#0B1830] px-3 py-2 text-xs font-bold text-white">
          Allow anonymous analytics
        </button>
      </div>
    </aside>
  );
}
