import { NextResponse } from 'next/server';
import { prisma, checkDatabaseConnection } from '@/lib/db';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const session = getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required to upload media assets.' }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded.' }, { status: 400 });
    }

    const validMimes = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
      'video/mp4',
      'video/webm',
      'video/quicktime',
    ];

    if (!validMimes.includes(file.type)) {
      return NextResponse.json(
        { error: `Invalid file format (${file.type}). Supported formats: JPG, PNG, WEBP, MP4, WEBM.` },
        { status: 400 }
      );
    }

    // Strict quota guard: 15MB for storefront/reels videos (TR 11.2) or up to 50MB max, 5MB/10MB for images
    const maxBytes = file.type.startsWith('video/') ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
    if (file.size > maxBytes) {
      return NextResponse.json(
        { error: `File exceeds maximum allowed size of ${maxBytes / (1024 * 1024)}MB.` },
        { status: 400 }
      );
    }

    const dbHealth = await checkDatabaseConnection();
    if (!dbHealth.connected) {
      return NextResponse.json(
        { error: 'Database / Storage configuration required to persist uploaded media.' },
        { status: 503 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const uploadDir = path.join(process.cwd(), 'public', 'uploads');
    await mkdir(uploadDir, { recursive: true }).catch(() => {});

    const safeFilename = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    const filePath = path.join(uploadDir, safeFilename);
    const publicUrl = `/uploads/${safeFilename}`;
    await writeFile(filePath, buffer);

    const mediaAsset = await prisma.mediaAsset.create({
      data: {
        uploaderId: session.userId,
        storageKey: safeFilename,
        url: publicUrl,
        mediaType: file.type.startsWith('video/') ? 'video' : 'image',
        mimeType: file.type,
        fileSize: file.size,
        processingStatus: 'ready',
      },
    });

    return NextResponse.json(
      {
        success: true,
        mediaId: mediaAsset.id,
        url: publicUrl,
        storageKey: safeFilename,
        mimeType: file.type,
        size: file.size,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Upload Error:', err);
    return NextResponse.json({ error: 'Failed to upload media asset.' }, { status: 500 });
  }
}
