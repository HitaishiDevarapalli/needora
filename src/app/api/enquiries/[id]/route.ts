import { after, NextResponse } from 'next/server';
import { deliverPushes } from '@/lib/push';
import { z } from 'zod';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { canReadEnquiry, mapEnquiry, ownedMerchantIds, canManageEnquiries } from '@/lib/supabase/enquiries';
import { getPreviewEnquiries, updatePreviewEnquiry } from '@/lib/catalog/previewStore';
import { directoryUnavailable, previewCatalogAllowed } from '@/lib/catalog/previewGate';

async function loadEnquiry(id: string) {
  return getSupabaseServiceClient()?.from('customer_enquiries').select('*, customer:customers(full_name,mobile_number)').eq('id', id).maybeSingle();
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) return NextResponse.json({ error: 'Enquiry not found.' }, { status: 404 });
  const database = getSupabaseServiceClient();
  if (!database) {
    if (!previewCatalogAllowed()) return directoryUnavailable();
    const found = getPreviewEnquiries().find((e) => e.id === id);
    if (!found) return NextResponse.json({ error: 'Enquiry not found.' }, { status: 404 });
    return NextResponse.json({ enquiry: found });
  }
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const result = await loadEnquiry(id);
  if (result?.error) return NextResponse.json({ error: 'Unable to load enquiry.' }, { status: 503 });
  if (!result?.data || !await canReadEnquiry(session, result.data)) return NextResponse.json({ error: 'Enquiry not found.' }, { status: 404 });
  return NextResponse.json({ enquiry: mapEnquiry(result.data) });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) return NextResponse.json({ error: 'Invalid enquiry ID.' }, { status: 400 });
  const parsed = z.object({
    status: z.string(), responseNotes: z.string().max(5000).optional(),
    quoteDetails: z.string().max(2000).optional(), quoteAmount: z.number().nonnegative().optional(),
  }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid enquiry update.' }, { status: 400 });
  const database = getSupabaseServiceClient();
  if (!database) {
    if (!previewCatalogAllowed()) return directoryUnavailable();
    const updated = updatePreviewEnquiry(id, parsed.data.status, parsed.data.responseNotes || parsed.data.quoteDetails);
    if (!updated) return NextResponse.json({ error: 'Enquiry not found.' }, { status: 404 });
    return NextResponse.json({ success: true, enquiry: updated });
  }
  const session = await getServerUnifiedSession();
  if (!session) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const result = await loadEnquiry(id);
  if (result?.error) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  if (!result?.data || !await canReadEnquiry(session, result.data)) return NextResponse.json({ error: 'Enquiry not found.' }, { status: 404 });
  const body = parsed.data;
  const statuses: Record<string, string> = {
    Submitted: 'open', 'Business Responded': 'quoted', 'Quote Provided': 'quoted',
    Contacted: 'accepted', 'Customer Contacted': 'accepted', Closed: 'closed',
  };
  const status = statuses[body.status] || body.status;
  if (!['open', 'quoted', 'accepted', 'declined', 'closed'].includes(status)) return NextResponse.json({ error: 'Invalid enquiry status.' }, { status: 400 });
  const merchant = canManageEnquiries(session) || (await ownedMerchantIds(session.userId)).includes(result.data.target_merchant_id);
  if (!merchant && (status !== 'closed' || body.responseNotes || body.quoteAmount != null || body.quoteDetails)) {
    return NextResponse.json({ error: 'Only the recipient merchant can respond or quote.' }, { status: 403 });
  }
  const { data, error } = await database.from('customer_enquiries').update({
    status, ...(merchant ? { response_notes: body.responseNotes || body.quoteDetails, quote_amount_inr: body.quoteAmount } : {}),
  }).eq('id', id).select().single();
  if (error) return NextResponse.json({ error: 'Unable to update enquiry.' }, { status: 400 });
  if (merchant && result.data.customer_id && result.data.customer_id !== session.userId && ['quoted', 'accepted', 'declined'].includes(status)) {
    after(deliverPushes);
    await database.from('notifications').insert({
      user_id: result.data.customer_id,
      title: status === 'declined' ? 'Your enquiry was declined' : 'A business answered you',
      message: (body.responseNotes || body.quoteDetails || (status === 'declined' ? 'The business can’t help with this one.' : 'Open your enquiries to read the answer.')).slice(0, 300),
      action_url: '/enquiries',
    });
  }
  return NextResponse.json({ success: true, enquiry: mapEnquiry(data) });
}
