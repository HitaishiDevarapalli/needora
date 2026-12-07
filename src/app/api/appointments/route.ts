import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import {changeAppointment} from '@/lib/supabase/appointments';
export async function GET() {
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in to view appointments.' }, { status: 401 });
  const database = getSupabaseServiceClient();
  if (!database) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  const result = await database.from('service_appointments').select('*, service:services(service_name,price_inr), provider:service_provider_profiles(provider_name,contact_phone),history:appointment_status_logs(*),reviews:service_reviews(id,rating,review_text,is_approved)').eq('customer_id', session.userId).order('created_at', { ascending: false }).limit(100);
  if (result.error) return NextResponse.json({ error: 'Unable to load appointments.' }, { status: 503 });
  return NextResponse.json({ appointments: result.data.map(row => ({ id: row.id, providerId:row.provider_id, serviceId:row.service_id, history:row.history, review:(Array.isArray(row.reviews)?row.reviews[0]:row.reviews)||null, paymentStatus:row.payment_status, finalAmount:row.final_amount_inr, serviceName: row.service?.service_name || 'Service visit', providerName: row.provider?.provider_name || 'Provider', providerPhone: (row.provider?.contact_phone || '').replace(/\D/g, ''), date: row.appointment_date, slot: row.time_slot, contactName: row.customer_name, address: row.service_address, status: row.status, startingInspectionFeeInr: row.service?.price_inr })) });
}
export async function PATCH(request: Request) {
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const parsed=z.object({id:z.string().uuid(),action:z.enum(['cancel','reschedule']).default('cancel'),date:z.string().optional(),slot:z.string().optional(),note:z.string().max(1000).optional()}).safeParse(await request.json().catch(()=>null));
  if(!parsed.success)return NextResponse.json({error:'Select an appointment and valid action.'},{status:400});
  try{await changeAppointment(session.userId,parsed.data.id,parsed.data.action,parsed.data);return NextResponse.json({success:true});}catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Unable to update appointment.'},{status:400});}
}
