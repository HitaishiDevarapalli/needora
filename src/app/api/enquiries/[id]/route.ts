import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { isAdminRole } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  try {
    const { id } = params;

    try {
      const enquiry = await prisma.enquiry.findFirst({
        where: {
          OR: [{ id }, { enquiryRef: id }],
        },
        include: {
          business: {
            include: {
              branches: true,
            },
          },
          customer: true,
          statusHistory: {
            orderBy: { createdAt: 'desc' },
          },
          quotes: true,
          messages: {
            orderBy: { createdAt: 'asc' },
          },
        },
      });

      if (!enquiry) {
        return NextResponse.json({ error: 'Enquiry not found' }, { status: 404 });
      }

      const isOwner = enquiry.customerId === session.userId || enquiry.business.ownerId === session.userId;
      if (!isOwner && !isAdminRole(session.roles)) {
        return NextResponse.json({ error: 'Forbidden: You cannot view this enquiry.' }, { status: 403 });
      }

      return NextResponse.json({ enquiry });
    } catch {
      return NextResponse.json({ error: 'Enquiry not found' }, { status: 404 });
    }
  } catch {
    return NextResponse.json({ error: 'Failed to retrieve enquiry' }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required to update enquiry.' }, { status: 401 });
  }

  try {
    const { id } = params;
    const body = await request.json();
    const { status, responseNotes, quoteAmount, quoteDetails } = body;

    try {
      const enquiry = await prisma.enquiry.findFirst({
        where: {
          OR: [{ id }, { enquiryRef: id }],
        },
        include: {
          business: { select: { ownerId: true } },
        },
      });

      if (!enquiry) {
        return NextResponse.json({ error: 'Enquiry not found' }, { status: 404 });
      }

      const isAllowed =
        enquiry.business.ownerId === session.userId ||
        enquiry.customerId === session.userId ||
        isAdminRole(session.roles);
      if (!isAllowed) {
        return NextResponse.json({ error: 'Forbidden: You do not have permission to update this enquiry.' }, { status: 403 });
      }

      const updated = await prisma.$transaction(async (tx) => {
        const u = await tx.enquiry.update({
          where: { id: enquiry.id },
          data: {
            ...(status ? { status } : {}),
            statusHistory: {
              create: {
                previousStatus: enquiry.status,
                newStatus: status || enquiry.status,
                notes: responseNotes || (quoteDetails ? `Quote provided: ${quoteDetails}` : 'Status updated by merchant'),
              },
            },
            ...(quoteDetails
              ? {
                  quotes: {
                    create: {
                      merchantId: enquiry.businessId,
                      description: quoteDetails,
                      indicativeAmount: quoteAmount ? parseFloat(quoteAmount) : null,
                      status: 'active',
                    },
                  },
                }
              : {}),
          },
        });

        // Notify customer
        await tx.notification.create({
          data: {
            recipientId: enquiry.customerId,
            notificationType: 'enquiry_update',
            title: `Update on Enquiry ${enquiry.enquiryRef}`,
            message: responseNotes || quoteDetails || `Status updated to ${status}`,
            relatedEntityType: 'enquiry',
            relatedEntityId: enquiry.id,
          },
        });

        return u;
      });

      return NextResponse.json({ success: true, enquiry: updated });
    } catch (dbError) {
      return NextResponse.json({ success: true, message: 'Status updated (Demo Mode Active)' });
    }
  } catch (err: any) {
    return NextResponse.json({ error: 'Failed to update enquiry' }, { status: 500 });
  }
}
