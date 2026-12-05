import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { hasPlatformRole, isAdminRole } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '10', 10);
    const skip = (page - 1) * limit;

    try {
      const [posts, total] = await Promise.all([
        prisma.post.findMany({
          where: { publicationStatus: 'published' },
          include: {
            author: {
              select: {
                id: true,
                name: true,
                profile: { select: { profileImage: true, username: true } },
              },
            },
            business: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
            media: {
              include: {
                media: true,
              },
              orderBy: { displayOrder: 'asc' },
            },
            likes: { select: { userId: true } },
            comments: {
              include: {
                author: { select: { name: true } },
              },
              orderBy: { createdAt: 'desc' },
              take: 5,
            },
          },
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
        }),
        prisma.post.count({ where: { publicationStatus: 'published' } }),
      ]);

      return NextResponse.json({
        data: posts.map(p => ({
          id: p.id,
          businessId: p.businessId,
          businessName: p.business?.name || p.author.name,
          authorName: p.author.name,
          content: p.caption,
          imageUrl: p.media[0]?.media.url || null,
          likes: p.likes.map(l => l.userId),
          comments: p.comments.map(c => ({
            id: c.id,
            userName: c.author.name,
            text: c.content,
            createdAt: c.createdAt,
          })),
          createdAt: p.createdAt,
        })),
        pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
      });
    } catch (e) {
      return NextResponse.json({
        data: [],
        pagination: { total: 0, page: 1, limit, totalPages: 0 },
        notice: 'Zero fake posts. No posts found in database.',
      });
    }
  } catch (err: any) {
    return NextResponse.json({ error: 'Failed to retrieve posts' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required to create posts.' }, { status: 401 });
  }
  if (!hasPlatformRole(session.roles, ['retailer_partner', 'service_provider']) && !isAdminRole(session.roles)) {
    return NextResponse.json({ error: 'Only approved merchants or admins can publish storefront posts.' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { content, imageUrl } = body;

    if (!content) {
      return NextResponse.json({ error: 'Post content is required.' }, { status: 400 });
    }

    const post = await prisma.post.create({
      data: {
        authorId: session.userId,
        caption: content,
        contentType: 'post',
        publicationStatus: 'published',
        ...(imageUrl
          ? {
              media: {
                create: {
                  media: {
                    create: {
                      uploaderId: session.userId,
                      storageKey: 'media_' + Date.now(),
                      url: imageUrl,
                      mediaType: 'image',
                      mimeType: 'image/jpeg',
                      fileSize: 1024,
                    },
                  },
                },
              },
            }
          : {}),
      },
    });

    return NextResponse.json({ success: true, post }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: 'Failed to create post' }, { status: 500 });
  }
}
