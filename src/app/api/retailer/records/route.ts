import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
async function context() {
  const session = await getServerUnifiedSession();
  const database = getSupabaseServiceClient();
  const profile = session && database ? await database.from('retailer_profiles').select('id,kyc_status,is_active').eq('customer_id', session.userId).maybeSingle() : null;
  return { session, database, profile: profile?.data };
}
export async function GET() {
  const { session, database, profile } = await context();
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  if (!database || !profile) return NextResponse.json({ error: 'Retailer profile required.' }, { status: 403 });
  const results = await Promise.all([
    database.from('retailer_branches').select('*').eq('retailer_id',profile.id),
    database.from('service_referrals').select('*').eq('retailer_id',profile.id),
    database.from('pos_sales_imports').select('id,customer_name,brand_model,invoice_number,purchase_date').eq('retailer_id',profile.id),
    database.from('subscriptions').select('id,plan_id,status,current_period_end').eq('retailer_id',profile.id),
    database.from('subscription_plans').select('*').eq('is_active',true).order('price_inr'),
  ]);
  if (results.some(result => result.error)) return NextResponse.json({ error: 'Unable to load retailer records.' }, { status: 503 });
  return NextResponse.json({ branches: results[0].data, referrals: results[1].data, sales: results[2].data, subscriptions: results[3].data, plans: results[4].data, billingConfigured: false });
}
const branchSchema = z.object({ branch_name: z.string().trim().min(2).max(150), address_line: z.string().trim().min(4).max(1000), locality: z.string().trim().min(2).max(100), city: z.string().trim().min(2).max(100), state: z.enum(['Telangana','Andhra Pradesh']), pincode: z.string().regex(/^[1-9][0-9]{5}$/), latitude: z.number().min(12.6).max(19.95), longitude: z.number().min(76.7).max(84.85), contact_phone: z.string().regex(/^\+?[0-9]{10,15}$/) });
export async function POST(request: Request) {
  const { session, database, profile } = await context();
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  if (!database || !profile?.is_active || profile.kyc_status !== 'approved') return NextResponse.json({ error: 'Approved active retailer required.' }, { status: 403 });
  const parsed = branchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Complete the branch address, phone and TS/AP coordinates.' }, { status: 400 });
  const result = await database.from('retailer_branches').insert({ ...parsed.data, retailer_id: profile.id, location: `SRID=4326;POINT(${parsed.data.longitude} ${parsed.data.latitude})` }).select('id').single();
  if (result.error) return NextResponse.json({ error: 'Unable to create branch.' }, { status: 400 });
  return NextResponse.json({ success: true, id: result.data.id }, { status: 201 });
}

export async function PUT(request:Request){
  const {session,database,profile}=await context();
  if(!session)return NextResponse.json({error:'Sign in required.'},{status:401});
  if(!database||!profile?.is_active||profile.kyc_status!=='approved')return NextResponse.json({error:'Approved active retailer required.'},{status:403});
  const body=branchSchema.extend({id:z.string().uuid(),is_active:z.boolean()}).safeParse(await request.json().catch(()=>null));
  if(!body.success)return NextResponse.json({error:'Complete the branch fields.'},{status:400});
  const {id,...values}=body.data;
  const result=await database.from('retailer_branches').update({...values,location:`SRID=4326;POINT(${values.longitude} ${values.latitude})`,updated_at:new Date().toISOString()}).eq('id',id).eq('retailer_id',profile.id).select('id').maybeSingle();
  if(result.error)return NextResponse.json({error:'Unable to update branch.'},{status:400});if(!result.data)return NextResponse.json({error:'Branch unavailable.'},{status:404});return NextResponse.json({success:true});
}
