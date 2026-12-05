import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { revalidateServerAdminSession } from '@/lib/admin/session';
import { canPerformAdminAction } from '@/lib/admin/rbac';

export const dynamic = 'force-dynamic';

export async function GET() {
  const admin = await revalidateServerAdminSession();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized: Admin MFA session required.' }, { status: 401 });
  }
  if (!canPerformAdminAction(admin.role, 'toggle_business_verify')) {
    return NextResponse.json({ error: 'Forbidden: Verification permission required.' }, { status: 403 });
  }

  try {
    const pendingClaims = await prisma.businessClaim.findMany({
      where: { claimStatus: 'pending' },
      include: {
        business: {
          include: {
            branches: { take: 1 },
            documents: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      requests: pendingClaims.map((c) => ({
        id: c.id,
        businessId: c.businessId,
        businessName: c.business.name,
        city: c.business.branches[0]?.city || 'Local',
        status: c.claimStatus,
        submittedAt: c.createdAt,
      })),
    });
  } catch {
    return NextResponse.json({ error: 'Database unavailable to query verifications.' }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  const admin = await revalidateServerAdminSession();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized: Admin MFA session required.' }, { status: 401 });
  }
  if (!canPerformAdminAction(admin.role, 'toggle_business_verify')) {
    return NextResponse.json({ error: 'Forbidden: Verification permission required.' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { id, businessId, status, reviewNotes } = body;

    if (businessId) {
      await prisma.business.update({
        where: { id: businessId },
        data: { verified: status === 'approved', status: status === 'approved' ? 'active' : 'pending' },
      });
    }

    if (id) {
      await prisma.businessClaim.update({
        where: { id },
        data: { claimStatus: status, reviewNotes },
      });
    }

    return NextResponse.json({ success: true, message: `Verification status updated to ${status}` });
  } catch {
    return NextResponse.json({ error: 'Failed to update verification status in database.' }, { status: 500 });
  }
}
