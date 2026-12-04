'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldCheck, Key, CheckCircle2, AlertCircle, Copy } from 'lucide-react';
import NeedoraLogo from '@/components/NeedoraLogo';
import { getTrSession, patchTrSession } from '@/lib/trClientStore';

export default function MfaSetupPage() {
  const router = useRouter();
  const [secret, setSecret] = useState('');
  const [otpauthUri, setOtpauthUri] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const s = getTrSession();
    const label = s?.mobile ? `+91${s.mobile}` : 'merchant@needora.in';
    fetch('/api/auth/mfa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'setup', accountLabel: label, userId: s?.id }),
    })
      .then((r) => r.json())
      .then((d) => {
        setSecret(d.secret || '');
        setOtpauthUri(d.otpauthUri || '');
        setBackupCodes(Array.isArray(d.backupCodes) ? d.backupCodes : []);
      })
      .catch(() => setError('Unable to initialize TOTP authenticator secret.'));
  }, []);

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const clean = code.trim();
    if (!/^\d{6}$/.test(clean)) {
      setError('Invalid authenticator code. Please check your Google Authenticator app.');
      return;
    }

    setVerifying(true);
    try {
      const s = getTrSession();
      const res = await fetch('/api/auth/mfa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify', secret, code: clean, userId: s?.id }),
      });
      const data = await res.json();
      if (!res.ok || !data.verified) {
        setError(data.error || 'Invalid authenticator code. Please check your Google Authenticator app.');
        return;
      }

      patchTrSession({ mfaEnabled: true, mfaVerified: true, mfaSecret: secret });
      if (s?.merchantRole === 'service_provider') {
        router.push('/provider/dashboard');
      } else {
        router.push('/retailer/dashboard');
      }
    } catch {
      setError('Unable to verify authenticator code. Please retry.');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-12">
      <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <Link href="/">
          <NeedoraLogo />
        </Link>
        <div className="mt-5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
          <ShieldCheck className="h-4 w-4" />
          RFC 6238 Google Authenticator AAL2 Setup
        </div>
        <h1 className="mt-1 text-2xl font-extrabold text-navy-900">Protect Your Merchant Portal</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Scan or copy this secret key into Google Authenticator, then enter the generated 6-digit code below.
        </p>

        {secret && (
          <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-500 uppercase">Base32 Setup Key</span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(secret);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600"
              >
                <Copy className="h-3.5 w-3.5" />
                {copied ? 'Copied' : 'Copy Secret'}
              </button>
            </div>
            <code className="block break-all rounded-xl bg-white border border-slate-200 px-3 py-2 text-sm font-mono font-bold text-navy-900">
              {secret}
            </code>
            <p className="text-[11px] text-slate-500 break-all">URI: {otpauthUri}</p>

            {backupCodes.length > 0 && (
              <div className="pt-2 border-t border-slate-200">
                <p className="text-[11px] font-bold text-slate-600 mb-1.5">One-Time Backup Recovery Codes</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {backupCodes.map((c) => (
                    <span
                      key={c}
                      className="rounded-lg bg-white border border-slate-200 px-2 py-1 text-center font-mono text-[11px] font-semibold text-navy-900"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleConfirm} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
              Enter 6-Digit Authenticator Code
            </label>
            <div className="mt-1.5 flex items-center rounded-xl border border-slate-300 px-3.5 py-2.5 focus-within:border-navy-900">
              <Key className="mr-2.5 h-4 w-4 text-brand-500" />
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                className="w-full text-center text-lg font-bold tracking-[0.4em] text-navy-900 outline-none"
              />
            </div>
          </div>

          {error && (
            <p className="flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={verifying || code.length !== 6}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 py-3 text-sm font-bold text-white hover:bg-navy-800 disabled:opacity-45 transition"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>{verifying ? 'Verifying TOTP…' : 'Enable Google Authenticator & Continue'}</span>
          </button>
        </form>
      </div>
    </main>
  );
}
