'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { KeyRound, AlertCircle, RefreshCw } from 'lucide-react';
import NeedoraLogo from '@/components/NeedoraLogo';
import { validateOtp } from '@/lib/trValidation';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';

function VerifyOtpInner() {
  const router = useRouter();
  const params = useSearchParams();
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(45);
  const verifyMobileMode = params.get('verifyMobile') === '1';

  useEffect(() => {
    const raw = params.get('phone') || sessionStorage.getItem('needora_pending_phone') || '';
    const formatted = raw.startsWith('+') ? raw : raw ? `+91${raw}` : '';
    setPhone(formatted);
  }, [params]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const submitVerification = async (code: string) => {
    const clean = code.trim();
    const valErr = validateOtp(clean);
    if (valErr) {
      setError(valErr);
      return;
    }

    if (!phone) {
      setError('Mobile number missing. Return to login and enter your phone number.');
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        setError('Supabase Auth configuration required to verify SMS OTP.');
        setIsSubmitting(false);
        return;
      }

      const { data, error: verifyErr } = await supabase.auth.verifyOtp({
        phone,
        token: clean,
        type: verifyMobileMode ? 'phone_change' : 'sms',
      });

      if (verifyErr || !data.user || !data.session?.access_token) {
        setError(verifyErr?.message || 'Invalid or expired verification code. Please check and re-enter.');
        setIsSubmitting(false);
        return;
      }

      // Sync verified Supabase Auth session to Needora centralized server RBAC cookie
      const syncRes = await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'supabase_sync',
          accessToken: data.session.access_token,
          requestedRole: 'customer',
        }),
      });

      const syncJson = await syncRes.json();
      if (!syncRes.ok) {
        await supabase.auth.signOut().catch(() => {});
        setError(syncJson.error || 'Account authorization failed.');
        setIsSubmitting(false);
        return;
      }

      const { data: profileRow } = await supabase
        .from('customers')
        .select('is_profile_completed')
        .eq('id', data.user.id)
        .maybeSingle();

      if (profileRow && !profileRow.is_profile_completed) {
        router.push('/customer/onboard-profile');
      } else {
        router.push(syncJson.redirectTo || '/customer');
      }
    } catch {
      setError('Invalid or expired verification code. Please check and re-enter.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <Link href="/auth/login" className="inline-block">
          <NeedoraLogo />
        </Link>

        <h1 className="mt-6 text-2xl font-extrabold text-navy-900">Enter 6-Digit OTP</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Sent via Supabase Auth SMS to <span className="font-bold text-navy-900">{phone || 'your mobile'}</span>.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitVerification(otp);
          }}
          className="mt-6 space-y-4"
        >
          <div>
            <label htmlFor="otp" className="block text-xs font-bold uppercase tracking-wider text-slate-500">
              Verification Code
            </label>
            <div className="mt-1.5 flex items-center rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 focus-within:border-navy-900">
              <KeyRound className="mr-2.5 h-4 w-4 text-brand-500" />
              <input
                id="otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '').slice(0, 6);
                  setOtp(val);
                  if (val.length === 6) {
                    void submitVerification(val);
                  }
                }}
                placeholder="••••••"
                className="w-full text-center text-lg font-bold tracking-[0.5em] text-navy-900 outline-none"
              />
            </div>

            {error && (
              <p className="mt-2 flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700 border border-red-200">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting || otp.length !== 6}
            className="w-full rounded-xl bg-navy-900 px-5 py-3 text-sm font-bold text-white hover:bg-navy-800 disabled:opacity-45 transition cursor-pointer"
          >
            {isSubmitting ? 'Verifying OTP…' : 'Verify & Continue'}
          </button>

          <button
            type="button"
            disabled={cooldown > 0}
            onClick={async () => {
              const supabase = getSupabaseBrowserClient();
              if (supabase && phone) {
                await supabase.auth.signInWithOtp({ phone });
              }
              setCooldown(45);
            }}
            className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-navy-900 disabled:text-slate-400"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend 6-digit OTP'}
          </button>
        </form>
      </div>
    </main>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
      <VerifyOtpInner />
    </Suspense>
  );
}
