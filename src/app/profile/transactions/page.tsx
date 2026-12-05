'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CreditCard, ShieldCheck, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';

export default function ProfileTransactionsPage() {
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [payments, setPayments] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);

  useEffect(() => {
    fetch('/api/payments/history', { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => {
        setAuthenticated(Boolean(json.authenticated));
        setPayments(Array.isArray(json.payments) ? json.payments : []);
        setTransactions(Array.isArray(json.transactions) ? json.transactions : []);
      })
      .catch(() => setAuthenticated(false))
      .finally(() => setLoading(false));
  }, []);

  return (
    <ProfileSubpageShell
      title="My Transactions & Payment History"
      subtitle="Live database ledger of Razorpay Test Mode product payments, subscription charges, and customer enquiries."
    >
      <div className="mb-5 flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-xs font-bold text-[#101A43]">
        <ShieldCheck className="h-4 w-4 shrink-0 text-[#FF681E]" />
        Every Razorpay order and capture status is verified server-side via HMAC SHA-256 signatures and webhook audit records.
      </div>

      {!loading && authenticated === false && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-center space-y-3">
          <p className="text-sm font-bold text-[#101A43]">Sign in to view your live payment history</p>
          <Link
            href="/login"
            className="inline-block rounded-xl bg-[#FF681E] px-4 py-2 text-xs font-bold text-white"
          >
            Sign In &rarr;
          </Link>
        </div>
      )}

      {!loading && authenticated && payments.length === 0 && transactions.length === 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-600">
          No payments or transactions recorded on your account yet.
        </div>
      )}

      <div className="space-y-3">
        {payments.map((p) => {
          const isPaid = p.status === 'captured' || p.status === 'paid';
          const isFailed = p.status === 'failed';
          return (
            <div
              key={p.id}
              className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <CreditCard className="h-4 w-4 text-[#FF681E]" />
                  <span className="font-mono text-xs font-bold text-slate-600">
                    {p.razorpay_payment_id || p.razorpay_order_id || p.id.slice(0, 8)}
                  </span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-[#101A43]">
                    {p.payment_method || p.gateway || 'razorpay'}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      isPaid
                        ? 'bg-emerald-100 text-emerald-800'
                        : isFailed
                        ? 'bg-red-100 text-red-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {isPaid ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : isFailed ? (
                      <AlertCircle className="h-3 w-3" />
                    ) : (
                      <Clock className="h-3 w-3" />
                    )}
                    {p.status}
                  </span>
                </div>
                <p className="mt-1 font-bold text-[#101A43] text-sm">
                  {p.metadata?.orderNumber
                    ? `Order #${p.metadata.orderNumber}`
                    : p.subscription_id
                    ? 'Merchant Subscription Billing'
                    : 'Razorpay Payment'}
                </p>
                {p.failure_reason && (
                  <p className="text-xs text-red-700 mt-0.5">Reason: {p.failure_reason}</p>
                )}
                <p className="text-xs text-slate-500 mt-0.5">
                  {new Date(p.created_at).toLocaleString('en-IN')}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-[#F0EEFF] px-3.5 py-1.5 text-sm font-extrabold text-[#101A43]">
                ₹{Number(p.amount_inr || 0).toLocaleString('en-IN')} {p.currency || 'INR'}
              </span>
            </div>
          );
        })}

        {transactions.map((txn) => (
          <div
            key={txn.id}
            className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
          >
            <div>
              <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-[#101A43]">
                {txn.transaction_type}
              </span>
              <p className="mt-1 font-bold text-[#101A43] text-sm">{txn.summary_title}</p>
              <p className="text-xs text-slate-500">
                {txn.merchant_name} · {txn.settlement_mode}
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800">
              ₹{Number(txn.amount_inr || 0).toLocaleString('en-IN')}
            </span>
          </div>
        ))}
      </div>
    </ProfileSubpageShell>
  );
}
