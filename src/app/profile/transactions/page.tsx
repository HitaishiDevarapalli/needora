'use client';

import React from 'react';
import { useAccountRecords } from '@/hooks/useAccountRecords';
import { ShieldCheck } from 'lucide-react';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';

export default function ProfileTransactionsPage() {
  const { records, error, loading } = useAccountRecords<Record<string, any>>('transactions');
  const transactions = records.map(row => ({
    id: row.id, type: row.transaction_type.replaceAll('_', ' '), merchant: row.merchant_name,
    summary: row.summary_title, amount: '₹' + Number(row.amount_inr).toLocaleString('en-IN'),
    settlement: row.settlement_mode, date: new Date(row.created_at).toLocaleString(),
  }));
  return (
    <ProfileSubpageShell
      error={error} loading={loading}
      title="My Transactions & Enquiry Ledger"
      subtitle="Zero-Commission audit trail of store enquiries, ₹0 service bookings, and POS receipts."
    >
      <div className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
        <ShieldCheck className="h-4 w-4 shrink-0" />
        Needora charges ₹0 platform fees and ₹0 advance deposits. Every payment settles directly with your local merchant.
      </div>

      <div className="space-y-3">
        {transactions.map((txn) => (
          <div key={txn.id} className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-slate-500">{txn.id}</span>
                <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-navy-900">
                  {txn.type}
                </span>
              </div>
              <p className="mt-1 font-bold text-navy-900">{txn.summary}</p>
              <p className="text-xs text-slate-500">{txn.merchant} · {txn.date}</p>
              <p className="mt-1 text-xs font-medium text-slate-600">{txn.settlement}</p>
            </div>
            <span className="shrink-0 rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800">
              {txn.amount}
            </span>
          </div>
        ))}
      </div>
    </ProfileSubpageShell>
  );
}
