import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';

const EXTENSIONS = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
} as const;
type UploadType = keyof typeof EXTENSIONS;

const schema = z.object({
  mimeType: z.enum(Object.keys(EXTENSIONS) as [UploadType, ...UploadType[]]),
  size: z.number().int().min(1).max(50 * 1024 * 1024),
  purpose: z.enum(['image', 'avatar', 'kyc']).default('image'),
});

/** Lets the browser send one file straight to Supabase Storage, into the signed-in person's own folder. */
export async function POST(request: Request) {
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in before uploading.' }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Choose a supported file within the upload limit.' }, { status: 400 });
  }
  const { mimeType, size, purpose } = parsed.data;
  const video = mimeType.startsWith('video/');
  if (video && purpose !== 'image') return NextResponse.json({ error: 'Choose an image or a PDF.' }, { status: 400 });
  if (mimeType === 'application/pdf' && purpose !== 'kyc') {
    return NextResponse.json({ error: 'PDF files are accepted only for private verification documents.' }, { status: 400 });
  }
  if (!video && size > 10 * 1024 * 1024) {
    return NextResponse.json({ error: 'Files must be 10 MB or smaller.' }, { status: 400 });
  }

  const bucket =
    purpose === 'kyc' ? 'verification-docs' : purpose === 'avatar' ? 'user-avatars' : video ? 'reels-videos' : 'product-images';
  const storageKey = `${session.userId}/${randomUUID()}.${EXTENSIONS[mimeType]}`;
  const database = getSupabaseServiceClient();
  if (!database) return NextResponse.json({ error: 'Storage unavailable.' }, { status: 503 });
  const result = await database.storage.from(bucket).createSignedUploadUrl(storageKey);
  if (result.error) return NextResponse.json({ error: 'Unable to authorize upload.' }, { status: 503 });
  return NextResponse.json({
    bucket,
    storageKey,
    token: result.data.token,
    url: purpose === 'kyc' ? null : database.storage.from(bucket).getPublicUrl(storageKey).data.publicUrl,
  });
}
