import {SERVICE_TIME_SLOTS} from '@/lib/trValidation';
import {accountTransaction} from './transactions';
export function validAppointmentWindow(date:string,slot:string){
 const window=SERVICE_TIME_SLOTS.find(row=>row.label===slot);
 const time=window?Date.parse(date+'T'+String(window.startHour).padStart(2,'0')+':00:00+05:30'):NaN;
 return Number.isFinite(time)&&time>Date.now()+60*60*1000;
}
export async function changeAppointment(actor:string,id:string,action:string,payload:Record<string,any>,providerId?:string){
 return accountTransaction(actor,async transaction=>{
  const rows=await transaction.$queryRaw<Array<{id:string;customer_id:string;provider_id:string;status:string;payment_status:string}>>`SELECT id,customer_id,provider_id,status,payment_status FROM public.service_appointments WHERE id=${id}::uuid FOR UPDATE`;
  const row=rows[0];if(!row||(providerId?row.provider_id!==providerId:row.customer_id!==actor))throw new Error('Appointment unavailable.');
  if(action==='reschedule'){
   if(!['requested','confirmed'].includes(row.status)||!validAppointmentWindow(payload.date,payload.slot))throw new Error('Choose an arrival window at least one hour ahead for an active booking.');
   await transaction.$executeRaw`UPDATE public.service_appointments SET appointment_date=${payload.date}::date,time_slot=${payload.slot},status='requested',updated_by=${actor}::uuid,change_note=${String(payload.note||'Appointment rescheduled')},updated_at=now() WHERE id=${id}::uuid`;
   await transaction.$executeRaw`UPDATE public.provider_leads SET status='expired',updated_at=now() WHERE appointment_id=${id}::uuid AND status='pending'`;
   await transaction.$executeRaw`INSERT INTO public.provider_leads(provider_id,appointment_id,expires_at) VALUES(${row.provider_id}::uuid,${id}::uuid,now()+interval '3 minutes')`;
  }else if(action==='payment'){
   if(!providerId||row.status!=='completed'||!Number.isFinite(payload.amount)||payload.amount<0)throw new Error('Complete the service before recording the collected payment.');
   await transaction.$executeRaw`UPDATE public.service_appointments SET final_amount_inr=${payload.amount},payment_status='collected_doorstep',updated_by=${actor}::uuid,change_note='Provider recorded payment collected directly',updated_at=now() WHERE id=${id}::uuid`;
  }else{
   const transitions:Record<string,string[]>={requested:['confirmed','cancelled'],confirmed:['en_route','cancelled'],en_route:['in_progress','completed'],in_progress:['completed'],completed:[],cancelled:[]};
   const status=action==='cancel'?'cancelled':payload.status;
   if(!providerId&&status!=='cancelled')throw new Error('Provider action required.');
   if(row.status===status)return {id,status};
   if(!transitions[row.status]?.includes(status))throw new Error('This appointment cannot move to the selected status.');
   await transaction.$executeRaw`UPDATE public.service_appointments SET status=${status},updated_by=${actor}::uuid,change_note=${String(payload.note||'Booking status updated')},updated_at=now() WHERE id=${id}::uuid`;
   if(status==='cancelled')await transaction.$executeRaw`UPDATE public.provider_leads SET status='expired',updated_at=now() WHERE appointment_id=${id}::uuid AND status='pending'`;
  }
  // The database itself tells the customer about each new status, so the partner's own steps need no second message.
  if(!providerId||['reschedule','payment'].includes(action))await transaction.$executeRaw`INSERT INTO public.notifications(user_id,title,message) SELECT recipient,'Service booking updated',${action==='reschedule'?'The booking date changed. Open appointments for the new date and confirmation status.':action==='payment'?'Your provider recorded the amount collected for your completed service.':'Open appointments to see the latest booking status.'} FROM (SELECT CASE WHEN ${Boolean(providerId)} THEN ${row.customer_id}::uuid ELSE customer_id END AS recipient FROM public.service_provider_profiles WHERE id=${row.provider_id}::uuid) AS notice WHERE recipient<>${actor}::uuid`;
  return {id};
 });
}
