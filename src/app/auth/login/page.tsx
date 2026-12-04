'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Smartphone, ArrowRight, ShieldCheck, AlertCircle } from 'lucide-react';
import NeedoraLogo from '@/components/NeedoraLogo';
import { validateMobile } from '@/lib/trValidation';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';

export default function PhoneLoginPage() {
  const router = useRouter();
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

  const cleanMobile = mobile.trim();
  const validationError = validateMobile(cleanMobile);
  const canSubmit = !validationError && !isSubmitting && cooldown === 0;

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setServerError(null);
    if (validationError) return;

    setIsSubmitting(true);
    try {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        const { error } = await supabase.auth.signInWithOtp({
          phone: `+91${cleanMobile}`,
        });
        if (error) {
          if (error.status === 429) {
            setServerError('Too many OTP attempts. Please wait 15 minutes before retrying.');
          } else {
            setServerError('Unable to send verification code. Please try again after cooldown.');
          }
          setCooldown(45);
          setIsSubmitting(false);
          return;
        }
      }
      sessionStorage.setItem('needora_pending_phone', cleanMobile);
      setCooldown(45);
      router.push(`/auth/verify-otp?phone=${encodeURIComponent(cleanMobile)}`);
    } catch {
      setServerError('Unable to send verification code. Please try again after cooldown.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <Link href="/welcome" className="inline-block">
          <NeedoraLogo />
        </Link>

        <h1 className="mt-6 text-2xl font-extrabold text-navy-900">Mobile Number Login</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Passwordless SMS OTP authentication across Telangana &amp; Andhra Pradesh.
        </p>

        <form onSubmit={handleSendOtp} className="mt-6 space-y-4">
          <div>
            <label htmlFor="mobile" className="block text-xs font-bold uppercase tracking-wider text-slate-500">
              10-Digit Indian Mobile Number
            </label>
            <div className="mt-1.5 flex items-center rounded-xl border border-slate-300 bg-white focus-within:border-navy-900 focus-within:ring-2 focus-within:ring-navy-900/10">
              <span className="inline-flex items-center gap-1.5 border-r border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-bold text-navy-900 rounded-l-xl">
                <Smartphone className="h-4 w-4 text-brand-500" />
                +91
              </span>
              <input
                id="mobile"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={mobile}
                onChange={(e) => {
                  setTouched(true);
                  setMobile(e.target.value.replace(/\D/g, '').slice(0, 10));
                }}
                placeholder="9848011223"
                className="w-full rounded-r-xl px-3.5 py-3 text-sm font-medium text-navy-900 outline-none"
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
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-brand-500 px-5 py-3 text-sm font-bold text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-45 transition"
          >
            {isSubmitting ? (
              <span>Dispatching OTP…</span>
            ) : cooldown > 0 ? (
              <span>Resend available in {cooldown}s</span>
            ) : (
              <>
                <span>Send OTP</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 flex items-center gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 border border-slate-200">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>No passwords are used on Needora. You will verify with a 6-digit SMS code.</span>
        </div>
      </div>
    </main>
  );
}
