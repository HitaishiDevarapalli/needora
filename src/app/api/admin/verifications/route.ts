import { NextResponse } from 'next/server';
import { getServerAdminSession } from '@/lib/admin/session';
import { canAccessModule } from '@/lib/admin/rbac';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { POST as adminAction } from '@/app/api/admin/actions/route';

export async function GET() {
  const admin = await getServerAdminSession();
  if (!admin) return NextResponse.json({ error: 'Admin sign-in required.' }, { status: 401 });
  if (!canAccessModule(admin.role, 'kyc')) return NextResponse.json({ error: 'Access denied.' }, { status: 403 });
  const database = getSupabaseServiceClient();
  if (!database) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  const { data, error } = await database.from('retailer_profiles').select('id, business_name, city, kyc_status, created_at').eq('kyc_status', 'pending');
  if (error) return NextResponse.json({ error: 'Unable to load verification requests.' }, { status: 503 });
  return NextResponse.json({ requests: data.map(row => ({
    id: row.id, businessId: row.id, businessName: row.business_name, city: row.city,
    status: row.kyc_status, submittedAt: row.created_at,
  })) });
}

export async function PATCH(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  return adminAction(new Request(request.url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'moderate_kyc', targetId: body.businessId || body.id,
      payload: { reviewStatus: body.status === 'approved' ? 'verified' : body.status, reviewNotes: body.reviewNotes } }),
  }));
}
