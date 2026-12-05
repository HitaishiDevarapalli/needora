'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  CreditCard,
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  XCircle,
  Clock,
  AlertTriangle,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { openRazorpayCheckout } from '@/lib/razorpayCheckout';

interface MerchantSubscriptionPanelProps {
  merchantRole: 'retailer' | 'service_provider';
}

export default function MerchantSubscriptionPanel({
  merchantRole,
}: MerchantSubscriptionPanelProps) {
  const [plans, setPlans] = useState<any[]>([]);
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [dbConnected, setDbConnected] = useState<boolean | null>(null);
  const [envStatus, setEnvStatus] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'info' | 'success' | 'error'; text: string } | null>(null);

  const loadSubscriptions = useCallback(() => {
    setLoading(true);
    fetch(`/api/payments/subscriptions?role=${merchantRole}`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => {
        setDbConnected(Boolean(json.dbConnected));
        setEnvStatus(json.envStatus || null);
        setPlans(Array.isArray(json.plans) ? json.plans : []);
        setSubscriptions(Array.isArray(json.subscriptions) ? json.subscriptions : []);
      })
      .catch(() => setDbConnected(false))
      .finally(() => setLoading(false));
  }, [merchantRole]);

  useEffect(() => {
    loadSubscriptions();
  }, [loadSubscriptions]);

  const activeOrRecentSub = subscriptions[0] || null;

  const handleSubscribePlan = async (plan: any) => {
    setBanner(null);
    setBusyAction(`sub_${plan.plan_code}`);
    try {
      const res = await fetch('/api/payments/create-subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planCode: plan.plan_code,
          merchantRole,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setBanner({ type: 'error', text: json.error || 'Unable to initiate subscription.' });
        return;
      }

      if (json.freePlanActivated) {
        setBanner({ type: 'success', text: `${plan.name} plan activated (₹0 free tier).` });
        loadSubscriptions();
        return;
      }

      await openRazorpayCheckout({
        key: json.keyId,
        name: 'Needora Partner Billing',
        description: `${plan.name} (${plan.billing_interval})`,
        subscription_id: json.razorpaySubscriptionId,
        prefill: json.prefill,
        onSuccess: async (rzpRes) => {
          setBusyAction('verifying');
          setBanner({ type: 'info', text: 'Verifying Razorpay subscription signature & status...' });
          const vRes = await fetch('/api/payments/subscriptions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'verify_callback',
              razorpay_subscription_id: rzpRes.razorpay_subscription_id || json.razorpaySubscriptionId,
              razorpay_payment_id: rzpRes.razorpay_payment_id,
              razorpay_signature: rzpRes.razorpay_signature,
              amountInr: plan.price_inr,
            }),
          });
          const vJson = await vRes.json();
          if (vRes.ok && vJson.verified) {
            setBanner({
              type: 'success',
              text: `Subscription status verified from Razorpay: ${String(vJson.status).toUpperCase()}.`,
            });
          } else {
            setBanner({
              type: 'error',
              text: vJson.error || 'Subscription verification pending webhook confirmation.',
            });
          }
          setBusyAction(null);
          loadSubscriptions();
        },
        onFailure: (err) => {
          setBanner({ type: 'error', text: err.description || 'Razorpay subscription checkout failed.' });
        },
        onDismiss: () => {
          setBanner({
            type: 'info',
            text: 'Subscription mandate window closed. Paid benefits remain inactive until verified payment.',
          });
        },
      });
    } catch {
      setBanner({ type: 'error', text: 'Subscription request failed.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleLifecycleAction = async (subId: string, action: 'cancel' | 'pause' | 'resume') => {
    setBusyAction(`${action}_${subId}`);
    setBanner(null);
    try {
      const res = await fetch('/api/payments/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, subscriptionId: subId }),
      });
      const json = await res.json();
      if (!res.ok) {
        setBanner({ type: 'error', text: json.error || `Unable to ${action} subscription.` });
      } else {
        setBanner({
          type: 'success',
          text: `Subscription updated cleanly: ${String(json.status).toUpperCase()}`,
        });
        loadSubscriptions();
      }
    } catch {
      setBanner({ type: 'error', text: `Failed to ${action} subscription.` });
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="space-y-6">
      {banner && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-bold flex items-center gap-2 ${
            banner.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : banner.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-900'
              : 'border-indigo-200 bg-indigo-50 text-[#101A43]'
          }`}
        >
          {banner.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : banner.type === 'error' ? (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          ) : (
            <Clock className="h-4 w-4 shrink-0" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      {envStatus && !envStatus.readyForCheckout && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950 font-semibold">
          Missing Razorpay server environment variables ({(envStatus.missing || []).join(', ')}). Configure them in `.env.local` / Vercel for live Test Mode subscription charges.
        </div>
      )}

      {/* Current Subscription Status Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Current {merchantRole === 'service_provider' ? 'Service Partner' : 'Retailer Partner'} Subscription
            </p>
            <h2 className="text-lg font-extrabold text-navy-900 mt-0.5">
              {activeOrRecentSub?.subscription_plans?.name || 'No Active Paid Subscription Yet'}
            </h2>
            {activeOrRecentSub && (
              <p className="text-xs text-slate-600 mt-1 space-x-2">
                <span className="font-mono">{activeOrRecentSub.razorpay_subscription_id || activeOrRecentSub.id}</span>
                {activeOrRecentSub.next_billing_at && (
                  <span>
                    · Next Renewal: {new Date(activeOrRecentSub.next_billing_at).toLocaleDateString('en-IN')}
                  </span>
                )}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeOrRecentSub && (
              <span
                className={`rounded-full px-3 py-1 text-xs font-extrabold uppercase ${
                  activeOrRecentSub.status === 'active'
                    ? 'bg-emerald-100 text-emerald-800'
                    : activeOrRecentSub.status === 'paused' || activeOrRecentSub.status === 'pending'
                    ? 'bg-amber-100 text-amber-800'
                    : activeOrRecentSub.status === 'cancelled' || activeOrRecentSub.status === 'halted'
                    ? 'bg-red-100 text-red-700'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {activeOrRecentSub.status}
              </span>
            )}
            <button
              type="button"
              onClick={loadSubscriptions}
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-navy-900 hover:bg-slate-50 inline-flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
          </div>
        </div>

        {activeOrRecentSub && (
          <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100">
            {activeOrRecentSub.status === 'active' && activeOrRecentSub.razorpay_subscription_id && (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handleLifecycleAction(activeOrRecentSub.id, 'pause')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900 cursor-pointer"
              >
                <PauseCircle className="h-4 w-4" /> Pause Subscription
              </button>
            )}
            {activeOrRecentSub.status === 'paused' && activeOrRecentSub.razorpay_subscription_id && (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handleLifecycleAction(activeOrRecentSub.id, 'resume')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
              >
                <PlayCircle className="h-4 w-4" /> Resume Subscription
              </button>
            )}
            {(activeOrRecentSub.status === 'active' ||
              activeOrRecentSub.status === 'authenticated' ||
              activeOrRecentSub.status === 'paused' ||
              activeOrRecentSub.status === 'pending') && (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handleLifecycleAction(activeOrRecentSub.id, 'cancel')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700 cursor-pointer"
              >
                <XCircle className="h-4 w-4" /> Cancel Subscription
              </button>
            )}
          </div>
        )}
      </div>

      {/* Subscription Plans Grid */}
      {loading ? (
        <div className="p-8 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin text-[#FF681E]" /> Loading subscription plans...
        </div>
      ) : dbConnected === false || plans.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-xs text-slate-600">
          Connect Supabase and run Migration `009_razorpay_payments_subscriptions.sql` to manage live B2B subscription plans.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-4">
          {plans.map((p) => {
            const isCurrentActive =
              activeOrRecentSub?.plan_id === p.id && activeOrRecentSub?.status === 'active';
            const needsRazorpayPlanId = Number(p.price_inr) > 0 && !p.configuredRazorpayPlanId;
            return (
              <div
                key={p.id}
                className={`rounded-2xl border p-5 flex flex-col justify-between bg-white ${
                  isCurrentActive ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'border-slate-200'
                }`}
              >
                <div>
                  <h3 className="font-extrabold text-navy-900">{p.name}</h3>
                  <p className="mt-2 text-2xl font-extrabold text-indigo-700">
                    ₹{Number(p.price_inr).toLocaleString('en-IN')}
                    <span className="text-xs font-semibold text-slate-500">/{p.billing_interval}</span>
                  </p>
                  <p className="mt-2 text-xs text-slate-600 leading-relaxed">{p.description}</p>
                  <p className="mt-2 text-[11px] font-semibold text-slate-500">
                    Up to {p.max_products} items · {p.max_reels} reels
                    {p.has_pos_ingestion ? ' · POS Referrals' : ''}
                  </p>
                  {needsRazorpayPlanId && (
                    <p className="mt-2 text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1">
                      Set Razorpay Plan ID (`plan_...`) in `subscription_plans.razorpay_plan_id` or `RAZORPAY_PLAN_{p.plan_code.toUpperCase()}`
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  disabled={busyAction !== null || isCurrentActive}
                  onClick={() => void handleSubscribePlan(p)}
                  className={`mt-5 w-full inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer disabled:opacity-60 ${
                    isCurrentActive
                      ? 'bg-emerald-600 text-white'
                      : 'bg-navy-900 hover:bg-[#FF681E] text-white'
                  }`}
                >
                  <CreditCard className="h-3.5 w-3.5" />
                  {busyAction === `sub_${p.plan_code}`
                    ? 'Starting...'
                    : isCurrentActive
                    ? 'Active Plan'
                    : Number(p.price_inr) === 0
                    ? 'Select Free Tier'
                    : 'Subscribe via Razorpay'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
