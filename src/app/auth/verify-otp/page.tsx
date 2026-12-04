'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { KeyRound, AlertCircle, RefreshCw } from 'lucide-react';
import NeedoraLogo from '@/components/NeedoraLogo';
import { validateOtp } from '@/lib/trValidation';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';
import { getTrSession, setTrSession } from '@/lib/trClientStore';

function VerifyOtpInner() {
  const router = useRouter();
  const params = useSearchParams();
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(45);

  useEffect(() => {
    const fromQuery = params.get('phone') || sessionStorage.getItem('needora_pending_phone') || '9848011223';
    setPhone(fromQuery);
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

    setError(null);
    setIsSubmitting(true);
    try {
      let userId = `cust-${phone}`;
      let profileCompleted = false;

      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        const { data, error: verifyErr } = await supabase.auth.verifyOtp({
          phone: `+91${phone}`,
          token: clean,
          type: 'sms',
        });
        if (verifyErr || !data.user) {
          setError('Invalid or expired verification code. Please check and re-enter.');
          setIsSubmitting(false);
          return;
        }
        userId = data.user.id;
        const { data: profileRow } = await supabase
          .from('customers')
          .select('full_name, state, is_profile_completed')
          .eq('id', userId)
          .maybeSingle();
        profileCompleted = Boolean(profileRow?.is_profile_completed);
      } else {
        const existing = getTrSession();
        profileCompleted = Boolean(existing && existing.mobile === phone && existing.isProfileCompleted);
      }

      if (!profileCompleted) {
        setTrSession({
          id: userId,
          mobile: phone,
          fullName: '',
          state: 'Andhra Pradesh',
          preferredLanguage: 'en',
          isProfileCompleted: false,
          isActive: true,
          isDeleted: false,
          merchantRole: 'none',
          merchantStatus: 'none',
          mfaEnabled: false,
          mfaVerified: false,
        });
        router.push('/customer/onboard-profile');
      } else {
        router.push('/customer/home');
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
          Verification code dispatched to <span className="font-bold text-navy-900">+91 {phone}</span>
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
              SMS Verification Code
            </label>
            <div className="mt-1.5 flex items-center rounded-xl border border-slate-300 px-3.5 py-2.5 focus-within:border-navy-900">
              <KeyRound className="mr-2.5 h-4 w-4 text-brand-500" />
              <input
                id="otp"
                autoFocus
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '').slice(0, 6);
                  setOtp(val);
                  if (val.length === 6) {
                    submitVerification(val);
                  }
                }}
                placeholder="••••••"
                className="w-full text-center text-lg font-bold tracking-[0.5em] text-navy-900 outline-none"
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
            disabled={isSubmitting}
            className="w-full rounded-xl bg-navy-900 px-5 py-3 text-sm font-bold text-white hover:bg-navy-800 disabled:opacity-50 transition"
          >
            {isSubmitting ? 'Verifying Code…' : 'Verify & Continue'}
          </button>

          <div className="flex items-center justify-between pt-2 text-xs">
            <Link href="/auth/login" className="font-semibold text-slate-600 hover:text-navy-900">
              Change Number
            </Link>
            <button
              type="button"
              disabled={cooldown > 0}
              onClick={() => setCooldown(45)}
              className="inline-flex items-center gap-1 font-semibold text-brand-600 disabled:text-slate-400"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
            </button>
          </div>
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
