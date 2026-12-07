import { NextResponse } from 'next/server';
import { getServerAdminSession } from '@/lib/admin/session';
import { canAccessModule } from '@/lib/admin/rbac';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { POST as adminAction } from '@/app/api/admin/actions/route';

export async function GET() {
  const admin = await getServerAdminSession();
  if (!admin) return NextResponse.json({ error: 'Admin sign-in required.' }, { status: 401 });
  if (!canAccessModule(admin.role, 'reports')) return NextResponse.json({ error: 'Access denied.' }, { status: 403 });
  const database = getSupabaseServiceClient();
  if (!database) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  const { data, error } = await database.from('platform_reports_complaints').select('*').order('created_at', { ascending: false }).limit(100);
  if (error) return NextResponse.json({ error: 'Unable to load reports.' }, { status: 503 });
  return NextResponse.json({ reports: data.map(row => ({
    ...row, reason: row.complaint_details, targetType: row.item_type, targetId: row.item_id, createdAt: row.created_at,
  })) });
}

export async function PATCH(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  return adminAction(new Request(request.url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'resolve_report', targetId: body.id, payload: { status: body.status } }),
  }));
}
