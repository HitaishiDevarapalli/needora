import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { revalidateServerAdminSession } from '@/lib/admin/session';
import { canAccessModule } from '@/lib/admin/rbac';

export const dynamic = 'force-dynamic';

export async function GET() {
  const admin = await revalidateServerAdminSession();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized: Admin MFA session required.' }, { status: 401 });
  }
  if (!canAccessModule(admin.role, 'reports')) {
    return NextResponse.json({ error: 'Forbidden: Reports module permission required.' }, { status: 403 });
  }

  try {
    const reports = await prisma.report.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return NextResponse.json({ reports });
  } catch {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  const admin = await revalidateServerAdminSession();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized: Admin MFA session required.' }, { status: 401 });
  }
  if (!canAccessModule(admin.role, 'reports')) {
    return NextResponse.json({ error: 'Forbidden: Reports moderation permission required.' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { id, status } = body;
    if (!id || !status) {
      return NextResponse.json({ error: 'Missing report id or status.' }, { status: 400 });
    }

    await prisma.report.update({
      where: { id },
      data: { status },
    });
    return NextResponse.json({ success: true, message: `Report marked as ${status}` });
  } catch {
    return NextResponse.json({ error: 'Failed to update report in database.' }, { status: 500 });
  }
}
