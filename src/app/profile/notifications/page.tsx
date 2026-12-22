"use client";
import { useEffect, useState } from 'react';
import Link from 'next/link';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';

type Notice = { id: string; title: string; message: string; read: boolean; link?: string; createdAt: string };
export default function ProfileNotificationsPage() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [pushStatus, setPushStatus] = useState('Unavailable');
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
  useEffect(() => {
    if (!('Notification' in window) || !('serviceWorker' in navigator)) {
      setPushStatus('This browser does not support push notifications.');
      return;
    }
    setPushStatus(Notification.permission === 'granted' ? 'Permission granted' : Notification.permission === 'denied' ? 'Permission denied' : 'Not enabled');
  }, []);
  const enablePush = async () => {
    try {
      if (!('Notification' in window) || !('serviceWorker' in navigator)) throw new Error('Push notifications are unavailable in this browser.');
      const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!publicKey) throw new Error('Push delivery is not configured yet.');
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') throw new Error('Notification permission was not granted.');
      const registration = await navigator.serviceWorker.ready;
      const base64 = publicKey.replace(/-/g, '+').replace(/_/g, '/');
      const padding = '='.repeat((4 - (base64.length % 4)) % 4);
      const raw = atob(base64 + padding);
      const applicationServerKey = Uint8Array.from(raw, character => character.charCodeAt(0));
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey,
      });
      const json = subscription.toJSON();
      const response = await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          endpoint: subscription.endpoint,
          keys: { p256dh: json.keys?.p256dh || '', auth: json.keys?.auth || '' },
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to save push subscription.');
      setPushStatus('Push notifications enabled');
    } catch (pushError) {
      setPushStatus(pushError instanceof Error ? pushError.message : 'Unable to enable push notifications.');
    }
  };
  const read = async (notificationId?: string) => {
    try {
      const response = await fetch('/api/notifications', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ notificationId }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to mark notifications as read.');
      await load();
    } catch (error) { setError(error instanceof Error ? error.message : 'Unable to update notifications.'); }
  };
  return <ProfileSubpageShell title="Notifications" subtitle="Your appointment updates, quotes and account notices." error={error} loading={loading}>
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <button onClick={() => void read()} className="rounded-lg border px-4 py-2 text-sm">Mark all as read</button>
      <button type="button" onClick={() => void enablePush()} className="rounded-lg bg-[#0B1830] px-4 py-2 text-sm font-semibold text-white">
        Enable browser push
      </button>
      <span className="text-xs text-[#64748B]">{pushStatus}</span>
    </div>
    {!loading && !notices.length && <p>No notifications yet.</p>}
    <div className="space-y-3">{notices.map(notice => <article key={notice.id} className={`rounded-xl border p-4 ${notice.read ? '' : 'bg-[#EAF3FF]'}`}>
      <p className="font-bold">{notice.title}</p><p className="text-sm">{notice.message}</p>
      <p className="mt-2 text-xs text-slate-500">{new Date(notice.createdAt).toLocaleString()}</p>
      {!notice.read && <button className="mt-2 text-sm underline" onClick={() => void read(notice.id)}>Mark read</button>}
      {notice.link?.startsWith('/') && !notice.link.startsWith('//') && <Link className="ml-4 text-sm underline" href={notice.link}>View update</Link>}
    </article>)}</div>
  </ProfileSubpageShell>;
}
