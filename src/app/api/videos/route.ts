import { NextResponse } from 'next/server';
import { prisma, checkDatabaseConnection } from '@/lib/db';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { isAdminRole } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

export async function GET() {
  const dbHealth = await checkDatabaseConnection();
  if (!dbHealth.connected) {
    return NextResponse.json({ data: [], dbConnected: false });
  }

  try {
    const videos = await prisma.post.findMany({
      where: { contentType: 'reel', publicationStatus: 'published' },
      include: {
        author: { select: { name: true } },
        business: { select: { id: true, name: true, category: { select: { name: true } } } },
        media: { include: { media: { include: { videoMetadata: true } } } },
        likes: { select: { userId: true } },
        comments: { include: { author: { select: { name: true } } }, orderBy: { createdAt: 'desc' } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      dbConnected: true,
      data: videos.map((v) => ({
        id: v.id,
        title: v.caption?.split('\n')[0] || 'Merchant Showcase',
        caption: v.caption || '',
        videoUrl: v.media[0]?.media.url || v.media[0]?.media.videoMetadata?.playbackUrl || '',
        thumbnailUrl: v.media[0]?.media.videoMetadata?.thumbnailUrl || null,
        merchantId: v.businessId || v.authorId,
        merchantName: v.business?.name || v.author.name,
        category: v.business?.category?.name || 'Local Store',
        likes: v.likes.map((l) => l.userId),
        comments: v.comments.map((c) => ({
          id: c.id,
          userName: c.author.name,
          text: c.content,
          createdAt: c.createdAt,
        })),
        views: v.media[0]?.media.videoMetadata?.viewsCount || 1,
        createdAt: v.createdAt,
      })),
    });
  } catch (err) {
    console.error('Reels GET Error:', err);
    return NextResponse.json({ error: 'Failed to retrieve videos' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required to upload reels.' }, { status: 401 });
  }

  const isMerchantOrAdmin =
    session.roles.includes('retailer_partner') ||
    session.roles.includes('service_partner') ||
    isAdminRole(session.roles);

  if (!isMerchantOrAdmin) {
    return NextResponse.json(
      { error: 'Only verified Retailer Partners, Service Providers, or Admins can publish reels.' },
      { status: 403 }
    );
  }

  const dbHealth = await checkDatabaseConnection();
  if (!dbHealth.connected) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  try {
    const body = await request.json();
    const { title, caption, videoUrl, businessId } = body;

    if (!title || !videoUrl) {
      return NextResponse.json({ error: 'Video title and URL are required.' }, { status: 400 });
    }

    const post = await prisma.$transaction(async (tx) => {
      const media = await tx.mediaAsset.create({
        data: {
          uploaderId: session.userId,
          storageKey: 'video_' + Date.now(),
          url: String(videoUrl),
          mediaType: 'video',
          mimeType: 'video/mp4',
          fileSize: 1048576,
          videoMetadata: {
            create: {
              playbackUrl: String(videoUrl),
              duration: 15.0,
              viewsCount: 0,
            },
          },
        },
      });

      return tx.post.create({
        data: {
          authorId: session.userId,
          businessId: businessId || null,
          caption: `${String(title).trim()}\n${String(caption || '').trim()}`,
          contentType: 'reel',
          // Admin approval required before public listing
          publicationStatus: isAdminRole(session.roles) ? 'published' : 'pending_moderation',
          media: { create: { mediaId: media.id } },
        },
      });
    });

    return NextResponse.json({ success: true, post }, { status: 201 });
  } catch (err) {
    console.error('Upload video error:', err);
    return NextResponse.json({ error: 'Failed to publish video reel.' }, { status: 500 });
  }
}
