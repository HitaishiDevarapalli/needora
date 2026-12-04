'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Bell, CheckCheck } from 'lucide-react';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';

const INITIAL_NOTIFS = [
  {
    id: 'nt-1',
    title: 'Split AC Gas Refill Booking Confirmed (₹0 Fee)',
    message: 'Sai CoolTech technician is scheduled for Tomorrow, 10:00 AM - 12:00 PM.',
    action_url: '/appointments',
    is_read: false,
    time: '12 mins ago',
  },
  {
    id: 'nt-2',
    title: 'Vijay Digitals Responded to Your Enquiry',
    message: 'Daikin 1.5T 5-Star AC ready for physical inspection at Benz Circle store.',
    action_url: '/profile/transactions',
    is_read: true,
    time: 'Yesterday',
  },
];

export default function ProfileNotificationsPage() {
  const [notifs, setNotifs] = useState(INITIAL_NOTIFS);

  return (
    <ProfileSubpageShell
      title="Notifications Center"
      subtitle="Live Supabase Realtime status alerts, appointment updates, and admin notices."
    >
      <div className="flex justify-end mb-4">
        <button
          type="button"
          onClick={() => setNotifs((prev) => prev.map((n) => ({ ...n, is_read: true })))}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-navy-900 hover:bg-slate-50"
        >
          <CheckCheck className="h-3.5 w-3.5 text-emerald-600" />
          Mark all as read
        </button>
      </div>
      <div className="space-y-3">
        {notifs.map((n) => (
          <Link
            key={n.id}
            href={n.action_url}
            onClick={() =>
              setNotifs((prev) => prev.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)))
            }
            className={`block rounded-xl border p-4 transition ${
              n.is_read ? 'border-slate-200 bg-white' : 'border-brand-300 bg-orange-50/40'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bell className={`h-4 w-4 ${n.is_read ? 'text-slate-400' : 'text-brand-500'}`} />
                <p className="font-bold text-sm text-navy-900">{n.title}</p>
              </div>
              <span className="text-[11px] text-slate-500">{n.time}</span>
            </div>
            <p className="mt-1 text-xs text-slate-600">{n.message}</p>
          </Link>
        ))}
      </div>
    </ProfileSubpageShell>
  );
}
