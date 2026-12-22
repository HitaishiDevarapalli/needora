import { NextResponse } from 'next/server';
import { POST as establishSession } from '../session/route';

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  const response = await establishSession(new Request(request.url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...body, mode: 'login' }),
  }));
  const data = await response.json();
  if (!response.ok || data.confirmationRequired || data.mfaRequired) return NextResponse.json(data, { status: response.status });
  const resolvedRole = data.activeRole || data.session?.activeRole || (
    data.session?.roles?.some((r: string) => ['super_admin', 'admin', 'moderator', 'content_manager', 'verification_manager'].includes(r))
      ? 'admin'
      : data.session?.retailerStatus && data.session.retailerStatus !== 'none'
        ? 'retailer_partner'
        : data.session?.serviceStatus && data.session.serviceStatus !== 'none'
          ? 'service_partner'
          : 'customer'
  );
  return NextResponse.json({ ...data, success: true, user: {
    id: data.session.userId, name: data.session.name, email: data.session.email,
    phone: data.session.phone, role: resolvedRole,
  } }, { status: 200 });
}
