import {NextResponse} from 'next/server';
import {z} from 'zod';
import {getSupabaseServiceClient} from '@/lib/supabase/server';
import {getServerUnifiedSession} from '@/lib/auth/unifiedSession';
import {accountTransaction} from '@/lib/supabase/transactions';
import {SERVICE_TIME_SLOTS} from '@/lib/trValidation';
import {validAppointmentWindow} from '@/lib/supabase/appointments';
import {LOCAL_PROVIDERS} from '@/lib/catalog/localCatalog';
import {getPreviewAppointments} from '@/lib/catalog/previewStore';
import { directoryUnavailable, previewCatalogAllowed } from '@/lib/catalog/previewGate';
export async function GET(request:Request){
 const params=new URL(request.url).searchParams;const providerId=params.get('providerId');const date=params.get('date');
 if(!z.string().uuid().safeParse(providerId).success||!date||!/^\d{4}-\d{2}-\d{2}$/.test(date))return NextResponse.json({error:'Choose a provider and date.'},{status:400});
 const db=getSupabaseServiceClient();
 if(!db){
   if (!previewCatalogAllowed()) return directoryUnavailable();
  const exists=LOCAL_PROVIDERS.some(p=>p.id===providerId);
  if(!exists)return NextResponse.json({error:'Provider unavailable.'},{status:404});
  const bookedSlots=getPreviewAppointments().filter(a=>a.providerId===providerId&&a.date===date&&a.status!=='cancelled').map(a=>a.slot);
  return NextResponse.json({slots:SERVICE_TIME_SLOTS.map(slot=>{const booked=bookedSlots.includes(slot.label);const past=!validAppointmentWindow(date,slot.label);return {label:slot.label,booked,past,available:!booked&&!past};})});
 }
 const provider=await db.from('service_provider_profiles').select('id').eq('id',providerId!).eq('is_active',true).eq('approval_status','active').maybeSingle();
 if(provider.error)return NextResponse.json({error:'Unable to load availability.'},{status:503});if(!provider.data)return NextResponse.json({error:'Provider unavailable.'},{status:404});
 const [closed,booked]=await Promise.all([db.from('provider_availability').select('time_slot,is_available').eq('provider_id',providerId!).eq('appointment_date',date),db.from('service_appointments').select('time_slot').eq('provider_id',providerId!).eq('appointment_date',date).in('status',['requested','confirmed','en_route','in_progress'])]);
 if(closed.error||booked.error)return NextResponse.json({error:'Unable to load availability.'},{status:503});
 return NextResponse.json({slots:SERVICE_TIME_SLOTS.map(slot=>({label:slot.label,booked:booked.data.some(row=>row.time_slot===slot.label),past:!validAppointmentWindow(date,slot.label),available:validAppointmentWindow(date,slot.label)&&!booked.data.some(row=>row.time_slot===slot.label)&&!closed.data.some(row=>row.time_slot===slot.label&&!row.is_available)}))});
}
export async function POST(request:Request){
 const session=await getServerUnifiedSession();if(!session)return NextResponse.json({error:'Sign in required.'},{status:401});
 const body=z.object({date:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),slot:z.string(),available:z.boolean()}).safeParse(await request.json().catch(()=>null));
 if(!body.success||!SERVICE_TIME_SLOTS.some(slot=>slot.label===body.data.slot))return NextResponse.json({error:'Select a valid date and arrival window.'},{status:400});
 const db=getSupabaseServiceClient();if(!db)return NextResponse.json({error:'Unavailable.'},{status:503});
 const provider=await db.from('service_provider_profiles').select('id').eq('customer_id',session.userId).eq('is_active',true).eq('approval_status','active').maybeSingle();
 if(!provider.data)return NextResponse.json({error:'Approved provider account required.'},{status:403});
 const ownerProviderId=provider.data.id;
 try{await accountTransaction(session.userId,async tx=>{await tx.$queryRaw`SELECT id FROM public.service_provider_profiles WHERE id=${ownerProviderId}::uuid FOR UPDATE`;if(body.data.available){const booked=await tx.$queryRaw<Array<{id:string}>>`SELECT id FROM public.service_appointments WHERE provider_id=${ownerProviderId}::uuid AND appointment_date=${body.data.date}::date AND time_slot=${body.data.slot} AND status IN ('requested','confirmed','en_route','in_progress')`;if(booked.length)throw new Error('This window already has a booking. Reschedule or cancel the booking first.');}await tx.$executeRaw`INSERT INTO public.provider_availability(provider_id,appointment_date,time_slot,is_available) VALUES(${ownerProviderId}::uuid,${body.data.date}::date,${body.data.slot},${body.data.available}) ON CONFLICT(provider_id,appointment_date,time_slot) DO UPDATE SET is_available=excluded.is_available,updated_at=now()`;});return NextResponse.json({success:true});}catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Unable to save availability.'},{status:400});}
}
