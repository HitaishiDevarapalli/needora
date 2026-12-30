/** Turning notifications on and off for this phone or browser. */
export type PushState = 'on' | 'off' | 'blocked' | 'unsupported' | 'install';

const supported = () => 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window;

async function current() {
  const registration = await navigator.serviceWorker.getRegistration();
  return (await registration?.pushManager.getSubscription()) || null;
}

export async function pushState(): Promise<PushState> {
  if (!supported()) {
    // On an iPhone, only an app added to the Home Screen may send notifications.
    return /iPhone|iPad/.test(navigator.userAgent) ? 'install' : 'unsupported';
  }
  if (Notification.permission === 'denied') return 'blocked';
  return Notification.permission === 'granted' && (await current()) ? 'on' : 'off';
}

const bytes = (key: string) => Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), (letter) => letter.charCodeAt(0));

export async function turnPushOn(): Promise<PushState> {
  // Asked first, while the browser still counts it as an answer to the tap.
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return permission === 'denied' ? 'blocked' : 'off';
  const answer = await fetch('/api/push/subscribe', { cache: 'no-store' });
  const { publicKey, error } = await answer.json();
  if (!answer.ok) throw new Error(error || 'Notifications are not available right now.');
  await navigator.serviceWorker.register('/sw.js');
  const registration = await navigator.serviceWorker.ready;
  const key = bytes(publicKey);
  const old = await registration.pushManager.getSubscription();
  const oldKey = old?.options.applicationServerKey;
  if (old && (!oldKey || String(new Uint8Array(oldKey)) !== String(key))) await old.unsubscribe();
  const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  const { endpoint, keys } = subscription.toJSON();
  const saved = await fetch('/api/push/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint, keys }) });
  if (!saved.ok) {
    await subscription.unsubscribe();
    throw new Error((await saved.json().catch(() => null))?.error || 'Notifications could not be turned on.');
  }
  return 'on';
}

/** Also run when someone signs out, so the next person on this phone never sees their notices. */
export async function turnPushOff(): Promise<PushState> {
  if (!supported()) return 'unsupported';
  const subscription = await current();
  if (subscription) {
    await fetch('/api/push/subscribe?endpoint=' + encodeURIComponent(subscription.endpoint), { method: 'DELETE' }).catch(() => null);
    await subscription.unsubscribe();
  }
  return 'off';
}
