import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';

export const dynamic = 'force-dynamic';

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ error: 'Please sign in first to like posts.' }, { status: 401 });
  }

  try {
    const { id: postId } = params;

    const existingLike = await prisma.postLike.findUnique({
      where: {
        postId_userId: {
          postId,
          userId: session.userId,
        },
      },
    });

    if (existingLike) {
      await prisma.postLike.delete({
        where: {
          postId_userId: {
            postId,
            userId: session.userId,
          },
        },
      });
      return NextResponse.json({ success: true, liked: false });
    }

    await prisma.postLike.create({
      data: {
        postId,
        userId: session.userId,
      },
    });
    return NextResponse.json({ success: true, liked: true });
  } catch {
    return NextResponse.json({ error: 'Failed to toggle like' }, { status: 500 });
  }
}
