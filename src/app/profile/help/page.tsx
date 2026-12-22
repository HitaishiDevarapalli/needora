'use client';

import React, { useState } from 'react';
import { useAccountRecords } from '@/hooks/useAccountRecords';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';

interface Ticket {
  id: string;
  subject: string;
  description: string;
  status: 'open' | 'in_review' | 'resolved' | 'closed';
  resolution?: string | null;
  admin_resolution_notes?: string | null;
  created_at?: string;
}

const ISSUE_OPTIONS = [
  'Order / Delivery Issue',
  'Payment & Refund Issue',
  'Service Booking / Technician Issue',
  'Merchant Asked Extra Deposit',
  'Store / Partner KYC Support',
  'Account & Sign-In Issue',
  'App / Technical Bug',
  'Other Issue',
] as const;

export default function ProfileHelpPage() {
  const { records: tickets, loading, error, mutate, clearError } = useAccountRecords<Ticket>('tickets');
  const [issueType, setIssueType] = useState<string>(ISSUE_OPTIONS[0]);
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const createTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg('');
    const trimmedSubject = (subject.trim() || issueType).trim();
    const trimmedDescription = description.trim();
    if (trimmedSubject.length < 2 || trimmedDescription.length < 3) return;
    setSubmitting(true);
    try {
      const fullSubject = subject.trim() ? `[${issueType}] ${subject.trim()}` : issueType;
      if (!await mutate('POST', { subject: fullSubject, description: trimmedDescription })) return;
      setSubject('');
      setDescription('');
      setSuccessMsg('Support ticket submitted. Our Needora Admin team will review it shortly.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ProfileSubpageShell
      error={error} loading={loading}
      title="Help & Support Tickets"
      subtitle="Submit and track support tickets across open → in_review → resolved → closed lifecycle."
    >
      <form onSubmit={createTicket} className="rounded-2xl border border-[#CBD5E1] bg-[#F5F8FC] p-5 space-y-3 mb-6">
        <h3 className="text-sm font-bold text-[#142C50]">Raise a New Support Ticket</h3>
        {successMsg && (
          <p className="rounded-lg bg-[#E6E9EF] border border-[#C8CEDA] px-3.5 py-2 text-xs font-semibold text-[#0B1830]">
            {successMsg}
          </p>
        )}
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-[#0B1830]">Select Issue Type *</span>
          <select
            value={issueType}
            onChange={(e) => {
              setIssueType(e.target.value);
              if (error) clearError();
              if (successMsg) setSuccessMsg('');
            }}
            className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#142C50] outline-none focus:border-[#0B1830]"
          >
            {ISSUE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </label>
        <input
          type="text"
          minLength={2}
          maxLength={200}
          value={subject}
          onChange={(e) => {
            setSubject(e.target.value);
            if (error) clearError();
            if (successMsg) setSuccessMsg('');
          }}
          placeholder="Short issue title (optional — or leave blank to use selected issue)"
          className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#142C50] outline-none focus:border-[#0B1830]"
        />
        <textarea
          rows={3}
          required
          minLength={3}
          maxLength={5000}
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
            if (error) clearError();
            if (successMsg) setSuccessMsg('');
          }}
          placeholder="Provide complete details so Needora Admin can assist…"
          className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#142C50] outline-none focus:border-[#0B1830]"
        />
        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-[#0B1830] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0B1830] disabled:opacity-60 transition"
        >
          {submitting ? 'Submitting Ticket…' : 'Submit Support Ticket'}
        </button>
      </form>

      <div className="space-y-3">
        {!loading && tickets.length === 0 && (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F5F8FC] p-6 text-center text-xs text-[#64748B]">
            No support tickets raised yet. Submit a ticket above if you need assistance.
          </div>
        )}
        {tickets.map((t) => {
          const note = t.admin_resolution_notes || t.resolution;
          return (
            <div key={t.id} className="rounded-xl border border-[#CBD5E1] bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-[#64748B]">
                  #{t.id.slice(0, 8)}
                  {t.created_at ? ` · ${new Date(t.created_at).toLocaleDateString('en-IN')}` : ''}
                </span>
                <span className="rounded-full bg-[#E6E9EF] px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#0B1830]">
                  {t.status}
                </span>
              </div>
              <p className="mt-1 font-bold text-[#142C50]">{t.subject}</p>
              <p className="mt-1 text-xs text-[#64748B] whitespace-pre-line">{t.description}</p>
              {note && (
                <p className="mt-2 rounded-lg bg-[#E6E9EF] px-3 py-2 text-xs text-[#0B1830]">
                  Admin Note: {note}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </ProfileSubpageShell>
  );
}
