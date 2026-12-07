'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Smartphone, ArrowRight, ShieldCheck, AlertCircle } from 'lucide-react';
import AuthShell from '@/components/auth/AuthShell';
import { validateMobile } from '@/lib/trValidation';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';

const COUNTRY_CODES = [
  { code: '+91', label: '+91 (IN)' },
  { code: '+1', label: '+1 (US)' },
  { code: '+44', label: '+44 (UK)' },
  { code: '+971', label: '+971 (UAE)' },
  { code: '+65', label: '+65 (SG)' },
];

export default function PhoneLoginPage() {
  const router = useRouter();
  const [countryCode, setCountryCode] = useState('+91');
  const [mobile, setMobile] = useState('');
  const [touched, setTouched] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const cleanMobile = mobile.replace(/\D/g, '');
  const validationError =
    countryCode === '+91'
      ? validateMobile(cleanMobile)
      : cleanMobile.length < 7 || cleanMobile.length > 15
        ? 'Enter a valid 7 to 15 digit mobile number.'
        : null;
  const canSubmit = !validationError && !isSubmitting && cooldown === 0;

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setServerError(null);
    if (validationError) return;

    const fullPhone = `${countryCode}${cleanMobile}`;
    setIsSubmitting(true);
    try {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) throw new Error('Authentication unavailable');
      const { error } = await supabase.auth.signInWithOtp({ phone: fullPhone });
      if (error) {
        const msg = (error.message || '').toLowerCase();
        if (error.status === 504 || msg.includes('504') || msg.includes('timeout')) {
          setServerError(
            'SMS OTP gateway timed out (HTTP 504 from Supabase SMS provider). Please verify your SMS provider settings in Supabase Dashboard or sign in using Email & Password.'
          );
          setCooldown(10);
        } else if (error.status === 429) {
          setServerError('Too many OTP attempts. Please wait a few minutes before retrying.');
          setCooldown(30);
        } else {
          setServerError(error.message || 'Unable to send verification code right now.');
          setCooldown(10);
        }
        setIsSubmitting(false);
        return;
      }
      sessionStorage.setItem('needora_pending_phone', fullPhone);
      setCooldown(30);
      router.push(`/auth/verify-otp?phone=${encodeURIComponent(fullPhone)}`);
    } catch {
      setServerError('Unable to reach SMS OTP service. Use Email & Password login below.');
      setCooldown(10);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <div className="auth-form-inner">
        <span className="eyebrow">MOBILE OTP ACCESS</span>
        <h1>Mobile Number Login</h1>
        <p className="auth-description">
          Passwordless SMS OTP authentication via Supabase Auth.
        </p>

        <form onSubmit={handleSendOtp} className="space-y-4">
          <div>
            <label htmlFor="mobile" className="block text-[11px] font-bold uppercase tracking-wider text-[#4f6347]">
              Mobile Number with Country Code
            </label>
            <div className="mt-2 flex items-center rounded-lg border border-[#dde1d4] bg-[#fffefb] focus-within:border-[#183f36]">
              <select
                aria-label="Country Code"
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                className="border-r border-[#dde1d4] bg-[#f5f4ec] px-2.5 py-3 text-xs font-bold text-[#182b2a] rounded-l-lg outline-none"
              >
                {COUNTRY_CODES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
              <Smartphone className="ml-2.5 h-4 w-4 text-[#ed6c37] shrink-0" />
              <input
                id="mobile"
                type="tel"
                inputMode="numeric"
                maxLength={15}
                value={mobile}
                onChange={(e) => {
                  setTouched(true);
                  setMobile(e.target.value.replace(/\D/g, ''));
                }}
                placeholder="98480 11223"
                className="w-full px-3 py-3 text-sm font-semibold text-[#182b2a] bg-transparent outline-none"
              />
            </div>
            {touched && validationError && (
              <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-[#a24a35]">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {validationError}
              </p>
            )}
          </div>

          {serverError && (
            <div className="auth-alert error">
              {serverError}
            </div>
          )}

          <button
            type="submit"
            disabled={!canSubmit}
            className="premium-button auth-submit cursor-pointer"
          >
            <span>
              {isSubmitting
                ? 'Sending Verification Code…'
                : cooldown > 0
                  ? `Retry in ${cooldown}s`
                  : 'Send OTP'}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="auth-switch">
          Prefer instant sign-in? <Link href="/login">Sign in with Email &amp; Password</Link>
        </p>

        <div className="auth-security">
          <ShieldCheck className="h-4 w-4" />
          <span>Passwordless SMS OTP via Supabase Auth.</span>
        </div>
      </div>
    </AuthShell>
  );
}
