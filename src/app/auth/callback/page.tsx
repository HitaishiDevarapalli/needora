'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { AlertCircle, Loader2, ShieldCheck } from 'lucide-react';
import NeedoraLogo from '@/components/NeedoraLogo';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';

function AuthCallbackInner() {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function finalizeOAuth() {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        if (active) setError('Authentication service is not configured.');
        return;
      }

      const { data, error: sessErr } = await supabase.auth.getSession();
      if (sessErr || !data.session?.access_token) {
        if (active) setError('Google OAuth session expired or cancelled. Please try signing in again.');
        return;
      }

      const portal = params.get('portal') || 'customer';
      const next = params.get('next') || '';

      const res = await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'supabase_sync',
          accessToken: data.session.access_token,
          requestedRole: portal,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        await supabase.auth.signOut().catch(() => {});
        if (active) setError(json.error || 'Access denied for this portal.');
        return;
      }

      if (json.requiresMfa) {
        router.replace(`/admin/mfa-challenge?next=${encodeURIComponent(next || '/admin/dashboard')}`);
        return;
      }

      // Merchant OAuth sign-in requires verified mobile + approved application
      if (portal === 'retailer_partner' || portal === 'service_provider') {
        if (json.requiresPhoneVerification) {
          router.replace(`/auth/login?verifyMobile=1&portal=${portal}`);
          return;
        }
        const status =
          portal === 'retailer_partner' ? json.session?.retailerStatus : json.session?.serviceStatus;
        if (status !== 'approved') {
          router.replace(
            status === 'pending' || status === 'rejected' || status === 'suspended'
              ? `/profile/become-merchant?type=${portal === 'retailer_partner' ? 'retailer' : 'service'}&status=${status}`
              : portal === 'retailer_partner'
                ? '/partner/retailer'
                : '/merchant/onboard/service-provider'
          );
          return;
        }
      }

      router.replace(next || json.redirectTo || '/customer');
    }

    finalizeOAuth();
    return () => {
      active = false;
    };
  }, [params, router]);

  return (
    <main className="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm text-center">
        <div className="flex justify-center">
          <NeedoraLogo />
        </div>
        {error ? (
          <div className="mt-6 space-y-4">
            <div className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700 text-left">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <Link
              href="/auth/login"
              className="block w-full rounded-xl bg-navy-900 px-5 py-3 text-sm font-bold text-white hover:bg-navy-800"
            >
              Return to Centralized Sign In
            </Link>
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            <Loader2 className="mx-auto h-7 w-7 animate-spin text-brand-500" />
            <h1 className="text-lg font-extrabold text-navy-900">Verifying Role &amp; Session</h1>
            <p className="text-xs text-slate-600 flex items-center justify-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Checking Needora database roles &amp; merchant approval status…
            </p>
          </div>
        )}
      </div>
    </main>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
      <AuthCallbackInner />
    </Suspense>
  );
}
