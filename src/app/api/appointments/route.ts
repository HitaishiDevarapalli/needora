import { after, NextResponse } from 'next/server';
import { deliverPushes } from '@/lib/push';
import { z } from 'zod';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import {changeAppointment} from '@/lib/supabase/appointments';
import { createPreviewAppointment, getPreviewAppointments, updatePreviewAppointment } from '@/lib/catalog/previewStore';
import { isValidContactName } from '@/lib/trValidation';
import { directoryUnavailable, previewCatalogAllowed } from '@/lib/catalog/previewGate';

export async function GET() {
  const database = getSupabaseServiceClient();
  if (!database) {
    if (!previewCatalogAllowed()) return directoryUnavailable();
    return NextResponse.json({ appointments: getPreviewAppointments(), previewMode: true });
  }
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in to view appointments.' }, { status: 401 });
  const result = await database.from('service_appointments').select('*, service:services(service_name,price_inr), provider:service_provider_profiles(provider_name,contact_phone),history:appointment_status_logs(*),reviews:service_reviews(id,rating,review_text,is_approved)').eq('customer_id', session.userId).order('created_at', { ascending: false }).limit(100);
  if (result.error) return NextResponse.json({ error: 'Unable to load appointments.' }, { status: 503 });
  return NextResponse.json({ appointments: result.data.map(row => ({ id: row.id, providerId:row.provider_id, serviceId:row.service_id, history:row.history, review:(Array.isArray(row.reviews)?row.reviews[0]:row.reviews)||null, paymentStatus:row.payment_status, finalAmount:row.final_amount_inr, serviceName: row.service?.service_name || 'Service visit', providerName: row.provider?.provider_name || 'Provider', providerPhone: (row.provider?.contact_phone || '').replace(/\D/g, ''), date: row.appointment_date, slot: row.time_slot, contactName: row.customer_name, address: row.service_address, status: row.status, startingInspectionFeeInr: row.service?.price_inr })) });
}

export async function POST(request: Request) {
  after(deliverPushes);
  const database = getSupabaseServiceClient();
  if (!database) {
    if (!previewCatalogAllowed()) return directoryUnavailable();
    const parsed = z.object({
      serviceId: z.string().uuid(),
      providerId: z.string().uuid().optional(),
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      slot: z.string().min(2),
      contactName: z.string().trim().min(2).max(100).refine(isValidContactName, 'Enter a contact name using letters.'),
      address: z.string().trim().min(4),
    }).safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Complete all appointment fields.' }, { status: 400 });
    const appointment = createPreviewAppointment(parsed.data);
    return NextResponse.json({ success: true, previewMode: true, appointment }, { status: 201 });
  }
  return NextResponse.json({ error: 'Use /api/sync/customer to book appointments.' }, { status: 405 });
}

export async function PATCH(request: Request) {
  after(deliverPushes);
  const parsed=z.object({id:z.string().uuid(),action:z.enum(['cancel','reschedule']).default('cancel'),date:z.string().optional(),slot:z.string().optional(),note:z.string().max(1000).optional()}).safeParse(await request.json().catch(()=>null));
  if(!parsed.success)return NextResponse.json({error:'Select an appointment and valid action.'},{status:400});
  const database = getSupabaseServiceClient();
  if (!database) {
    if (!previewCatalogAllowed()) return directoryUnavailable();
    const updated = updatePreviewAppointment(parsed.data.id, parsed.data.action, parsed.data);
    if (!updated) return NextResponse.json({ error: 'Appointment not found.' }, { status: 404 });
    return NextResponse.json({ success: true, appointment: updated });
  }
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  try{await changeAppointment(session.userId,parsed.data.id,parsed.data.action,parsed.data);return NextResponse.json({success:true});}catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Unable to update appointment.'},{status:400});}
}
