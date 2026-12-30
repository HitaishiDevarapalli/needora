import { z } from 'zod';
import { SERVICE_TIME_SLOTS } from '@/lib/trValidation';
import { after, NextRequest, NextResponse } from 'next/server';
import { deliverPushes } from '@/lib/push';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import {accountTransaction} from '@/lib/supabase/transactions';
import { createPreviewAppointment, mutatePreviewSaved } from '@/lib/catalog/previewStore';
import { isValidContactName } from '@/lib/trValidation';
import { directoryUnavailable, previewCatalogAllowed } from '@/lib/catalog/previewGate';

export const dynamic = 'force-dynamic';

/** Names the box to fix, in the words the form uses. */
function bookingProblem(issue?: z.core.$ZodIssue) {
  const field = String(issue?.path[0] || '');
  if (field === 'service_address') return 'Enter the full address for the visit.';
  if (field === 'appointment_date') return 'Choose a date for the visit.';
  if (field === 'time_slot') return 'Choose an arrival window.';
  if (field === 'customer_name') return 'Enter a contact name using letters.';
  if (field === 'customer_phone') return 'Enter a valid 10 to 15 digit mobile number.';
  return 'Check your booking details and try again.';
}

export async function POST(req: NextRequest) {
  after(deliverPushes);
  let body: { action?: string; payload?: Record<string, unknown> } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const { action, payload = {} } = body;
  const supabase = getSupabaseServiceClient();

  if (!supabase) {
    if (!previewCatalogAllowed()) return directoryUnavailable();
    if (action === 'book_appointment') {
      const parsed = z.object({
        provider_id: z.string().uuid(),
        service_id: z.string().uuid(),
        customer_name: z.string().trim().min(2).max(100).refine(isValidContactName, 'Enter a contact name using letters.'),
        customer_phone: z.string().regex(/^\+?[0-9\s-]{8,20}$/),
        service_address: z.string().trim().min(4).max(2000),
        appointment_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        time_slot: z.string().min(2),
      }).safeParse(payload);
      if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Complete the appointment contact, address and date.' }, { status: 400 });
      }
      const appointment = createPreviewAppointment({
        serviceId: parsed.data.service_id,
        providerId: parsed.data.provider_id,
        date: parsed.data.appointment_date,
        slot: parsed.data.time_slot,
        contactName: parsed.data.customer_name,
        address: parsed.data.service_address,
      });
      return NextResponse.json({ ok: true, previewMode: true, appointment }, { status: 201 });
    }
    if (action === 'follow_shop' && typeof payload.retailer_id === 'string') {
      mutatePreviewSaved('follow', 'retailer', payload.retailer_id, true);
      return NextResponse.json({ ok: true, previewMode: true });
    }
    if (action === 'report_item') {
      return NextResponse.json({ ok: true, previewMode: true, report: { id: crypto.randomUUID(), status: 'received' } }, { status: 201 });
    }
    return NextResponse.json({ error: 'Unsupported customer sync action.' }, { status: 400 });
  }

  const session = await getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ error: 'Please sign in first to submit this action.' }, { status: 401 });
  }

  try {
    switch (action) {
      case 'book_appointment': {
        const parsed = z.object({
          provider_id: z.string().uuid(), service_id: z.string().uuid(),
          customer_name: z.string().trim().min(2).max(100).refine(isValidContactName, 'Enter a contact name using letters.'),
          customer_phone: z.string().trim().transform(v => v.replace(/[\s\-()]/g, '')).refine(v => /^\+?[0-9]{10,15}$/.test(v), 'Enter a valid 10 to 15 digit mobile number.'),
          service_address: z.string().trim().min(5).max(2000), appointment_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
          time_slot: z.string(), service_latitude: z.number().min(-90).max(90).nullable().optional(), service_longitude: z.number().min(-180).max(180).nullable().optional(),
          customer_notes: z.string().max(5000).optional(),
        }).safeParse(payload);
        if (!parsed.success) return NextResponse.json({ error: bookingProblem(parsed.error.issues[0]) }, { status: 400 });
        const slot = SERVICE_TIME_SLOTS.find(slot => slot.label === parsed.data.time_slot);
        const startsAt = slot ? Date.parse(parsed.data.appointment_date + 'T' + String(slot.startHour).padStart(2, '0') + ':00:00+05:30') : NaN;
        if (!Number.isFinite(startsAt) || startsAt <= Date.now() + 60 * 60 * 1000) return NextResponse.json({ error: 'Choose an arrival window at least one hour from now.' }, { status: 400 });
        // The map position is optional. One outside the area the database accepts must not block the booking: the address still goes through.
        const { service_latitude: latitude, service_longitude: longitude } = parsed.data;
        if (latitude == null || longitude == null || latitude < 12.6 || latitude > 19.95 || longitude < 76.7 || longitude > 84.85) {
          parsed.data.service_latitude = null;
          parsed.data.service_longitude = null;
        }
        try{
          const appointment=await accountTransaction(session.userId,async tx=>{
            const created=await tx.$queryRaw<Array<{appointment:Record<string,unknown>}>>`SELECT to_jsonb(public.needora_book_appointment(${session.userId}::uuid,${JSON.stringify(parsed.data)}::jsonb)) AS appointment`;
            await tx.$executeRaw`INSERT INTO public.notifications(user_id,title,message) VALUES(${session.userId}::uuid,'Booking requested','Your service booking is awaiting provider confirmation.')`;
            await tx.$executeRaw`INSERT INTO public.notifications(user_id,title,message) SELECT customer_id,'New service booking','Open your partner dashboard to accept, decline or reschedule this request.' FROM public.service_provider_profiles WHERE id=${parsed.data.provider_id}::uuid AND customer_id<>${session.userId}::uuid`;
            return created[0].appointment;
          });
          return NextResponse.json({ok:true,appointment},{status:201});
        } catch (error) {
          const reason = error instanceof Error ? error.message : '';
          if (/service_appointments_active_slot_unique|23505|arrival window is unavailable/.test(reason)) {
            return NextResponse.json({ error: 'That arrival window has just been taken. Choose another one.' }, { status: 409 });
          }
          if (/[Pp]rovider is unavailable|provider is unavailable/.test(reason)) {
            return NextResponse.json({ error: 'This provider isn’t taking bookings right now.' }, { status: 409 });
          }
          if (/active customer account/.test(reason)) {
            return NextResponse.json({ error: 'Your account can’t make bookings right now. Contact support from your profile.' }, { status: 403 });
          }
          console.error('Booking failed:', error);
          return NextResponse.json({ error: 'We couldn’t save your booking. Nothing was booked. Please try again in a minute.' }, { status: 503 });
        }
      }

      case 'submit_review': {
        return NextResponse.json({error:'Submit a review from your completed booking or delivered order.'},{status:400});
      }

      case 'report_item': {
        const { data, error } = await supabase
          .from('flagged_content')
          .insert({
            item_type: String(payload.item_type || 'shop'),
            item_id: payload.item_id,
            item_name: String(payload.item_name || 'Reported Item'),
            reported_by: session.userId,
            report_reason: String(payload.report_reason || 'Reported by customer'),
            admin_action: 'pending',
          })
          .select()
          .single();
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
        return NextResponse.json({ ok: true, report: data }, { status: 201 });
      }

      case 'follow_shop': {
        const { error } = await supabase
          .from('shop_follows')
          .upsert({ customer_id: session.userId, retailer_id: payload.retailer_id });
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
        return NextResponse.json({ ok: true });
      }

      default:
        return NextResponse.json({ error: 'Unsupported customer sync action.' }, { status: 400 });
    }
  } catch (err) {
    console.error('POST /api/sync/customer error:', err);
    return NextResponse.json({ error: 'Customer sync request failed.' }, { status: 500 });
  }
}
