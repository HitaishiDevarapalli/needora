import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';

const EXTENSIONS_BY_MIME: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
};

const MIME_BY_EXT: Record<string, string> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  mp4: 'video/mp4',
  webm: 'video/webm',
};

export async function POST(request: Request) {
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const database = getSupabaseServiceClient();
  if (!database) return NextResponse.json({ error: 'Storage unavailable.' }, { status: 503 });
  try {
    const form = await request.formData();
    const file = form.get('file');
    if (!(file instanceof File)) return NextResponse.json({ error: 'Select a file.' }, { status: 400 });

    const nameExt = (file.name.split('.').pop() || '').toLowerCase();
    const rawMime = (file.type || '').toLowerCase().trim();
    const effectiveMime = EXTENSIONS_BY_MIME[rawMime] ? rawMime : MIME_BY_EXT[nameExt] || '';
    const extension = EXTENSIONS_BY_MIME[effectiveMime];
    if (!extension) {
      return NextResponse.json(
        { error: 'Supported formats are PDF (KYC only), JPEG, PNG, WebP, MP4 and WebM.' },
        { status: 400 }
      );
    }

    const purpose = form.get('purpose');
    if (effectiveMime === 'application/pdf' && purpose !== 'kyc') {
      return NextResponse.json(
        { error: 'PDF files are accepted only for private verification documents.' },
        { status: 400 }
      );
    }
    const video = effectiveMime.startsWith('video/');
    if (video && purpose === 'kyc') {
      return NextResponse.json({ error: 'Upload a PDF or document image (JPG, PNG, WebP).' }, { status: 400 });
    }
    const maximum = (video ? 50 : 10) * 1024 * 1024;
    if (!file.size || file.size > maximum) {
      return NextResponse.json(
        { error: `File is empty or exceeds the ${video ? '50 MB' : '10 MB'} upload limit.` },
        { status: 400 }
      );
    }
    const bucket =
      purpose === 'kyc'
        ? 'verification-docs'
        : purpose === 'avatar'
          ? 'user-avatars'
          : video
            ? 'reels-videos'
            : 'product-images';
    const storageKey = `${session.userId}/${randomUUID()}.${extension}`;
    const bytes = Buffer.from(await file.arrayBuffer());
    const { data, error } = await database.storage
      .from(bucket)
      .upload(storageKey, bytes, { contentType: effectiveMime === 'image/jpg' ? 'image/jpeg' : effectiveMime, upsert: true, cacheControl: purpose === 'kyc' ? '3600' : '31536000' });
    if (error) {
      console.error('Supabase storage upload error:', bucket, effectiveMime, error);
      return NextResponse.json(
        { error: error.message || 'Unable to upload the file.' },
        { status: 503 }
      );
    }
    const { data: location } = database.storage.from(bucket).getPublicUrl(storageKey);
    return NextResponse.json(
      {
        success: true,
        mediaId: data.id,
        storageKey,
        bucket,
        url: bucket === 'verification-docs' ? null : location.publicUrl,
        mimeType: effectiveMime,
        size: file.size,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: 'Unable to process the upload.' }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || !['product-images','reels-videos','verification-docs','user-avatars'].includes(body.bucket) ||
      typeof body.storageKey !== 'string' || !body.storageKey.startsWith(session.userId + '/') || body.storageKey.includes('..')) {
    return NextResponse.json({ error: 'Invalid owned upload.' }, { status: 400 });
  }
  const database = getSupabaseServiceClient();
  if (!database) return NextResponse.json({ error: 'Storage unavailable.' }, { status: 503 });
  const { error } = await database.storage.from(body.bucket).remove([body.storageKey]);
  if (error) return NextResponse.json({ error: 'Unable to remove upload.' }, { status: 503 });
  return NextResponse.json({ success: true });
}
