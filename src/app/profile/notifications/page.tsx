'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, BellRing } from 'lucide-react';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';
import { pushState, turnPushOff, turnPushOn, type PushState } from '@/components/app/push';

type Notice = { id: string; title: string; message: string; read: boolean; link?: string; createdAt: string };

const PUSH_TEXT: Record<PushState, string> = {
  on: 'This device gets your updates, even when Needora is closed.',
  off: 'Get your order, booking and enquiry updates on this device, even when Needora is closed.',
  blocked: 'Notifications are blocked. Allow them for this website in your browser settings, then come back here.',
  unsupported: 'This browser cannot show notifications. Try Chrome, Edge, Firefox or Safari.',
  install: 'On an iPhone, add Needora to your Home Screen first, then turn notifications on from there.',
};

export default function ProfileNotificationsPage() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [push, setPush] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const response = await fetch('/api/notifications', { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to load notifications.');
      setNotices(data.notifications.filter((notice: Notice) => notice.title?.trim() || notice.message?.trim()));
      setError('');
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Unable to load notifications.');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    void load();
    void pushState().then(setPush).catch(() => setPush('unsupported'));
  }, []);

  const change = async () => {
    setBusy(true);
    setError('');
    try {
      setPush(push === 'on' ? await turnPushOff() : await turnPushOn());
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Notifications could not be changed.');
    } finally {
      setBusy(false);
    }
  };
  const read = async (notificationId?: string) => {
    try {
      const response = await fetch('/api/notifications', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ notificationId }) });
      if (!response.ok) throw new Error('Unable to update notifications.');
      await load();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Unable to update notifications.');
    }
  };

  const Icon = push === 'on' ? BellRing : Bell;
  return (
    <ProfileSubpageShell title="Notifications" subtitle="Updates about your orders, bookings and enquiries." error={error} loading={loading}>
      {push && (
        <section className="flex flex-wrap items-center gap-4 border-y border-[#DAE5E1] py-5">
          <Icon className="h-6 w-6 shrink-0 text-[#0B7268]" aria-hidden="true" />
          <div className="min-w-0 flex-1 basis-56">
            <h2 className="text-base font-semibold text-[#0C2422]">Notifications on this device{push === 'on' && ' are on'}</h2>
            <p className="mt-0.5 text-[15px] text-[#546C68]">{PUSH_TEXT[push]}</p>
          </div>
          {(push === 'on' || push === 'off') && (
            <button type="button" disabled={busy} onClick={() => void change()} className={`min-h-11 rounded-[10px] px-5 text-[15px] font-semibold disabled:opacity-60 ${push === 'on' ? 'border border-[#CFDDD8] text-[#0C2422] hover:border-[#0B7268]' : 'bg-[#0B7268] text-white hover:bg-[#095A54]'}`}>
              {busy ? 'One moment…' : push === 'on' ? 'Turn off' : 'Turn on'}
            </button>
          )}
          {push === 'install' && <Link href="/get-app" className="text-[15px] font-semibold text-[#0B7268] underline">How to add it</Link>}
        </section>
      )}

      {!loading && !notices.length && !error && <p className="py-10 text-[#546C68]">No notifications yet.</p>}
      {notices.some((notice) => !notice.read) && (
        <div className="flex justify-end pt-4"><button type="button" onClick={() => void read()} className="min-h-10 text-[15px] font-semibold text-[#0B7268] hover:underline">Mark all as read</button></div>
      )}
      <ul className="divide-y divide-[#E6EEEB]">
        {notices.map((notice) => (
          <li key={notice.id} className="flex gap-3 py-4">
            <span className={`mt-2 h-2 w-2 shrink-0 rounded-full ${notice.read ? '' : 'bg-[#0B7268]'}`} aria-label={notice.read ? undefined : 'New'} />
            <div className="min-w-0 flex-1">
              <p className={`text-base text-[#0C2422] ${notice.read ? 'font-medium' : 'font-semibold'}`}>{notice.title}</p>
              <p className="text-[15px] text-[#546C68]">{notice.message}</p>
              <p className="mt-1 flex flex-wrap gap-x-4 text-sm text-[#546C68]">
                {new Date(notice.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
                {notice.link?.startsWith('/') && !notice.link.startsWith('//') && <Link className="font-semibold text-[#0B7268] hover:underline" href={notice.link}>Open</Link>}
                {!notice.read && <button type="button" className="font-semibold text-[#0B7268] hover:underline" onClick={() => void read(notice.id)}>Mark as read</button>}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </ProfileSubpageShell>
  );
}
