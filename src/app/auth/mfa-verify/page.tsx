'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldCheck, KeyRound, AlertCircle } from 'lucide-react';
import NeedoraLogo from '@/components/NeedoraLogo';
import { getTrSession, patchTrSession } from '@/lib/trClientStore';

export default function MfaVerifyPage() {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!/^\d{6}$/.test(code.trim())) {
      setError('Invalid authenticator code. Please check your Google Authenticator app.');
      return;
    }

    setSubmitting(true);
    try {
      const s = getTrSession();
      if (!s?.mfaSecret) {
        router.push('/auth/mfa-setup');
        return;
      }
      const res = await fetch('/api/auth/mfa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify', secret: s.mfaSecret, code: code.trim(), userId: s.id }),
      });
      const data = await res.json();
      if (!res.ok || !data.verified) {
        setError(data.error || 'Invalid authenticator code. Please check your Google Authenticator app.');
        return;
      }
      patchTrSession({ mfaVerified: true });
      router.push(s.merchantRole === 'service_provider' ? '/provider/dashboard' : '/retailer/dashboard');
    } catch {
      setError('Verification failed. Please retry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <Link href="/">
          <NeedoraLogo />
        </Link>
        <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold uppercase text-navy-900">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          2FA TOTP Verification Required
        </div>
        <h1 className="mt-1 text-2xl font-extrabold text-navy-900">Google Authenticator Check</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Enter the current 6-digit code from your Google Authenticator app to unlock your business portal.
        </p>

        <form onSubmit={handleVerify} className="mt-6 space-y-4">
          <div className="flex items-center rounded-xl border border-slate-300 px-3.5 py-2.5 focus-within:border-navy-900">
            <KeyRound className="mr-2.5 h-4 w-4 text-brand-500" />
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="••••••"
              className="w-full text-center text-lg font-bold tracking-[0.45em] text-navy-900 outline-none"
            />
          </div>

          {error && (
            <p className="flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-navy-900 px-5 py-3 text-sm font-bold text-white hover:bg-navy-800 transition"
          >
            {submitting ? 'Checking Code…' : 'Verify & Unlock Dashboard'}
          </button>

          <p className="text-center text-xs text-slate-500">
            Haven&apos;t enrolled Authenticator yet?{' '}
            <Link href="/auth/mfa-setup" className="font-semibold text-brand-600 hover:underline">
              Set up 2FA now
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
}
