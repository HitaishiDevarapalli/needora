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

export default function ProfileHelpPage() {
  const { records: tickets, loading, error, mutate, clearError } = useAccountRecords<Ticket>('tickets');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const createTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg('');
    const trimmedSubject = subject.trim();
    const trimmedDescription = description.trim();
    if (trimmedSubject.length < 2 || trimmedDescription.length < 3) return;
    setSubmitting(true);
    try {
      if (!await mutate('POST', { subject: trimmedSubject, description: trimmedDescription })) return;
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
      <form onSubmit={createTicket} className="rounded-2xl border border-[#e5e7df] bg-[#faf9f5] p-5 space-y-3 mb-6">
        <h3 className="text-sm font-bold text-[#182b2a]">Raise a New Support Ticket</h3>
        {successMsg && (
          <p className="rounded-lg bg-[#e6efe8] border border-[#c8dacd] px-3.5 py-2 text-xs font-semibold text-[#183f36]">
            {successMsg}
          </p>
        )}
        <input
          type="text"
          required
          minLength={2}
          maxLength={200}
          value={subject}
          onChange={(e) => {
            setSubject(e.target.value);
            if (error) clearError();
            if (successMsg) setSuccessMsg('');
          }}
          placeholder="Issue summary (e.g., Merchant asked extra booking deposit)"
          className="w-full rounded-xl border border-[#dce1d2] bg-white px-3.5 py-2.5 text-sm text-[#182b2a] outline-none focus:border-[#183f36]"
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
          className="w-full rounded-xl border border-[#dce1d2] bg-white px-3.5 py-2.5 text-sm text-[#182b2a] outline-none focus:border-[#183f36]"
        />
        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-[#183f36] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#13322b] disabled:opacity-60 transition"
        >
          {submitting ? 'Submitting Ticket…' : 'Submit Support Ticket'}
        </button>
      </form>

      <div className="space-y-3">
        {!loading && tickets.length === 0 && (
          <div className="rounded-xl border border-dashed border-[#dce1d2] bg-[#faf9f5] p-6 text-center text-xs text-[#687761]">
            No support tickets raised yet. Submit a ticket above if you need assistance.
          </div>
        )}
        {tickets.map((t) => {
          const note = t.admin_resolution_notes || t.resolution;
          return (
            <div key={t.id} className="rounded-xl border border-[#e5e7df] bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-[#687761]">
                  #{t.id.slice(0, 8)}
                  {t.created_at ? ` · ${new Date(t.created_at).toLocaleDateString('en-IN')}` : ''}
                </span>
                <span className="rounded-full bg-[#e6efe8] px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#183f36]">
                  {t.status}
                </span>
              </div>
              <p className="mt-1 font-bold text-[#182b2a]">{t.subject}</p>
              <p className="mt-1 text-xs text-[#687761] whitespace-pre-line">{t.description}</p>
              {note && (
                <p className="mt-2 rounded-lg bg-[#e6efe8] px-3 py-2 text-xs text-[#183f36]">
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
