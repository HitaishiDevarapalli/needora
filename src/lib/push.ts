import 'server-only';
import webpush from 'web-push';
import { getSql } from '@/lib/supabase/transactions';

/** Only the browsers' own delivery services: an address sent by a browser must never point anywhere else. */
const SERVICES = /^https:\/\/(fcm\.googleapis\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)\//;
export const isPushService = (endpoint: string) => SERVICES.test(endpoint);

type Keys = { publicKey: string; privateKey: string };
let known: Keys | null = null;

/** The website's own delivery keys: from the settings when given, otherwise made once and kept in the database. */
export async function pushKeys(): Promise<Keys> {
  if (known) return known;
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (publicKey && privateKey) return (known = { publicKey, privateKey });
  const sql = getSql();
  const read = () => sql.$queryRaw<Array<{ public_key: string; private_key: string }>>`SELECT public_key, private_key FROM public.push_keys`;
  let [row] = await read();
  if (!row) {
    const made = webpush.generateVAPIDKeys();
    await sql.$executeRaw`INSERT INTO public.push_keys (public_key, private_key) VALUES (${made.publicKey}, ${made.privateKey}) ON CONFLICT DO NOTHING`;
    [row] = await read();
  }
  return (known = { publicKey: row.public_key, privateKey: row.private_key });
}

/**
 * Sends the notifications written in the last hour to the phones and browsers that asked for them.
 * Run after a response with next/server's `after`; it must never make the request itself fail.
 */
export async function deliverPushes() {
  try {
    const sql = getSql();
    // Claiming first means two requests at once never send the same notification twice.
    const waiting = await sql.$queryRaw<Array<{ title: string; message: string; action_url: string | null; endpoint: string; p256dh: string; auth: string }>>`
      WITH claimed AS (
        UPDATE public.notifications SET pushed_at = now()
        WHERE id IN (
          SELECT note.id FROM public.notifications note
          WHERE note.pushed_at IS NULL AND note.created_at > now() - interval '1 hour'
            AND EXISTS (SELECT 1 FROM public.push_subscriptions device WHERE device.user_id = note.user_id AND device.is_active)
          ORDER BY note.created_at LIMIT 200 FOR UPDATE SKIP LOCKED
        ) RETURNING user_id, title, message, action_url
      )
      SELECT claimed.title, claimed.message, claimed.action_url, device.endpoint, device.p256dh, device.auth
      FROM claimed JOIN public.push_subscriptions device ON device.user_id = claimed.user_id AND device.is_active`;
    if (!waiting.length) return;
    const { publicKey, privateKey } = await pushKeys();
    const options = {
      vapidDetails: { subject: process.env.VAPID_SUBJECT || 'https://needora-theta.vercel.app', publicKey, privateKey },
      TTL: 86400,
      timeout: 8000,
    };
    await Promise.all(waiting.filter((row) => isPushService(row.endpoint)).map(async (row) => {
      const url = row.action_url?.startsWith('/') && !row.action_url.startsWith('//') ? row.action_url : '/notifications';
      try {
        await webpush.sendNotification(
          { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
          JSON.stringify({ title: row.title, body: row.message.slice(0, 500), url }),
          options,
        );
      } catch (error) {
        // 404 and 410 mean the person turned notifications off or removed the app.
        const code = (error as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await sql.$executeRaw`UPDATE public.push_subscriptions SET is_active = false WHERE endpoint = ${row.endpoint}`;
        else console.error('Push delivery failed:', code || (error instanceof Error ? error.message : error));
      }
    }));
  } catch (error) {
    console.error('Push delivery stopped:', error instanceof Error ? error.message : error);
  }
}
