import { NextResponse } from 'next/server';
import {
  getApprovedSwitchableRoles,
  getDefaultDashboardForRole,
} from '@/lib/rbac';
import { revalidateServerUnifiedSession } from '@/lib/auth/unifiedSession';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await revalidateServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 401 });
  }

  return NextResponse.json({
    authenticated: true,
    user: {
      id: session.userId,
      name: session.name,
      email: session.email,
      phone: session.phone,
      role: session.activeRole || session.roles[0] || 'customer',
      roles: session.roles,
      approvedRoles: getApprovedSwitchableRoles(session),
      retailerStatus: session.retailerStatus,
      serviceStatus: session.serviceStatus,
      mobileVerified: Boolean(session.mobileVerified),
      mfaVerified: Boolean(session.mfaVerified),
      redirectTo: getDefaultDashboardForRole(session.activeRole),
    },
  });
}
