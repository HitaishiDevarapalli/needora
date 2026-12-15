'use client';

import React, { useEffect, useState } from 'react';
import { AlertTriangle, ExternalLink, X } from 'lucide-react';

declare global {
  interface Window {
    gm_authFailure?: () => void;
  }
}

export function dispatchMapsQuotaExceeded() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
}

export function checkResponseForMapsQuota(res: Response, body?: any): boolean {
  if (
    res.status === 429 ||
    body?.error?.status === 'RESOURCE_EXHAUSTED' ||
    body?.status === 'OVER_QUERY_LIMIT'
  ) {
    dispatchMapsQuotaExceeded();
    return true;
  }
  return false;
}

export default function MapsQuotaBanner() {
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuotaExceeded = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);

    const prevAuthFailure = window.gm_authFailure;
    window.gm_authFailure = () => {
      dispatchMapsQuotaExceeded();
      if (typeof prevAuthFailure === 'function') {
        prevAuthFailure();
      }
    };

    const origConsoleError = console.error;
    console.error = (...args: unknown[]) => {
      try {
        const joined = args.map((a) => String(a ?? '')).join(' ');
        if (
          joined.includes('OverQuotaMapError') ||
          joined.includes('QuotaExceededError') ||
          joined.includes('RESOURCE_EXHAUSTED')
        ) {
          dispatchMapsQuotaExceeded();
        }
      } catch {
        // ignore serialization errors
      }
      origConsoleError.apply(console, args);
    };

    return () => {
      window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
      window.gm_authFailure = prevAuthFailure;
      console.error = origConsoleError;
    };
  }, []);

  if (!quotaExceeded) return null;

  return (
    <div
      role="alert"
      className="sticky top-0 z-[120] w-full border-b border-amber-400/50 bg-amber-950/95 px-4 py-2.5 text-amber-100 backdrop-blur-md shadow-lg"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
          <p className="leading-snug">
            <strong className="font-semibold text-amber-50">Google Maps demo quota reached.</strong>{' '}
            Some map tiles or location lookups may be temporarily limited.{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-amber-200 underline decoration-amber-300/70 underline-offset-2 hover:text-white"
            >
              Learn how to upgrade your quota <ExternalLink className="h-3 w-3" />
            </a>
          </p>
        </div>
        <button
          type="button"
          onClick={() => setQuotaExceeded(false)}
          aria-label="Dismiss Google Maps quota notice"
          className="inline-flex items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-900/60 px-2.5 py-1 text-[11px] font-semibold text-amber-100 hover:bg-amber-800 cursor-pointer"
        >
          <X className="h-3.5 w-3.5" /> Dismiss
        </button>
      </div>
    </div>
  );
}
