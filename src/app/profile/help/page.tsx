'use client';

import React, { useState } from 'react';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';

interface Ticket {
  id: string;
  subject: string;
  description: string;
  status: 'open' | 'in_review' | 'resolved' | 'closed';
  resolution?: string;
}

export default function ProfileHelpPage() {
  const [tickets, setTickets] = useState<Ticket[]>([
    {
      id: 'TKT-1042',
      subject: 'Update doorstep appointment landmark in Hanamkonda',
      description: 'Requested technician to call upon reaching Chowrasta signal.',
      status: 'resolved',
      resolution: 'Landmark updated in appointment_status_logs and shared with assigned technician.',
    },
  ]);
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');

  const createTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim()) return;
    setTickets((prev) => [
      {
        id: `TKT-${Math.floor(1100 + Math.random() * 8800)}`,
        subject: subject.trim(),
        description: description.trim(),
        status: 'open',
      },
      ...prev,
    ]);
    setSubject('');
    setDescription('');
  };

  return (
    <ProfileSubpageShell
      title="Help & Support Tickets"
      subtitle="Submit and track support tickets across open → in_review → resolved → closed lifecycle."
    >
      <form onSubmit={createTicket} className="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-3 mb-6">
        <h3 className="text-sm font-bold text-navy-900">Raise a New Support Ticket</h3>
        <input
          type="text"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Issue summary (e.g., Merchant asked extra booking deposit)"
          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
        />
        <textarea
          rows={3}
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Provide complete details so Needora Admin can assist…"
          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-navy-900"
        />
        <button
          type="submit"
          className="rounded-xl bg-brand-500 px-5 py-2.5 text-xs font-bold text-white hover:bg-brand-600"
        >
          Submit Support Ticket
        </button>
      </form>

      <div className="space-y-3">
        {tickets.map((t) => (
          <div key={t.id} className="rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-bold text-slate-500">{t.id}</span>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold uppercase text-navy-900">
                {t.status}
              </span>
            </div>
            <p className="mt-1 font-bold text-navy-900">{t.subject}</p>
            <p className="mt-1 text-xs text-slate-600">{t.description}</p>
            {t.resolution && (
              <p className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                Admin Note: {t.resolution}
              </p>
            )}
          </div>
        ))}
      </div>
    </ProfileSubpageShell>
  );
}
