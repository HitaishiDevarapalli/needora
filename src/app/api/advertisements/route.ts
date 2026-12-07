import { getServerAdminSession } from '@/lib/admin/session';
import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
const schema = z.object({
  title: z.string().trim().min(3).max(200), description: z.string().trim().min(5).max(3000),
  imageUrl: z.string().url().regex(/^https:\/\//).max(2000), destinationUrl: z.string().max(500).refine(value => (value.startsWith('/') && !value.startsWith('//')) || /^https:\/\//.test(value)),
  businessId: z.string().uuid(), targetCity: z.string().trim().min(2).max(100),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
}).refine(value => value.endDate >= value.startDate);
export async function GET(request: Request) {
  const database = getSupabaseServiceClient();
  if (!database) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  const params = new URL(request.url).searchParams;
  let query = database.from('cms_content_blocks').select('id,content_data,created_at').like('block_name','advertisement_%').order('created_at', { ascending: false }).limit(100);
  if (params.get('review') === 'true') {
    const admin = await getServerAdminSession();
    if (!admin || !['admin','super_admin','content_manager'].includes(admin.role)) return NextResponse.json({ error: 'Content management access required.' }, { status: 403 });
  } else if (params.get('mine') === 'true') {
    const session = await getServerUnifiedSession();
    if (!session) return NextResponse.json({ error: 'Sign in to view campaigns.' }, { status: 401 });
    query = query.eq('content_data->>customer_id', session.userId);
  } else query = query.eq('is_live', true);
  const result = await query;
  if (result.error) return NextResponse.json({ error: 'Unable to load campaigns.' }, { status: 503 });
  const today = new Date().toISOString().slice(0,10);
  return NextResponse.json({ data: result.data.filter(row => params.get('review') === 'true' || params.get('mine') === 'true' || (row.content_data.startDate <= today && row.content_data.endDate >= today && (!params.get('city') || row.content_data.targetCity === params.get('city')))).map(row => ({ ...row.content_data, customer_id: undefined, id: row.id, createdAt: row.created_at })) });
}
export async function POST(request: Request) {
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in to create a campaign.' }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (body?.reviewId) {
    const admin=await getServerAdminSession();
    if(!admin||!['admin','super_admin','content_manager'].includes(admin.role))return NextResponse.json({error:'Content management access required.'},{status:403});
    const parsed=z.object({reviewId:z.string().uuid(),status:z.enum(['Active','Rejected'])}).safeParse(body);
    if(!parsed.success)return NextResponse.json({error:'Choose a campaign and review status.'},{status:400});
    const database=getSupabaseServiceClient();if(!database)return NextResponse.json({error:'Database unavailable.'},{status:503});
    const current=await database.from('cms_content_blocks').select('content_data').eq('id',parsed.data.reviewId).like('block_name','advertisement_%').single();
    if(current.error)return NextResponse.json({error:'Campaign unavailable.'},{status:404});
    const updated=await database.from('cms_content_blocks').update({is_live:parsed.data.status==='Active',content_data:{...current.data.content_data,status:parsed.data.status}}).eq('id',parsed.data.reviewId);
    if(updated.error)return NextResponse.json({error:'Unable to review campaign.'},{status:503});
    return NextResponse.json({success:true});
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Complete campaign details with valid dates and HTTPS links.' }, { status: 400 });
  const database = getSupabaseServiceClient();
  if (!database) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  const retailer = await database.from('retailer_profiles').select('business_name').eq('id',parsed.data.businessId).eq('customer_id',session.userId).eq('kyc_status','approved').eq('is_active',true).maybeSingle();
  const provider = await database.from('service_provider_profiles').select('provider_name').eq('id',parsed.data.businessId).eq('customer_id',session.userId).eq('approval_status','active').eq('is_active',true).maybeSingle();
  if (retailer.error || provider.error) return NextResponse.json({ error: 'Unable to verify business ownership.' }, { status: 503 });
  if (!retailer.data && !provider.data) return NextResponse.json({ error: 'Choose your approved business profile.' }, { status: 403 });
  const result = await database.from('cms_content_blocks').insert({ block_name: 'advertisement_' + randomUUID(), title: parsed.data.title, is_live: false, content_data: { ...parsed.data, customer_id: session.userId, businessName: retailer.data?.business_name || provider.data?.provider_name, status: 'Pending Approval', impressions: 0, clicks: 0 } }).select('id').single();
  if (result.error) return NextResponse.json({ error: 'Unable to save campaign.' }, { status: 503 });
  return NextResponse.json({ success: true, id: result.data.id, status: 'Pending Approval' }, { status: 201 });
}
export async function DELETE(request: Request) {
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const parsed = z.object({ id: z.string().uuid() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Select a campaign.' }, { status: 400 });
  const result = await getSupabaseServiceClient()?.from('cms_content_blocks').delete().eq('id',parsed.data.id).like('block_name','advertisement_%').eq('content_data->>customer_id',session.userId);
  if (!result || result.error) return NextResponse.json({ error: 'Unable to remove campaign.' }, { status: 503 });
  return NextResponse.json({ success: true });
}
