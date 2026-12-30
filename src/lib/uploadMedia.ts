'use client';

import { getSupabaseBrowserClient } from '@/lib/supabase/browser';

export type UploadPurpose = 'image' | 'avatar' | 'kyc';
export interface UploadedMedia {
  url: string;
  storageKey: string;
}

const MB = 1024 * 1024;
/** Vercel refuses requests above about 4.5 MB, so bigger files go straight to Supabase Storage. */
const SERVER_LIMIT = 4 * MB;
const FILE_LIMIT = 10 * MB;
const TYPE_BY_EXTENSION: Record<string, string> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

/** A phone photo becomes a readable JPEG of a megabyte or two. Returns null if the browser cannot open it. */
async function toJpeg(file: File): Promise<File | null> {
  try {
    const picture = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, 2600 / Math.max(picture.width, picture.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(picture.width * scale);
    canvas.height = Math.round(picture.height * scale);
    const context = canvas.getContext('2d');
    if (!context) return null;
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(picture, 0, 0, canvas.width, canvas.height);
    picture.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
    return blob && new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
  } catch {
    return null;
  }
}

async function readReply(response: Response, fallback: string) {
  const body = await response.json().catch(() => null);
  if (response.ok && body) return body;
  if (response.status === 401) throw new Error('Your session has ended. Sign in again, then upload the file.');
  if (response.status === 413) throw new Error('That file is too large. Choose one under 10 MB.');
  throw new Error(body?.error || fallback);
}

export async function uploadMedia(original: File, purpose: UploadPurpose): Promise<UploadedMedia> {
  const allowed = purpose === 'kyc' ? 'a PDF, JPG, PNG or WebP file' : 'a JPG, PNG or WebP image';
  let file = original;
  let type = file.type || TYPE_BY_EXTENSION[file.name.split('.').pop()?.toLowerCase() || ''] || '';
  const known = Object.values(TYPE_BY_EXTENSION).includes(type) && (purpose === 'kyc' || type !== 'application/pdf');

  // The private document store takes PDF, JPG and PNG, so WebP documents are converted too.
  if (type.startsWith('image/') && (!known || file.size > SERVER_LIMIT || (purpose === 'kyc' && type === 'image/webp'))) {
    const jpeg = await toJpeg(file);
    if (jpeg) {
      file = jpeg;
      type = jpeg.type;
    } else if (!known) throw new Error(`Choose ${allowed}.`);
  } else if (!known) throw new Error(`Choose ${allowed}.`);

  if (!file.size) throw new Error('That file is empty. Choose another one.');
  if (file.size > FILE_LIMIT) throw new Error('That file is too large. Choose one under 10 MB.');

  if (file.size <= SERVER_LIMIT) {
    const body = new FormData();
    body.append('file', file);
    body.append('purpose', purpose);
    const saved = await readReply(await fetch('/api/media/upload', { method: 'POST', body }), 'Unable to upload the file.');
    return { url: saved.url || '', storageKey: saved.storageKey };
  }

  const permit = await readReply(
    await fetch('/api/media/sign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mimeType: type, size: file.size, purpose }),
    }),
    'Unable to upload the file.'
  );
  const client = getSupabaseBrowserClient();
  if (!client) throw new Error('File storage is unavailable right now. Please try again shortly.');
  const sent = await client.storage.from(permit.bucket).uploadToSignedUrl(permit.storageKey, permit.token, file, { contentType: type, cacheControl: purpose === 'kyc' ? '3600' : '31536000' });
  if (sent.error) throw new Error('Unable to upload the file. Check your connection and try again.');
  return { url: permit.url || '', storageKey: permit.storageKey };
}
