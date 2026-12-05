import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id: postId } = params;

    try {
      const comments = await prisma.comment.findMany({
        where: { postId, moderationStatus: 'approved' },
        include: {
          author: { select: { name: true, profile: { select: { profileImage: true } } } },
          replies: {
            include: { author: { select: { name: true } } },
            orderBy: { createdAt: 'asc' },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      return NextResponse.json({ comments });
    } catch {
      return NextResponse.json({ comments: [] });
    }
  } catch {
    return NextResponse.json({ error: 'Failed to retrieve comments' }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ error: 'Please sign in first to add a comment.' }, { status: 401 });
  }

  try {
    const { id: postId } = params;
    const body = await request.json();
    const { text, parentId } = body;

    if (!text) {
      return NextResponse.json({ error: 'Comment text is required.' }, { status: 400 });
    }

    const comment = await prisma.comment.create({
      data: {
        postId,
        authorId: session.userId,
        content: text,
        parentId: parentId || null,
        moderationStatus: 'approved',
      },
    });

    return NextResponse.json({ success: true, comment }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Failed to add comment' }, { status: 500 });
  }
}
