'use client';

import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { spacedMobile } from '@/lib/phone';
import { CodeInput, Problem } from './RegisterKit';

let asked: Promise<boolean> | null = null;
/** Whether people can sign in with a texted code at the moment. */
export function mobileCodesAvailable(): Promise<boolean> {
  asked ??= fetch('/api/auth/otp', { cache: 'no-store' }).then((r) => r.json()).then((body) => Boolean(body.enabled)).catch(() => {
    asked = null;
    return false;
  });
  return asked;
}

export async function otpRequest(body: Record<string, unknown>) {
  const response = await fetch('/api/auth/otp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await response.json().catch(() => ({}));
  if (data.checkRequired) {
    window.location.assign('/security-check?next=' + encodeURIComponent(window.location.pathname + window.location.search));
    return new Promise<never>(() => {});
  }
  if (!response.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}

/** The code has already been sent when this appears. */
export default function VerifyMobile({ phone, purpose, loginBoard, shownCode = '', onVerified, onChangeNumber }: {
  phone: string; shownCode?: string; purpose: 'login' | 'confirm'; loginBoard?: string; onVerified: (data: any) => void; onChangeNumber: () => void;
}) {
  const [code, setCode] = useState('');
  const [onScreen, setOnScreen] = useState(shownCode);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [wait, setWait] = useState(60);
  const tried = useRef('');

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((left) => left - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setProblem('');
    try {
      await work();
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };
  const verify = (value: string) => run(async () => {
    tried.current = value;
    onVerified(await otpRequest({ action: 'verify', purpose, phone, code: value, loginBoard }));
  });
  const enter = (value: string) => {
    setCode(value);
    if (value.length === 6 && value !== tried.current && !busy) void verify(value);
  };

  return (
    <form
      onSubmit={(event) => { event.preventDefault(); if (code.length === 6 && !busy) void verify(code); }}
      className="space-y-5 rounded-2xl border border-[#DAE5E1] bg-[#F9FBFA] p-5 text-center"
    >
      {onScreen ? (
        <div role="status">
          <p className="text-[15px] text-[#546C68]">Your code for <strong className="whitespace-nowrap text-[#0C2422]">+91 {spacedMobile(phone)}</strong></p>
          <p className="mt-1 text-[32px] font-bold tracking-[.2em] text-[#0B7268]">{onScreen}</p>
          <p className="text-[14px] text-[#546C68]">Text messages are not on yet, so your code is shown here. Type it below.</p>
        </div>
      ) : (
        <p className="text-[15px] text-[#546C68]">
          We sent a code to <strong className="whitespace-nowrap text-[#0C2422]">+91 {spacedMobile(phone)}</strong>
        </p>
      )}
      <CodeInput value={code} onChange={enter} />
      <Problem>{problem}</Problem>
      <button type="submit" disabled={busy || code.length < 6} className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#0B7268] px-5 text-[15px] font-bold text-white hover:bg-[#095A54]">
        {busy && <Loader2 className="h-[18px] w-[18px] animate-spin" />} Verify mobile
      </button>
      <div className="flex justify-between text-[14px] font-semibold text-[#0B7268]">
        <button type="button" onClick={onChangeNumber} className="min-h-10">Change number</button>
        <button type="button" disabled={busy || wait > 0} className="min-h-10" onClick={() => void run(async () => {
          const sent = await otpRequest({ action: 'send', purpose, phone });
          setOnScreen(sent.screenCode || '');
          setWait(60);
          setCode('');
          tried.current = '';
        })}>
          {wait > 0 ? `Send again in ${wait}s` : 'Send again'}
        </button>
      </div>
    </form>
  );
}
