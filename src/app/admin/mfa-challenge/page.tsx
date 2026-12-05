'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldCheck, KeyRound, AlertCircle, Chrome } from 'lucide-react';
import NeedoraLogo from '@/components/NeedoraLogo';
import { startGoogleOAuthLogin } from '@/lib/auth/clientAuth';

export default function AdminMfaChallengePage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [hasPartialSession, setHasPartialSession] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    fetch('/api/auth/mfa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'status' }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.isAdmin) {
          setHasPartialSession(true);
          if (data.email) setEmail(data.email);
          if (data.mfaVerified) {
            router.replace('/admin/dashboard');
          }
        }
      })
      .catch(() => {});
  }, [router]);

  const handleGoogleAdminSignIn = async () => {
    setError(null);
    const res = await startGoogleOAuthLogin('admin', '/admin/dashboard');
    if (!res.started && res.error) {
      setError(res.error);
    }
  };

  const handleChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!/^\d{6}$/.test(code.trim())) {
      setError('Please enter your 6-digit Google Authenticator TOTP code.');
      return;
    }

    setChecking(true);
    try {
      if (hasPartialSession) {
        const res = await fetch('/api/auth/mfa', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'verify', code: code.trim() }),
        });
        const json = await res.json();
        if (!res.ok || !json.verified) {
          if (json.needsEnrollment) {
            router.push('/auth/mfa-setup');
            return;
          }
          setError(json.error || 'Invalid Google Authenticator code.');
          return;
        }
        router.replace(json.redirectTo || '/admin/dashboard');
        return;
      }

      if (!email.trim()) {
        setError('Sign in with your authorized Corporate Google Admin account or enter corporate email.');
        return;
      }

      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          password: password || undefined,
          totpCode: code.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.authenticated) {
        if (json.requiresMfaSetup) {
          router.push('/auth/mfa-setup');
          return;
        }
        setError(json.error || 'Admin verification denied.');
        return;
      }

      router.replace(json.redirectTo || '/admin/dashboard');
    } catch {
      setError('Unable to verify Admin MFA session. Please retry.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 flex flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900 p-8 text-white shadow-2xl">
        <Link href="/" className="inline-block">
          <NeedoraLogo variant="light" />
        </Link>

        <div className="mt-5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
          <ShieldCheck className="h-4 w-4" />
          Restricted Admin Google OAuth + TOTP MFA
        </div>
        <h1 className="mt-1 text-2xl font-extrabold">Needora Admin Verification</h1>
        <p className="mt-1 text-xs text-slate-400">
          Restricted strictly to authorized Needora Administrators &amp; Super Admins. Valid Google Authenticator AAL2 verification is enforced on the server.
        </p>

        {!hasPartialSession && (
          <button
            type="button"
            onClick={handleGoogleAdminSignIn}
            className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-white px-4 py-3 text-sm font-bold text-slate-900 hover:bg-slate-100 transition cursor-pointer"
          >
            <Chrome className="h-4 w-4 text-brand-500" />
            <span>Sign in with Corporate Google Account</span>
          </button>
        )}

        <form onSubmit={handleChallenge} className="mt-5 space-y-4">
          {!hasPartialSession && (
            <>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-400">Corporate Admin Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@needora.in"
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm text-white outline-none focus:border-brand-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-400">Admin Password (if configured)</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm text-white outline-none focus:border-brand-500"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-bold uppercase text-slate-400">
              6-Digit Google Authenticator TOTP Code
            </label>
            <div className="mt-1 flex items-center rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5">
              <KeyRound className="mr-2.5 h-4 w-4 text-brand-400" />
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="••••••"
                className="w-full bg-transparent text-center text-lg font-bold tracking-[0.45em] text-white outline-none"
              />
            </div>
          </div>

          {error && (
            <p className="flex items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-300">
              <AlertCircle className="h-4 w-4 shrink-0" /> {error}
            </p>
          )}

          <button
            type="submit"
            disabled={checking}
            className="w-full rounded-xl bg-brand-500 px-5 py-3 text-sm font-bold text-white hover:bg-brand-600 transition cursor-pointer"
          >
            {checking ? 'Verifying Server TOTP…' : 'Verify MFA & Enter Admin CMS'}
          </button>

          <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
            <Link href="/auth/mfa-setup" className="hover:text-white underline">
              Enroll Authenticator
            </Link>
            <Link href="/auth/login" className="hover:text-white">
              Back to Unified Login
            </Link>
          </div>
        </form>
      </div>
    </main>
  );
}
