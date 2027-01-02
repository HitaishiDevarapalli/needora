import { getSupabaseBrowserClient } from '@/lib/supabase/browser';

export interface SentFile { bucket: string; storageKey: string; url: string }

/** Sends a photo or a video straight to storage, so its size isn't limited by the website's server. */
export async function sendFile(file: File): Promise<SentFile> {
  const response = await fetch('/api/media/sign', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mimeType: file.type, size: file.size }) });
  const permit = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(permit.error || 'We couldn’t start the upload.');
  const client = getSupabaseBrowserClient();
  if (!client) throw new Error('File storage is unavailable right now. Please try again.');
  const sent = await client.storage.from(permit.bucket).uploadToSignedUrl(permit.storageKey, permit.token, file, { contentType: file.type, cacheControl: '31536000' });
  if (sent.error) throw new Error('The upload didn’t finish. Check your connection and try again.');
  return { bucket: permit.bucket, storageKey: permit.storageKey, url: permit.url };
}
/** For a file that was sent but then not used. */
export const dropFile = (file: SentFile) => fetch('/api/media/upload', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(file) }).catch(() => undefined);
