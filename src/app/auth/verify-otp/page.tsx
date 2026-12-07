'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { KeyRound, AlertCircle, RefreshCw } from 'lucide-react';
import AuthShell from '@/components/auth/AuthShell';
import { validateOtp } from '@/lib/trValidation';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';
import { setTrSession } from '@/lib/trClientStore';

function VerifyOtpInner() {
  const router = useRouter();
  const params = useSearchParams();
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(30);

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

    setError(null);
    setIsSubmitting(true);
    try {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) throw new Error('Authentication unavailable');
      const { data, error: verifyError } = await supabase.auth.verifyOtp({
        phone,
        token: clean,
        type: 'sms',
      });
      if (verifyError || !data.session) throw new Error('Invalid verification code');
      const response = await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accessToken: data.session.access_token,
          refreshToken: data.session.refresh_token,
        }),
      });
      if (!response.ok) throw new Error('Unable to establish session');
      const identity = await response.json();
      if (identity.mfaRequired) {
        router.push('/auth/mfa-verify');
        return;
      }
      const profileResponse = await fetch('/api/auth/profile', { cache: 'no-store' });
      const profileJson = profileResponse.ok ? await profileResponse.json() : { profile: null };
      const profile = profileJson.profile || {};
      setTrSession({
        id: data.session.user.id,
        mobile: phone,
        fullName: profile.full_name || '',
        state: profile.state || 'Andhra Pradesh',
        preferredLanguage: profile.preferred_language || 'en',
        isProfileCompleted: Boolean(profile.is_profile_completed),
        isActive: profile.is_active ?? true,
        isDeleted: false,
        merchantRole: 'none',
        merchantStatus: 'none',
        mfaEnabled: false,
        mfaVerified: false,
      });
      router.push(profile.is_profile_completed ? '/customer' : '/customer/onboard-profile');
    } catch {
      setError('Invalid or expired verification code. Please check and re-enter.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <div className="auth-form-inner">
        <span className="eyebrow">SMS VERIFICATION</span>
        <h1>Enter 6-Digit OTP</h1>
        <p className="auth-description">
          Verification code dispatched to <strong className="text-[#182b2a]">{phone || 'your phone'}</strong>
        </p>

        <div className="space-y-4">
          <div className="flex items-center rounded-lg border border-[#dde1d4] bg-[#fffefb] px-3 focus-within:border-[#183f36]">
            <KeyRound className="h-4 w-4 text-[#ed6c37] shrink-0" />
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otp}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, '').slice(0, 6);
                setOtp(digits);
                if (digits.length === 6) void submitVerification(digits);
              }}
              placeholder="••••••"
              className="w-full px-3 py-3 text-center text-lg font-bold tracking-[0.5em] text-[#182b2a] bg-transparent outline-none"
            />
          </div>

          {error && (
            <p className="auth-alert error flex items-center gap-1.5">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </p>
          )}

          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => void submitVerification(otp)}
            className="premium-button auth-submit cursor-pointer"
          >
            {isSubmitting ? 'Verifying OTP…' : 'Verify & Continue'}
          </button>

          <div className="flex items-center justify-between pt-2 text-xs text-[#687761]">
            <Link href="/auth/phone" className="font-semibold text-[#183f36] hover:underline">
              Change Number
            </Link>
            <button
              type="button"
              disabled={cooldown > 0}
              onClick={async () => {
                const supabase = getSupabaseBrowserClient();
                if (supabase && phone) {
                  const { error: resendErr } = await supabase.auth.signInWithOtp({ phone });
                  if (resendErr) {
                    setError('SMS OTP service unavailable right now. Please try Email & Password.');
                  }
                }
                setCooldown(30);
              }}
              className="inline-flex items-center gap-1 font-semibold text-[#183f36] disabled:text-[#9ba28e] cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
            </button>
          </div>
        </div>
      </div>
    </AuthShell>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#faf9f5]" />}>
      <VerifyOtpInner />
    </Suspense>
  );
}
