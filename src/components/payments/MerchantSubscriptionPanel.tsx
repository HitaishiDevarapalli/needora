'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, CreditCard, Loader2, Pause, Play, RefreshCw, ShieldCheck, XCircle } from 'lucide-react';

interface Plan {
  id: string;
  plan_code: string;
  name: string;
  description: string;
  price_inr: number;
  billing_interval: string;
  razorpay_plan_id?: string | null;
}

interface SubRow {
  id: string;
  plan_id: string;
  razorpay_subscription_id?: string | null;
  status: string;
  current_period_end?: string | null;
  plan?: { name?: string; price_inr?: number; billing_interval?: string };
}

type CheckoutFn = new (opts: Record<string, unknown>) => { open: () => void };

function loadRazorpayJs(): Promise<void> {
  if (typeof window !== 'undefined' && (window as unknown as { Razorpay?: CheckoutFn }).Razorpay) {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Unable to load Razorpay Checkout SDK.'));
    document.body.appendChild(s);
  });
}

export default function MerchantSubscriptionPanel({
  merchantRole,
}: {
  merchantRole: 'retailer' | 'service_provider';
}) {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [subs, setSubs] = useState<SubRow[]>([]);
  const [envStatus, setEnvStatus] = useState<{ readyForCheckout?: boolean; isTestMode?: boolean } | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/payments/subscriptions?merchantRole=${merchantRole}`, { cache: 'no-store' });
      const json = await res.json();
      setPlans(Array.isArray(json.plans) ? json.plans : []);
      setSubs(Array.isArray(json.subscriptions) ? json.subscriptions : []);
      setEnvStatus(json.envStatus || null);
    } catch {
      setError('Unable to load subscription plans right now.');
    } finally {
      setLoading(false);
    }
  }, [merchantRole]);

  useEffect(() => {
    void load();
  }, [load]);

  const subscribe = async (plan: Plan) => {
    setError('');
    setMessage('');
    setBusyId(plan.plan_code);
    try {
      const res = await fetch('/api/payments/create-subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planCode: plan.plan_code, merchantRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to start subscription.');

      if (data.freePlanActivated) {
        setMessage(`${plan.name} activated.`);
        await load();
        return;
      }

      await loadRazorpayJs();
      const RazorpayCtor = (window as unknown as { Razorpay: CheckoutFn }).Razorpay;
      const rzp = new RazorpayCtor({
        key: data.keyId,
        subscription_id: data.razorpaySubscriptionId,
        name: 'Needora B2B',
        description: `${plan.name} (${merchantRole === 'service_provider' ? 'Service Partner' : 'Retailer Partner'})`,
        prefill: data.prefill,
        handler: async (result: { razorpay_payment_id: string; razorpay_signature: string }) => {
          const verifyRes = await fetch('/api/payments/subscriptions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'verify_checkout',
              subscriptionId: data.subscriptionId,
              razorpay_payment_id: result.razorpay_payment_id,
              razorpay_signature: result.razorpay_signature,
            }),
          });
          const vJson = await verifyRes.json();
          if (!verifyRes.ok) {
            setError(vJson.error || 'Subscription verification pending webhook confirmation.');
          } else {
            setMessage('Subscription verified & active.');
          }
          await load();
        },
      });
      rzp.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start subscription.');
    } finally {
      setBusyId(null);
    }
  };

  const runLifecycle = async (subscriptionId: string, action: 'pause' | 'resume' | 'cancel' | 'refresh') => {
    setError('');
    setMessage('');
    setBusyId(subscriptionId);
    try {
      const res = await fetch('/api/payments/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, subscriptionId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Unable to update subscription.');
      setMessage(`Subscription status updated: ${json.subscription?.status || 'updated'}`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Subscription action failed.');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="p-6 flex items-center gap-2 text-xs text-slate-600">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading Razorpay subscription plans…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs">
        <div className="flex items-center gap-2 font-semibold text-navy-900">
          <CreditCard className="w-4 h-4 text-brand-500" />
          <span>Razorpay Subscriptions ({envStatus?.isTestMode ? 'Test Mode' : 'Configured'})</span>
        </div>
        <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
          <ShieldCheck className="w-4 h-4" />
          {envStatus?.readyForCheckout ? 'Gateway Ready' : 'Gateway Configuration Pending'}
        </span>
      </div>

      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700">{error}</p>}
      {message && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">{message}</p>}

      <div className="grid gap-4 sm:grid-cols-2">
        {plans.map((plan) => (
          <div key={plan.id} className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-navy-900">{plan.name}</h3>
              <p className="text-xl font-extrabold text-brand-600 mt-1">
                ₹{Number(plan.price_inr).toLocaleString('en-IN')}{' '}
                <span className="text-xs font-normal text-slate-500">/ {plan.billing_interval}</span>
              </p>
              <p className="mt-2 text-xs text-slate-600">{plan.description}</p>
            </div>
            <button
              type="button"
              disabled={busyId === plan.plan_code}
              onClick={() => void subscribe(plan)}
              className="rounded-xl bg-navy-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-navy-800 disabled:opacity-50 cursor-pointer"
            >
              {busyId === plan.plan_code ? 'Processing…' : Number(plan.price_inr) === 0 ? 'Activate Free Starter' : 'Subscribe via Razorpay'}
            </button>
          </div>
        ))}
      </div>

      {subs.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-navy-900">Your Merchant Subscriptions</h3>
          {subs.map((sub) => (
            <div key={sub.id} className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <div className="font-bold text-navy-900 flex items-center gap-2">
                  <span>{sub.plan?.name || 'Subscription'}</span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 uppercase text-[10px] font-bold">
                    {sub.status}
                  </span>
                </div>
                <div className="text-slate-500 mt-0.5">
                  {sub.razorpay_subscription_id || 'Starter Plan'}
                  {sub.current_period_end ? ` · Renews ${new Date(sub.current_period_end).toLocaleDateString()}` : ''}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busyId === sub.id}
                  onClick={() => void runLifecycle(sub.id, 'refresh')}
                  className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-semibold cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" /> Sync
                </button>
                {sub.status === 'active' && (
                  <button
                    type="button"
                    disabled={busyId === sub.id}
                    onClick={() => void runLifecycle(sub.id, 'pause')}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 font-semibold text-amber-800 cursor-pointer"
                  >
                    <Pause className="w-3 h-3" /> Pause
                  </button>
                )}
                {sub.status === 'paused' && (
                  <button
                    type="button"
                    disabled={busyId === sub.id}
                    onClick={() => void runLifecycle(sub.id, 'resume')}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 font-semibold text-emerald-800 cursor-pointer"
                  >
                    <Play className="w-3 h-3" /> Resume
                  </button>
                )}
                {['active', 'paused', 'authenticated', 'pending'].includes(sub.status) && (
                  <button
                    type="button"
                    disabled={busyId === sub.id}
                    onClick={() => void runLifecycle(sub.id, 'cancel')}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 font-semibold text-rose-700 cursor-pointer"
                  >
                    <XCircle className="w-3 h-3" /> Cancel
                  </button>
                )}
                {sub.status === 'active' && (
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Active
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
