'use client';

import { useCallback, useRef, useState } from 'react';
import Script from 'next/script';
import NeedoraLogo from '@/components/NeedoraLogo';

type Turnstile = {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  reset: (id?: string) => void;
};
const turnstile = () => (window as unknown as { turnstile?: Turnstile }).turnstile;

export default function SecurityCheck({ siteKey, destination }: { siteKey: string; destination: string }) {
  const box = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const [message, setMessage] = useState('');
  const [passed, setPassed] = useState(false);

  const show = useCallback(() => {
    if (!box.current || widget.current) return;
    widget.current = turnstile()?.render(box.current, {
      sitekey: siteKey,
      theme: 'light',
      callback: async (token: string) => {
        setMessage('');
        try {
          const response = await fetch('/api/security/check', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token }),
          });
          if (response.ok) {
            setPassed(true);
            window.location.replace(destination);
            return;
          }
          setMessage((await response.json().catch(() => null))?.error || 'The check didn’t pass. Please try again.');
        } catch {
          setMessage('We couldn’t reach Needora. Check your connection.');
        }
        turnstile()?.reset(widget.current || undefined);
      },
      'error-callback': () => setMessage('The check couldn’t load. Refresh the page to try again.'),
    }) ?? null;
  }, [siteKey, destination]);

  return (
    <main className="min-h-screen bg-white px-6 pt-[12vh] text-[#0C2422]">
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" onReady={show} onError={() => setMessage('The check couldn’t load. Refresh the page to try again.')} />
      <div className="mx-auto max-w-2xl">
        <NeedoraLogo size="lg" />
        <h1 className="mt-8 text-2xl font-bold sm:text-3xl">{passed ? 'Thanks, taking you there' : 'Checking you’re a person'}</h1>
        <p className="mt-3 max-w-xl text-[#546C68]">Needora checks new accounts and registrations to keep bots out. It usually takes a few seconds.</p>
        <div ref={box} className="mt-8 min-h-[65px]" />
        {message && <p role="alert" className="mt-4 text-sm font-semibold text-[#B91C1C]">{message}</p>}
      </div>
    </main>
  );
}
