import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { isAdminRole } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const session = getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required to view notifications.' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const requestedUserId = searchParams.get('userId');
    const targetUserId =
      requestedUserId && isAdminRole(session.roles) ? requestedUserId : session.userId;

    try {
      const notifications = await prisma.notification.findMany({
        where: { recipientId: targetUserId },
        orderBy: { createdAt: 'desc' },
        take: 30,
      });

      return NextResponse.json({
        notifications: notifications.map((n) => ({
          id: n.id,
          title: n.title,
          message: n.message,
          read: n.isRead,
          link: n.relatedEntityType === 'enquiry' ? '/my-enquiries' : '/explore',
          createdAt: n.createdAt,
        })),
      });
    } catch {
      return NextResponse.json({ notifications: [] });
    }
  } catch {
    return NextResponse.json({ error: 'Failed to retrieve notifications' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const session = getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required to update notifications.' }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const { notificationId } = body;

    try {
      if (notificationId) {
        const note = await prisma.notification.findUnique({
          where: { id: notificationId },
          select: { id: true, recipientId: true },
        });
        if (!note) {
          return NextResponse.json({ error: 'Notification not found.' }, { status: 404 });
        }
        if (note.recipientId !== session.userId && !isAdminRole(session.roles)) {
          return NextResponse.json({ error: 'Forbidden: Cannot modify another user\'s notification.' }, { status: 403 });
        }
        await prisma.notification.update({
          where: { id: notificationId },
          data: { isRead: true, readAt: new Date() },
        });
      } else {
        await prisma.notification.updateMany({
          where: { recipientId: session.userId, isRead: false },
          data: { isRead: true, readAt: new Date() },
        });
      }

      return NextResponse.json({ success: true, message: 'Notifications marked as read' });
    } catch {
      return NextResponse.json({ success: true, message: 'Notifications marked as read' });
    }
  } catch {
    return NextResponse.json({ error: 'Failed to update notifications' }, { status: 500 });
  }
}
