import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const database = getSupabaseServiceClient();
  if (!database) return NextResponse.json({ error: 'Storage unavailable.' }, { status: 503 });
  try {
    const form = await request.formData();
    const file = form.get('file');
    if (!(file instanceof File)) return NextResponse.json({ error: 'Select a file.' }, { status: 400 });
    const extensions: Record<string, string> = {
      'application/pdf':'pdf', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'video/mp4': 'mp4', 'video/webm': 'webm',
    };
    const extension = extensions[file.type];
    if (!extension) return NextResponse.json({ error: 'Supported formats are JPEG, PNG, WebP, MP4 and WebM.' }, { status: 400 });
    const purpose=form.get('purpose');
    if(file.type==='application/pdf'&&purpose!=='kyc')return NextResponse.json({error:'PDF files are accepted only for private verification documents.'},{status:400});
    const video = file.type.startsWith('video/');
    if(video&&purpose==='kyc')return NextResponse.json({error:'Upload a PDF or document image.'},{status:400});
    const maximum = (video ? 50 : 10) * 1024 * 1024;
    if (!file.size || file.size > maximum) return NextResponse.json({ error: 'File is empty or exceeds the upload limit.' }, { status: 400 });
    const bucket=purpose==='kyc'?'verification-docs':purpose==='avatar'?'user-avatars':video?'reels-videos':'product-images';
    const storageKey = `${session.userId}/${randomUUID()}.${extension}`;
    const { data, error } = await database.storage.from(bucket).upload(storageKey, file, { contentType: file.type });
    if (error) return NextResponse.json({ error: 'Unable to upload the file.' }, { status: 503 });
    const { data: location } = database.storage.from(bucket).getPublicUrl(storageKey);
    return NextResponse.json({
      success: true, mediaId: data.id, storageKey, bucket, url: bucket==='verification-docs'?null:location.publicUrl, mimeType: file.type, size: file.size,
    }, { status: 201 });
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
