'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Smartphone,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  Chrome,
  Store,
  Wrench,
  Lock,
} from 'lucide-react';
import NeedoraLogo from '@/components/NeedoraLogo';
import { validateMobile } from '@/lib/trValidation';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';
import { startGoogleOAuthLogin } from '@/lib/auth/clientAuth';

const COUNTRY_CODES = [
  { code: '+91', label: '+91 (IN)' },
  { code: '+1', label: '+1 (US)' },
  { code: '+44', label: '+44 (UK)' },
  { code: '+971', label: '+971 (UAE)' },
  { code: '+65', label: '+65 (SG)' },
];

function UnifiedLoginInner() {
  const router = useRouter();
  const params = useSearchParams();
  const initialPortal = params.get('portal') || 'customer';
  const verifyMobileMode = params.get('verifyMobile') === '1';

  const [countryCode, setCountryCode] = useState('+91');
  const [mobile, setMobile] = useState('');
  const [touched, setTouched] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const cleanDigits = mobile.replace(/\D/g, '');
  const validationError =
    countryCode === '+91'
      ? validateMobile(cleanDigits)
      : cleanDigits.length < 7 || cleanDigits.length > 15
        ? 'Enter a valid 7 to 15 digit mobile number.'
        : null;
  const canSubmit = !validationError && !isSubmitting && cooldown === 0;

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (validationError) return;

    setServerError(null);
    setIsSubmitting(true);

    const fullPhone = `${countryCode}${cleanDigits}`;

    try {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        setServerError('Supabase Auth environment variables must be configured to send SMS OTPs.');
        setIsSubmitting(false);
        return;
      }

      if (verifyMobileMode) {
        const { error } = await supabase.auth.updateUser({ phone: fullPhone });
        if (error) {
          setServerError(error.message);
          setIsSubmitting(false);
          return;
        }
      } else {
        const { error } = await supabase.auth.signInWithOtp({
          phone: fullPhone,
        });
        if (error) {
          setServerError(error.message);
          setIsSubmitting(false);
          return;
        }
      }

      sessionStorage.setItem('needora_pending_phone', fullPhone);
      setCooldown(45);
      router.push(
        `/auth/verify-otp?phone=${encodeURIComponent(fullPhone)}${verifyMobileMode ? '&verifyMobile=1' : ''}`
      );
    } catch {
      setServerError('Unable to send OTP right now. Please try again shortly.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGooglePortal = async (
    portal: 'customer' | 'retailer_partner' | 'service_provider' | 'admin'
  ) => {
    setServerError(null);
    setOauthLoading(portal);
    const res = await startGoogleOAuthLogin(portal, params.get('next') || undefined);
    if (!res.started) {
      setOauthLoading(null);
      setServerError(res.error || 'Unable to launch Google OAuth sign-in.');
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-block">
            <NeedoraLogo />
          </Link>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-navy-900">
            Unified RBAC Auth
          </span>
        </div>

        <h1 className="mt-5 text-2xl font-extrabold text-navy-900">
          {verifyMobileMode
            ? 'Verify Merchant Mobile Number'
            : initialPortal === 'admin'
              ? 'Authorized Admin Sign In'
              : 'Sign In to Needora'}
        </h1>
        <p className="mt-1.5 text-xs text-slate-600">
          {verifyMobileMode
            ? 'Retailer Partners and Service Providers require a verified mobile number via OTP.'
            : 'One centralized Needora account for Customers, Retailer Partners, Service Providers & Admins.'}
        </p>

        {/* Customer & Mobile OTP Section */}
        <form onSubmit={handleSendOtp} className="mt-5 space-y-4">
          <div>
            <label htmlFor="mobile" className="block text-xs font-bold uppercase tracking-wider text-slate-500">
              Mobile Number with Country Code
            </label>
            <div className="mt-1.5 flex items-center rounded-xl border border-slate-300 bg-white focus-within:border-navy-900 focus-within:ring-2 focus-within:ring-navy-900/10">
              <select
                aria-label="Country Code"
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                className="border-r border-slate-200 bg-slate-50 px-2.5 py-3 text-xs font-bold text-navy-900 rounded-l-xl outline-none"
              >
                {COUNTRY_CODES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
              <span className="pl-2.5 text-brand-500">
                <Smartphone className="h-4 w-4" />
              </span>
              <input
                id="mobile"
                type="tel"
                inputMode="numeric"
                maxLength={countryCode === '+91' ? 10 : 15}
                value={mobile}
                onChange={(e) => {
                  setTouched(true);
                  setMobile(e.target.value.replace(/\D/g, ''));
                }}
                placeholder="9848011223"
                className="w-full rounded-r-xl px-3 py-3 text-sm font-medium text-navy-900 outline-none"
              />
            </div>

            {touched && validationError && (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600">
                <AlertCircle className="h-3.5 w-3.5" />
                {validationError}
              </p>
            )}
          </div>

          {serverError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {serverError}
            </div>
          )}

          <button
            type="submit"
            disabled={!canSubmit}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-brand-500 px-5 py-3 text-sm font-bold text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-45 transition cursor-pointer"
          >
            {isSubmitting ? (
              <span>Dispatching OTP…</span>
            ) : cooldown > 0 ? (
              <span>Resend available in {cooldown}s</span>
            ) : (
              <>
                <span>Send SMS OTP</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        {/* Partner & Admin Google OAuth Portals */}
        {!verifyMobileMode && (
          <div className="mt-6 pt-5 border-t border-slate-200 space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Google OAuth (Customers, Partners &amp; Admins)
            </p>

            <button
              type="button"
              onClick={() => handleGooglePortal('customer')}
              disabled={oauthLoading !== null}
              className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-navy-900 hover:bg-slate-50 transition cursor-pointer"
            >
              <Chrome className="h-4 w-4 text-brand-500" />
              <span>{oauthLoading === 'customer' ? 'Connecting Google…' : 'Continue with Google'}</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleGooglePortal('retailer_partner')}
                disabled={oauthLoading !== null}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-bold text-navy-900 hover:bg-slate-100 transition cursor-pointer"
              >
                <Store className="h-3.5 w-3.5 text-indigo-600" />
                <span>Retailer OAuth</span>
              </button>

              <button
                type="button"
                onClick={() => handleGooglePortal('service_provider')}
                disabled={oauthLoading !== null}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-bold text-navy-900 hover:bg-slate-100 transition cursor-pointer"
              >
                <Wrench className="h-3.5 w-3.5 text-emerald-600" />
                <span>Provider OAuth</span>
              </button>
            </div>

            <div className="flex items-center justify-between pt-2 text-xs">
              <Link href="/login" className="font-semibold text-navy-900 hover:underline">
                Email &amp; Password Login
              </Link>
              <Link
                href="/admin/mfa-challenge"
                className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-navy-900"
              >
                <Lock className="h-3.5 w-3.5" />
                Admin TOTP Gate
              </Link>
            </div>
          </div>
        )}

        <div className="mt-5 flex items-center gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 border border-slate-200">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>All roles map to one verified Needora account with server-enforced access control.</span>
        </div>
      </div>
    </main>
  );
}

export default function PhoneLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
      <UnifiedLoginInner />
    </Suspense>
  );
}
