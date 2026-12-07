"use client";
import { useEffect, useState } from 'react';
import Link from 'next/link';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';

type Notice = { id: string; title: string; message: string; read: boolean; link?: string; createdAt: string };
export default function ProfileNotificationsPage() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const load = async () => {
    try {
      const response = await fetch('/api/notifications', { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to load notifications.');
      setNotices(data.notifications); setError('');
    } catch (error) { setError(error instanceof Error ? error.message : 'Unable to load notifications.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);
  const read = async (notificationId?: string) => {
    try {
      const response = await fetch('/api/notifications', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ notificationId }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to mark notifications as read.');
      await load();
    } catch (error) { setError(error instanceof Error ? error.message : 'Unable to update notifications.'); }
  };
  return <ProfileSubpageShell title="Notifications" subtitle="Your appointment updates, quotes and account notices." error={error} loading={loading}>
    <button onClick={() => void read()} className="mb-4 rounded-lg border px-4 py-2 text-sm">Mark all as read</button>
    {!loading && !notices.length && <p>No notifications yet.</p>}
    <div className="space-y-3">{notices.map(notice => <article key={notice.id} className={`rounded-xl border p-4 ${notice.read ? '' : 'bg-orange-50'}`}>
      <p className="font-bold">{notice.title}</p><p className="text-sm">{notice.message}</p>
      <p className="mt-2 text-xs text-slate-500">{new Date(notice.createdAt).toLocaleString()}</p>
      {!notice.read && <button className="mt-2 text-sm underline" onClick={() => void read(notice.id)}>Mark read</button>}
      {notice.link?.startsWith('/') && !notice.link.startsWith('//') && <Link className="ml-4 text-sm underline" href={notice.link}>View update</Link>}
    </article>)}</div>
  </ProfileSubpageShell>;
}
