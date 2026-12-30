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
      title="Help and support"
      subtitle="Tell us what’s wrong and follow our reply here."
    >
      <form onSubmit={createTicket} className="mb-9 max-w-xl space-y-4">
        <h2 className="text-lg font-bold">Send us a message</h2>
        {successMsg && (
          <p className="rounded-lg bg-[#E3F1EC] border border-[#CFDDD8] px-3.5 py-2 text-[15px] font-semibold text-[#062B2A]">
            {successMsg}
          </p>
        )}
        <label className="block space-y-1">
          <span className="text-[15px] font-semibold">What is it about?</span>
          <select
            value={issueType}
            onChange={(e) => {
              setIssueType(e.target.value);
              if (error) clearError();
              if (successMsg) setSuccessMsg('');
            }}
            className="w-full rounded-xl border border-[#CFDDD8] bg-white px-3.5 py-3 text-base text-[#0A3B39] outline-none focus:border-[#0B7268]"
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
          placeholder="Title (optional)"
          aria-label="Title (optional)"
          className="w-full rounded-xl border border-[#CFDDD8] bg-white px-3.5 py-3 text-base text-[#0A3B39] outline-none focus:border-[#0B7268]"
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
          placeholder="Tell us what happened"
          aria-label="Tell us what happened"
          className="w-full rounded-xl border border-[#CFDDD8] bg-white px-3.5 py-3 text-base text-[#0A3B39] outline-none focus:border-[#0B7268]"
        />
        <button
          type="submit"
          disabled={submitting}
          className="min-h-11 rounded-xl bg-[#0B7268] px-6 font-semibold text-white hover:bg-[#095A54] disabled:opacity-60"
        >
          {submitting ? 'Sending…' : 'Send message'}
        </button>
      </form>

      <div className="space-y-3">
        {!loading && tickets.length === 0 && (
          <div className="text-[#546C68]">
            You haven’t sent us any messages yet.
          </div>
        )}
        {tickets.map((t) => {
          const note = t.admin_resolution_notes || t.resolution;
          return (
            <div key={t.id} className="rounded-xl border border-[#CFDDD8] bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[15px] font-bold text-[#546C68]">
                  #{t.id.slice(0, 8)}
                  {t.created_at ? ` · ${new Date(t.created_at).toLocaleDateString('en-IN')}` : ''}
                </span>
                <span className="rounded-full bg-[#E3F1EC] px-2.5 py-0.5 text-sm font-semibold capitalize text-[#062B2A]">
                  {t.status}
                </span>
              </div>
              <p className="mt-1 font-bold text-[#0A3B39]">{t.subject}</p>
              <p className="mt-1 text-[15px] text-[#546C68] whitespace-pre-line">{t.description}</p>
              {note && (
                <p className="mt-2 rounded-lg bg-[#E3F1EC] px-3 py-2 text-[15px] text-[#062B2A]">
                  Our reply: {note}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </ProfileSubpageShell>
  );
}
