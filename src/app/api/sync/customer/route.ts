import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const session = getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ error: 'Please sign in first to submit this action.' }, { status: 401 });
  }

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Database unavailable. Configure Supabase env vars.' }, { status: 503 });
  }

  let body: { action?: string; payload?: Record<string, unknown> } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const { action, payload = {} } = body;

  try {
    switch (action) {
      case 'book_appointment': {
        const lat = Number(payload.service_latitude);
        const lng = Number(payload.service_longitude);
        const { data: apt, error } = await supabase
          .from('service_appointments')
          .insert({
            customer_id: session.userId,
            provider_id: payload.provider_id,
            service_id: payload.service_id,
            appointment_date: payload.appointment_date,
            time_slot: payload.time_slot,
            customer_name: payload.customer_name,
            customer_phone: payload.customer_phone,
            service_address: payload.service_address,
            service_latitude: lat,
            service_longitude: lng,
            service_location: `SRID=4326;POINT(${lng} ${lat})`,
            customer_notes: payload.customer_notes || null,
            status: 'requested',
          })
          .select()
          .single();
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });

        await supabase.from('provider_leads').insert({
          provider_id: payload.provider_id,
          appointment_id: apt.id,
          status: 'pending',
          expires_at: new Date(Date.now() + 180 * 1000).toISOString(),
        });

        return NextResponse.json({ ok: true, appointment: apt }, { status: 201 });
      }

      case 'submit_review': {
        const { data, error } = await supabase
          .from('provider_reviews')
          .insert({
            provider_id: payload.provider_id,
            customer_id: session.userId,
            rating: Number(payload.rating || 5),
            review_text: String(payload.review_text || '').trim(),
            is_approved: true,
          })
          .select()
          .single();
        if (error) return NextResponse.json({ error: error.message }, { status: 400 });
        return NextResponse.json({ ok: true, review: data }, { status: 201 });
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
